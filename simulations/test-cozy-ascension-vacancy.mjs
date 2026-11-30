import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join as joinPath } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startCozyRest } from "./lib/cozy-fixture.mjs";
import { createCozyFoundingDatabase } from "./lib/cozy-founding-fixture.mjs";

const root = new URL("../", import.meta.url);
const db = await createCozyFoundingDatabase({persistent:true});
const owner = "vacancy-owner";
const neighbor = "vacancy-neighbor";
const newcomer = "vacancy-newcomer";
let rest;
let server;
let browser;
let log = "";
const screenshots = process.env.COZY_SCREENSHOTS_DIR;
async function assertFloatingModal(dialog) {
  assert(await dialog.evaluate(element => {
    const pane = element.querySelector(".kw-modal-pane");
    const back = element.querySelector(".kw-modal-back");
    const panel = pane?.getBoundingClientRect();
    const button = back?.getBoundingClientRect();
    return panel && button && panel.left >= 12 && panel.top > button.bottom &&
      button.top >= 12 && panel.right <= innerWidth - 12 &&
      panel.bottom <= innerHeight - 12 && Math.abs(panel.left + panel.right - innerWidth) <= 2;
  }), "Floating modal has viewport margins and an external back button");
}
async function capture(page, name) {
  if (!screenshots) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    const scenicPage = document.querySelector(".kw-scenic-page");
    if (scenicPage) {
      const backdrop = getComputedStyle(scenicPage, "::before");
      const cssImage = (backdrop.content === "none" ? getComputedStyle(scenicPage) : backdrop).backgroundImage;
      if (cssImage.startsWith("url(")) {
        const image = new Image();
        image.src = cssImage.slice(5, -2);
        await image.decode();
      }
    }
    const visible = [...document.images].filter(img => {
      const bounds=img.getBoundingClientRect();
      return bounds.width>0 && bounds.height>0 && bounds.bottom>0 && bounds.top<innerHeight;
    });
    visible.forEach(img => { img.loading="eager"; });
    await Promise.allSettled(visible.map(img => img.decode()));
  });
  await page.screenshot({path:joinPath(screenshots, name + ".png"), animations:"disabled"});
}
try {
  if (screenshots) await mkdir(screenshots,{recursive:true});
  for (const file of ["83_SQL_COZY_CITY_BUILDINGS.sql", "85_SQL_COZY_PUBLIC_WORLDS.sql"]) {
    await db.exec(await readFile(new URL(file, root), "utf8"));
  }
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
  const {port} = listener.address();
  await new Promise(resolve => listener.close(resolve));
  rest = await startCozyRest(db);
  const base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [
    fileURLToPath(new URL("node_modules/next/dist/bin/next", root)), "dev", "--hostname", "127.0.0.1", "--port", String(port),
  ], {
    cwd:fileURLToPath(root), windowsHide:true, stdio:["ignore", "pipe", "pipe"],
    env:{
      ...process.env, NEXT_DIST_DIR:".next-cozy-test",
      KW_COZY_FOUNDATION_PREVIEW:"1", KW_COZY_PERSISTENT_PREVIEW:"1",
      NEXT_PUBLIC_SUPABASE_URL:rest.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fixture-public",
      SUPABASE_SECRET_KEY:"fixture-service", SUPABASE_SERVICE_ROLE_KEY:"fixture-service",
    },
  });
  for (const stream of [server.stdout, server.stderr]) {
    stream.on("data", chunk => { log = (log + chunk).slice(-9000); });
  }
  for (let i = 0; ; i++) {
    try { await fetch(base + "/login", {signal:AbortSignal.timeout(3000)}); break; }
    catch (error) {
      if (i === 59 || server.exitCode !== null) throw error;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  async function request(who, path, body) {
    const reply = await fetch(base + path, {
      method:body ? "POST" : "GET",
      headers:{cookie:"kw_dev_auth=" + who, "x-kw-smoke":"1", "Content-Type":"application/json"},
      body:body ? JSON.stringify(body) : undefined,
    });
    const text = await reply.text();
    assert.match(reply.headers.get("content-type") ?? "", /application\/json/, text.slice(0, 300));
    return {status:reply.status, data:JSON.parse(text)};
  }
  async function ok(pending) {
    const {status, data} = await pending;
    assert.equal(status, 200, JSON.stringify(data));
    return data;
  }
  async function one(statement, values) {
    return (await db.query(statement, values)).rows[0];
  }
  const {world} = await ok(request(owner, "/api/worlds/create", {name:"Vale Público", mode:"normal"}));
  const {world:spare} = await ok(request("vacancy-operator", "/api/worlds/create", {name:"Vale Reserva", mode:"normal"}));
  const worldId = async slug => (await one("select id from worlds where slug=$1", [slug])).id;
  const publicId = await worldId(world.slug);
  const spareId = await worldId(spare.slug);
  const endpoint = `/api/worlds/${world.slug}/cozy`;
  const open = id => db.query("select kw_cozy_open_public_world($1)", [id]);
  const join = who => request(who, "/api/worlds/join", {slug:world.slug});
  const command = (who, action, requestId=crypto.randomUUID()) => request(who, endpoint, {action, requestId});
  async function listing(players, full) {
    const directory = await ok(request(newcomer, "/api/worlds/discover"));
    assert.deepEqual(directory.worlds.map(entry => entry.slug), [world.slug]);
    assert.equal(directory.worlds[0].players, players);
    assert.equal(directory.worlds[0].capacity, 2);
    assert.equal(directory.worlds[0].status, "running");
    assert.equal(directory.worlds[0].full, full);
    assert.equal(directory.worlds[0].locked, false);
  }
  async function prepare(who) {
    await ok(command(who, {type:"king_choose", profileId:"builder"}));
    await ok(command(who, {type:"counselor", slot:0, counselorId:"helena"}));
    return ok(command(who, {type:"counselor", slot:1, counselorId:"ines"}));
  }
  async function found(who, name, sector) {
    const ready = await prepare(who);
    const plot = ready.tiles.find(tile => tile.foundation?.canFound &&
      (sector ? tile.foundingSector === sector : tile.foundingSector));
    assert(plot);
    const {state} = await ok(command(who, {type:"found_capital", q:plot.q, r:plot.r, name}));
    assert.equal(state.cities[0].cityBuildings, true);
    return { state, plot };
  }

  await db.query("update worlds set player_cap=2 where id=$1", [publicId]);
  await open(publicId);
  await listing(1, false);
  await ok(join(neighbor));
  const {state:reign,plot:firstPlot} = await found(owner, "Aurora");
  const {state:other,plot:neighborPlot} = await found(neighbor, "Pinhal", firstPlot.foundingSector);
  assert.equal(firstPlot.foundingSector,neighborPlot.foundingSector);
  assert.notEqual(firstPlot.id,neighborPlot.id);
  assert(Math.max(Math.abs(firstPlot.q-neighborPlot.q),Math.abs(firstPlot.r-neighborPlot.r),
    Math.abs(firstPlot.q+firstPlot.r-neighborPlot.q-neighborPlot.r)) <= 12);
  await listing(2, true);
  const denied = await join(newcomer);
  assert.equal(denied.status, 409);
  assert.equal(denied.data.code, "WORLD_FULL");
  if (screenshots) await db.query("update users set username='AfonsoDoVale' where email=$1",
    [`smoke_${newcomer}@kingsworld.local`]);

  browser = await chromium.launch();
  const lobbyContext = await browser.newContext({
    viewport:{width:390, height:844}, deviceScaleFactor:screenshots ? 2 : 1, isMobile:true, hasTouch:true, extraHTTPHeaders:{"x-kw-smoke":"1"},
  });
  await lobbyContext.addCookies([{name:"kw_dev_auth", value:newcomer, url:base}]);
  const lobby = await lobbyContext.newPage();
  await lobby.goto(base + "/lobby", {waitUntil:"domcontentloaded"});
  await lobby.getByText("Mundos públicos lotados", {exact:true}).waitFor();
  const suggestedJoin = lobby.getByRole("button", {name:"Entrar num mundo", exact:true});
  assert.equal(await suggestedJoin.count(), 0);
  const tabs = lobby.getByRole("navigation", {name:"Mundos", exact:true});
  await tabs.getByRole("button", {name:"Criar", exact:true}).tap();
  await lobby.getByText("Cozy perpétuo · sem PvP", {exact:true}).waitFor();
  assert.equal(await lobby.getByRole("button", {name:/Expresso|Clássico/}).count(), 0);
  await capture(lobby,"02-criar-mundo");
  await tabs.getByRole("button", {name:"Buscar", exact:true}).tap();

  // Stage a mature reign. Time spent earning Glory is covered by the balance simulation.
  const city = reign.cities[0];
  for (const sector of Object.keys(city.sectors)) city.sectors[sector] = 3;
  city.wonder = true;
  reign.progression.feats.wonders = [`${city.q},${city.r}`];
  city.life.contentment = 80;
  reign.heroes = Array.from({length:10}, (_, index) => ({
    id:`mature-hero-${index}`, name:`Guardião ${index}`, role:"general", cityId:index ? null : city.id,
  }));
  city.heroId = reign.heroes[0].id;
  reign.research = {economy:3, military:3, exploration:3, fortification:0};
  reign.army.machinery = 25_000;
  reign.missionWins = 6;
  reign.progression.feats.frontier.victories = Array.from({length:6}, (_, index) => `mission:fixture-${index}`);
  reign.progression.council.merit = 500;
  reign.progression.council.sources = {decree:160, local:140, stable:200};
  reign.resources = {gold:1000, materials:6000, supplies:4000};
  await db.query("update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2",
    [JSON.stringify(reign), reign.playerId]);

  const mature = await ok(request(owner, endpoint));
  assert(mature.computed.influence.total >= 1500, JSON.stringify(mature.computed.influence));
  const offer = await ok(request(owner, endpoint + "?view=ascension"));
  const action = {type:"ascend", confirmation:{
    medal:offer.standing.medal.id, equipmentId:offer.rewards.equipment?.id ?? null,
    creditedGems:offer.rewards.creditedGems, refundOffset:offer.rewards.refundOffset,
  }};
  assert.match((await command(owner, action)).data.error, /duas provas/);
  await listing(2, true);
  await ok(command(owner, {type:"rite_provisions"}));
  await ok(command(owner, {type:"rite_council", choice:"welcome"}));
  const requestId = crypto.randomUUID();
  await ok(command(owner, action, requestId));
  assert.deepEqual(await one("select status,cozy_released from world_players where id=$1", [reign.playerId]),
    {status:"archived", cozy_released:true});
  const archiveSql = "select receipt from kw_cozy_ascension_archives where world_player_id=$1";
  const {receipt} = await one(archiveSql, [reign.playerId]);
  assert.deepEqual(Object.keys(receipt.proofs).sort(), ["council", "provisions"]);
  assert.equal(receipt.cities[0].name, "Aurora");
  await listing(1, false);
  await assert.rejects(open(spareId), /COZY_PUBLIC_WORLD_HAS_VACANCIES/);
  await lobby.getByRole("button", {name:"Atualizar vagas", exact:true}).tap();
  await suggestedJoin.waitFor();
  await capture(lobby,"01-lobby");
  assert.match(await suggestedJoin.locator("..").innerText(), /Vale Público[\s\S]*1\/2 jogadores/);

  async function joinFromLobby() {
    const joined = lobby.waitForResponse(reply => reply.url() === base + "/api/worlds/join");
    await suggestedJoin.tap();
    const reply = await joined;
    return {status:reply.status(), data:await reply.json()};
  }
  const entries = await Promise.all([joinFromLobby(), join("vacancy-other-candidate")]);
  const admitted = entries.findIndex(entry => entry.status === 200);
  assert(admitted >= 0, JSON.stringify(entries));
  assert.equal(entries[1-admitted].status, 409);
  assert.equal(entries[1-admitted].data.code, "WORLD_FULL");
  if (admitted === 0) await lobby.waitForURL(base + world.href);
  else await lobby.getByText("A última vaga foi ocupada. Atualizamos a lista de mundos.", {exact:true}).waitFor();
  await lobbyContext.close();
  const newPlayer = admitted === 0 ? newcomer : "vacancy-other-candidate";
  const started = await ok(request(newPlayer, endpoint));
  assert(started.state.founding);
  assert.deepEqual(started.state.resources, {gold:350, materials:1800, supplies:500});
  assert.equal(started.computed.influence.total, 0);
  await ok(command(owner, action, requestId));
  assert.deepEqual((await db.query(archiveSql, [reign.playerId])).rows, [{receipt}]);
  assert.equal((await ok(request(neighbor, endpoint))).state.cities[0].id, other.cities[0].id);
  await listing(2, true);
  console.log("PASS Cozy público: lotação, Ascensão pelo Rito, vaga reaproveitada sem senha, disputa pela última vaga e Legado preservado.");
  console.log("PASS lobby móvel: criação Cozy no ritmo normal, lotação e vaga atualizadas, com tentativa pelo atalho público.");

  if(screenshots)await db.query("update users set username='ReiCedro' where id=(select user_id from world_players where id=$1)",
    [started.state.playerId]);
  const readyToFound = await prepare(newPlayer);
  const context = await browser.newContext({
    viewport:{width:390, height:844}, deviceScaleFactor:screenshots ? 2 : 1, isMobile:true, hasTouch:true, extraHTTPHeaders:{"x-kw-smoke":"1"},
  });
  await context.addCookies([{name:"kw_dev_auth", value:newPlayer, url:base}]);
  await context.addInitScript(playerId => {
    for (const screen of ["crown", "reports", "map", "council", "military", "resources"])
      localStorage.setItem(`kw-screen-help:v1:${screen}:${playerId}`, "seen");
  }, started.state.playerId);
  const page = await context.newPage();
  await page.goto(base+world.href,{waitUntil:"domcontentloaded"});
  const sectorPicker = page.getByRole("combobox",{name:/Setor inicial/});
  await sectorPicker.selectOption(firstPlot.foundingSector);
  await page.getByRole("textbox",{name:"Nome da capital"}).fill("Cedro");
  await page.reload({waitUntil:"domcontentloaded"});
  assert.equal(await sectorPicker.inputValue(),firstPlot.foundingSector);
  const selectedPlot = page.locator('[data-cozy-tile][aria-selected="true"]');
  await selectedPlot.waitFor();
  const plotId = await selectedPlot.getAttribute("data-cozy-tile");
  assert(readyToFound.tiles.some(tile=>tile.id===plotId&&tile.foundingSector===firstPlot.foundingSector));
  await capture(page,"03-fundacao-setor");
  const settledFounding = page.waitForResponse(reply=>reply.url()===base+endpoint&&reply.request().method()==="POST"&&reply.request().postDataJSON()?.action?.type==="found_capital");
  await page.getByRole("button",{name:"Fundar capital",exact:true}).tap();
  const foundReply=await settledFounding;
  assert.equal(foundReply.status(),200,await foundReply.text());
  const capital=(await foundReply.json()).state.cities[0];
  assert.equal(`${capital.q},${capital.r}`,plotId);
  console.log("PASS setor de fundação: duas contas fundaram no mesmo setor, com lotes distintos e escolha preservada após recarregar.");
  await ok(command(newPlayer, {type:"upgrade", cityId:capital.id, sector:"economy"}));
  await ok(command(newPlayer, {type:"research", research:"economy"}));
  const map = await ok(request(newPlayer, endpoint));
  const scout = map.tiles.find(tile => !tile.revealed && tile.terrainVisible && !tile.landmarkId);
  await ok(command(newPlayer, {type:"explore", q:scout.q, r:scout.r}));
  const leaving = (await ok(command(newPlayer, {type:"trade_route"}))).state;
  assert.equal(leaving.orders.length, 4);
  // Let the real paid commands finish on the next read without waiting for real time.
  const orders = leaving.orders.map((order, index) => ({...order, arrivesAt:leaving.settledAt + index + 1}));
  await db.query("update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2",
    [JSON.stringify({...leaving, orders}), leaving.playerId]);

  {
    const ready = page.waitForResponse(reply => reply.url() === base + endpoint && reply.request().method() === "GET");
    await page.goto(base + world.href, {waitUntil:"domcontentloaded"});
    const reply = await ready;
    assert.equal(reply.status(), 200, await reply.text());
    const {state:returned, computed} = await reply.json();
    assert.equal(returned.orders.length, 0);
    assert.equal(returned.resources.gold, leaving.resources.gold + 150);
    assert.equal(computed.influence.infrastructure, 17);
    assert(Number.isInteger(returned.peakInfluence));
    assert.equal((await one("select influence from kw_cozy_player_states where world_player_id=$1",
      [returned.playerId])).influence, computed.influence.total);
    await page.getByRole("region",{name:"Acontecimentos do reino"}).waitFor();
    assert.match(await page.getByRole("button",{name:"Menu do reino",exact:true}).innerText(),/Cozy perpétuo/);
    const glory = page.getByRole("button", {name:/Glória do Reino/});
    assert.match(await glory.innerText(), /[0-9][\d.]*\s*\/\s*1\.500/);
    const panorama = page.getByRole("img", {name:"Mapa do seu império"});
    await panorama.waitFor();
    assert(await panorama.evaluate(map => {
      const {left, right, height} = map.getBoundingClientRect();
      const container = map.closest('[aria-label="Seu reino"]').getBoundingClientRect();
      return Math.abs(left - container.left) <= 1 && Math.abs(right - container.right) <= 1 &&
        Math.abs(height - container.height) <= 1 && Number(map.dataset.realmScale) > 1.5;
    }), "The home map fills the kingdom and zooms into its capital");
    const realm = page.getByRole("region", {name:"Panorama do reino"});
    assert(await realm.getByText("1 cidade", {exact:true}).isVisible());
    assert.equal(await realm.getByRole("heading", {name:"Cedro", exact:true}).count(), 0);
    assert(await panorama.locator("[data-realm-city] text").getByText("Cedro", {exact:true}).isVisible());
    await capture(page,"04-reino");
    if (screenshots) {
      await page.setViewportSize({width:1280, height:800});
      await capture(page,"18-reino-desktop");
      await page.setViewportSize({width:390, height:844});
    }
    if (screenshots) {
      await page.getByRole("button",{name:"Tesouro do reino",exact:true}).tap();
      const treasury=page.getByRole("region",{name:"Recursos do reino",exact:true});
      await treasury.waitFor();
      await capture(page,"05-tesouro");
      await treasury.getByRole("button",{name:"Voltar do tesouro",exact:true}).tap();
    }
    const menuButton = page.getByRole("button", {name:"Menu do reino", exact:true});
    await menuButton.tap();
    const menu = page.getByRole("region", {name:"Seu mundo", exact:true});
    await menu.getByRole("heading", {name:world.name, exact:true}).waitFor();
    await menu.getByText("Cozy perpétuo", {exact:true}).waitFor();
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({width, height:670});
      assert(await menu.evaluate(panel => panel.scrollWidth <= panel.clientWidth + 1));
      assert.equal(await menu.evaluate(panel => panel.closest("dialog") !== null), false);
      await menu.getByRole("link", {name:"Voltar aos mundos", exact:true}).waitFor();
    }
    await page.setViewportSize({width:390, height:844});
    await menu.locator("summary").filter({hasText:"Como jogar"}).tap();
    await menu.getByText("Veja o resultado das suas ordens em Relatos.", {exact:true}).waitFor();
    const sync = page.waitForResponse(response =>
      response.url() === base + endpoint && response.request().method() === "GET");
    await menu.getByRole("button", {name:"Sincronizar reino", exact:true}).tap();
    assert.equal((await sync).status(), 200);
    await menu.getByRole("status").getByText(/Última atualização às/).waitFor();
    if (screenshots) {
      await menu.locator("summary").filter({hasText:"Como jogar"}).tap();
      await capture(page,"06-menu");
    }
    if (process.env.COZY_MENU_SCREENSHOT) {
      await menu.locator("summary").filter({hasText:"Como jogar"}).tap();
      await page.screenshot({path:process.env.COZY_MENU_SCREENSHOT, animations:"disabled"});
    }
    await menu.getByRole("button", {name:"Voltar", exact:true}).tap();
    await menu.waitFor({state:"hidden"});
    const reports = page.getByRole("region", {name:"Acontecimentos do reino"});
    if (screenshots) {
      await reports.getByRole("button", {name:/Carta de Cedro/}).tap();
      const city = page.getByRole("region", {name:"Cidade Cedro", exact:true});
      const help = page.getByRole("dialog", {name:"Como cuidar da sua cidade", exact:true});
      await help.getByRole("button", {name:"Fechar ajuda", exact:true}).tap();
      await city.getByRole("tab", {name:"Edifícios", exact:true}).tap();
      for (const width of [320, 390]) {
        await page.setViewportSize({width, height:844});
        assert(await city.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
      }
      await capture(page,"10-cidade-predios");
      const temple = city.getByRole("button", {name:"Ver edifício Templo", exact:true});
      await temple.scrollIntoViewIfNeeded();
      await capture(page,"11-cidade-templo");
      await temple.tap();
      const building = page.getByRole("dialog", {name:"Templo", exact:true});
      await building.waitFor();
      await assertFloatingModal(building);
      await capture(page,"12-modal-templo");
      await building.getByRole("button", {name:"Fechar edifício", exact:true}).tap();
      await page.getByRole("button", {name:"Reino", exact:true}).tap();
    }
    const summary = reports.getByRole("button", {name:/4 ordens concluídas/});
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({width, height:844});
      await summary.waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert(await summary.locator("strong").evaluate(title => title.scrollWidth <= title.clientWidth + 1));
    }
    await page.setViewportSize({width:390, height:844});
    await summary.tap();
    const results = page.getByRole("region", {name:"Relatos do reino"});
    const caravan = results.getByLabel("Ler relato: Caravana comercial voltou", {exact:true});
    await caravan.waitFor();
    assert(await caravan.evaluate(element => element.closest("details").open));
    await results.getByText("+150 de ouro no tesouro.", {exact:true}).waitFor();
    await capture(page,"07-relatos");
    if (screenshots) {
      await results.getByRole("heading", {name:"Relatos do reino",exact:true}).evaluate(heading => heading.scrollIntoView());
      await capture(page,"09-relatos-indice");
    }
    const orderReport = returned.reports.find(report => report.title === "Caravana comercial voltou");
    await caravan.locator("[data-novelty]").waitFor({state:"hidden"});
    const afterReading = (await ok(request(newPlayer, endpoint))).state;
    assert(afterReading.seenNotices.includes(`report:${orderReport.id}`));
    const discovery = returned.reports.find(report => report.kind === "exploration" && report.location);
    const discoveryRow = results.getByLabel(`Ler relato: ${discovery.title}`, {exact:true});
    await discoveryRow.locator("[data-novelty]").waitFor();
    await discoveryRow.tap();
    await discoveryRow.locator("..").getByRole("button", {name:"Ver o mundo", exact:true}).tap();
    const grid = page.getByRole("grid", {name:"Territórios próximos"});
    await grid.locator(`[data-cozy-tile="${scout.q},${scout.r}"][aria-selected="true"]`).waitFor();
    await capture(page,"08-mapa");
    if (screenshots) {
      const areas = page.getByRole("navigation", {name:"Áreas do reino", exact:true});
      for (const [label, title, filename] of [
        ["Infra", "Infraestrutura", "13-infraestrutura"],
        ["Militar", "Militar", "14-militar"],
        ["Governo", "Governo", "15-biblioteca"],
        ["Sociedade", "Conselho", "16-conselho"],
        ["Legado", "Conquistas", "17-livro-do-reino"],
      ]) {
        await areas.getByRole("button", {name:label, exact:true}).tap();
        const panel = page.getByRole("dialog", {name:title, exact:true});
        await panel.waitFor();
        await assertFloatingModal(panel);
        assert(await areas.isVisible());
        const guide = page.getByRole("button", {name:"Fechar ajuda",exact:true});
        if (await guide.isVisible()) await guide.tap();
        if (label === "Governo") await panel.getByRole("tab", {name:"Pesquisas",exact:true}).tap();
        await capture(page,filename);
        await panel.getByRole("button", {name:"Fechar painel",exact:true}).tap();
      }
    }
    await menuButton.tap();
    await menu.getByRole("link", {name:"Voltar aos mundos", exact:true}).tap();
    await page.waitForURL(base + "/lobby");
    await context.close();
    console.log("PASS volta no navegador: quatro resultados no resumo, caravana aberta, leitura individual e descoberta no mapa a 320/390/430 px.");
    console.log("PASS menu do reino: layout a 320/390/430 px, ajuda, sincronização, fechamento e retorno ao lobby.");
  }
} catch (error) {
  console.error(log);
  console.error(error.stack);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.kill();
  await rest?.close();
  await db.close();
}
