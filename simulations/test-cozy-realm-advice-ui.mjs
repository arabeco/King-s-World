import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createServer as createViteServer } from "vite";
import { startCozyRest } from "./lib/cozy-fixture.mjs";
import { createCozyFoundingDatabase } from "./lib/cozy-founding-fixture.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const db = await createCozyFoundingDatabase({ persistent: false });
let rest, next, vite, browser;
let nextLog = "";
try {
  await db.exec(await readFile(new URL("../86_SQL_COZY_REALM_ADVICE.sql", import.meta.url), "utf8"));
  rest = await startCozyRest(db);
  const socket = createServer();
  await new Promise(resolve => socket.listen(0, "127.0.0.1", resolve));
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  const api = `http://127.0.0.1:${port}`;
  const fixtureEnv = {
    NEXT_PUBLIC_SUPABASE_URL: rest.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public",
    SUPABASE_SECRET_KEY: "fixture-service", SUPABASE_SERVICE_ROLE_KEY: "fixture-service",
  };
  next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...fixtureEnv, NEXT_DIST_DIR: ".next-realm-advice-test", KW_COZY_PERSISTENT_PREVIEW: "",
      KW_COZY_FOUNDATION_PREVIEW: "", COZY_COUNCIL_SPONSOR_NAME: "Patrocinador de teste",
      COZY_COUNCIL_SPONSOR_MESSAGE: "Mensagem fixa de teste" },
  });
  for (const stream of [next.stdout, next.stderr]) stream.on("data", data => { nextLog = (nextLog + data).slice(-3000); });
  const headers = { authorization: "Bearer dev:1", "content-type": "application/json" };
  const post = async (path, body) => {
    const response = await fetch(api + path, { method: "POST", headers, body: JSON.stringify(body) });
    const result = await response.json();
    assert.equal(response.status, 200, JSON.stringify(result));
    return result;
  };
  for (let i = 0; i < 90; i++) {
    const ready = await fetch(api + "/api/release", { signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (ready?.ok) break;
    if (i === 89) throw new Error("A API local não iniciou");
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  const { world } = await post("/api/worlds/create", { name: "Reino do Conselho", mode: "express" });
  const endpoint = `/api/worlds/${world.slug}/cozy`;
  const command = action => post(endpoint, { requestId: crypto.randomUUID(), action });
  await command({ type: "start_world" });
  const payload = await command({ type: "king_choose", profileId: "builder", nickname: "Rei de teste" });
  Object.assign(process.env, fixtureEnv, { KW_APP_API_URL: api, KW_APP_DEV_AUTH: "1" });
  vite = await createViteServer({ configFile: fileURLToPath(new URL("../native-app/vite.config.mjs", import.meta.url)),
    mode: "development", server: { host: "127.0.0.1", port: 0 } });
  await vite.listen();
  const app = vite.resolvedUrls.local[0].replace(/\/$/, "");
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await page.addInitScript(id => {
    window.tactileEvents = [];
    Object.defineProperty(navigator, "vibrate", { value: pattern => { window.tactileEvents.push(pattern); return true; } });
    for (const screen of ["crown", "cities", "city", "infrastructure", "government", "military", "council", "achievements", "alliance", "orders", "influence", "reports"]) {
      localStorage.setItem(`kw-screen-help:v1:${screen}:${id}`, "seen");
    }
  }, payload.state.playerId);
  await page.goto(app + world.href);
  const nav = page.getByRole("navigation", { name: "Áreas do reino" });
  await nav.getByRole("button", { name: "Infra", exact: true }).tap({ timeout: 60000 });
  await page.getByRole("button", { name: "Menu do reino" }).tap();
  const tactile = page.getByRole("switch", { name: "Feedback tátil" });
  assert.equal(await tactile.getAttribute("aria-checked"), "true");
  await tactile.tap();
  assert.equal(await tactile.getAttribute("aria-checked"), "false");
  await page.evaluate(() => { window.tactileEvents.length = 0; });
  await page.getByRole("region", { name: "Seu mundo" }).getByRole("button", { name: "Voltar", exact: true }).tap();
  assert.deepEqual(await page.evaluate(() => window.tactileEvents), []);
  await page.getByRole("button", { name: "Menu do reino" }).tap();
  await tactile.and(page.locator('[aria-checked="false"]')).waitFor();
  await tactile.tap();
  await page.getByRole("region", { name: "Seu mundo" }).getByRole("button", { name: "Voltar", exact: true }).tap();
  const infrastructure = page.getByRole("region", { name: "Infraestrutura", exact: true });
  await infrastructure.waitFor();
  assert.equal(await page.getByRole("dialog", { name: "Infraestrutura", exact: true }).count(), 0);
  await infrastructure.getByRole("button", { name: `Ver cidade ${payload.state.cities[0].name}`, exact: true }).tap();
  await page.getByRole("tab", { name: /Edifícios|Setores/ }).tap();
  assert(await page.getByRole("region", { name: `Cidade ${payload.state.cities[0].name}`, exact: true }).evaluate(element =>
    getComputedStyle(element.parentElement).backgroundImage.includes("linear-gradient")));
  const reportFolder = new URL("../reports/cozy/", import.meta.url);
  await mkdir(reportFolder, { recursive: true });
  await page.screenshot({ path: fileURLToPath(new URL("cidade-reformulada-390.png", reportFolder)) });
  await page.getByRole("button", { name: /Ver (setor Economia|edifício Fábrica)/ }).tap();
  const workshop = page.locator("[data-city-workspace]");
  await workshop.waitFor();
  assert.equal(await nav.isVisible(), false);
  await workshop.getByRole("region", { name: "Prévia da evolução" }).waitFor();
  for (const icon of ["upgrade-materials.svg", "upgrade-time.svg", "upgrade-influence.svg", "forja-de-ferro.webp"]) {
    await page.waitForFunction(file => Array.from(document.querySelectorAll("[data-city-workspace] img"))
      .some(image => image.src.endsWith(file) && image.complete && image.naturalWidth > 0), icon);
  }
  await workshop.locator('img[src$="forja-de-ferro.webp"]').evaluate(async image => {
    await image.decode();
    if (image.getBoundingClientRect().height < 170) throw new Error("Arte da Forja sem espaço no cenário.");
  });
  await page.screenshot({ path: fileURLToPath(new URL("obra-reformulada-390.png", reportFolder)) });
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await workshop.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await workshop.getByRole("button", { name: /^Fechar / }).tap();
  await nav.waitFor();
  await page.getByRole("button", { name: "Tesouro do reino", exact: true }).tap();
  const treasury = page.getByRole("region", { name: "Recursos do reino", exact: true });
  assert.equal(await page.getByRole("dialog", { name: "Tesouro do reino", exact: true }).count(), 0);
  assert.equal(await nav.isVisible(), false);
  await treasury.getByText("Materiais disponíveis", { exact: true }).waitFor();
  const worksAction = treasury.getByRole("button", { name: "Evoluir cidades", exact: true });
  assert.match(await worksAction.evaluate(button => getComputedStyle(button).backgroundImage), /linear-gradient/);
  for (const [tab, balance] of [["Ouro", "Ouro disponível"], ["Suprimentos", "Suprimentos disponíveis"], ["Materiais", "Materiais disponíveis"]]) {
    await treasury.getByRole("tab", { name: tab, exact: true }).tap();
    await treasury.getByText(balance, { exact: true }).waitFor();
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await treasury.getByRole("tab", { name: "Ouro", exact: true }).tap();
  const exploreGold = treasury.getByRole("button", { name: "Buscar ouro no mundo", exact: true });
  await exploreGold.scrollIntoViewIfNeeded();
  assert(await exploreGold.evaluate(button => button.getBoundingClientRect().bottom <= window.innerHeight));
  await treasury.getByRole("tab", { name: "Materiais", exact: true }).tap();
  await page.locator("#cozy-main").evaluate(main => { main.scrollTop = 0; });
  assert.equal(await treasury.locator("[data-cozy-scene]").count(), 0);
  assert.match(await treasury.evaluate(region => getComputedStyle(region.closest("[data-kw-scene]")).backgroundImage), /oficina.jpg/);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await treasury.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: fileURLToPath(new URL("economia-tesouro-embutido-390.png", reportFolder)) });
  await worksAction.tap();
  await infrastructure.waitFor();
  await page.evaluate(() => window.dispatchEvent(new Event("kw-android-back", { cancelable: true })));
  await treasury.waitFor();
  await treasury.getByRole("button", { name: "Voltar do tesouro", exact: true }).tap();
  await page.evaluate(() => window.dispatchEvent(new Event("kw-android-back", { cancelable: true })));
  await infrastructure.waitFor();
  await nav.getByRole("button", { name: "Governo", exact: true }).tap();
  const court = page.getByRole("region", { name: "Heróis da corte", exact: true });
  const hireSlot = court.getByRole("button", { name: "Contratar herói", exact: true });
  assert.equal(await court.getByRole("button").count(), 1);
  await hireSlot.tap();
  const picker = page.getByRole("region", { name: "Escolher herói", exact: true });
  await picker.waitFor();
  assert(await nav.isVisible());
  await picker.getByRole("button", { name: "Detalhes de General", exact: true }).tap();
  const hero = page.getByRole("dialog", { name: "General", exact: true });
  await hero.waitFor();
  const bounds = await hero.boundingBox();
  const close = hero.getByRole("button", { name: "Fechar detalhes do governo" });
  const closeBounds = await close.boundingBox();
  assert(bounds && closeBounds && closeBounds.y >= bounds.y && closeBounds.y < bounds.y + 12);
  assert(closeBounds.x + closeBounds.width > bounds.x + bounds.width - 14);
  await close.tap();
  await picker.getByRole("button", { name: "Voltar à corte" }).tap();
  assert.equal(await picker.count(), 0);
  assert.equal(await hireSlot.getAttribute("aria-expanded"), "false");
  for (const [tab, area, file] of [
    ["Governo", "Governo", "governo"],
    ["Militar", "Militar", "militar"],
    ["Sociedade", "Conselho", "conselho"],
    ["Legado", "Conquistas", "legado"],
  ]) {
    await nav.getByRole("button", { name: tab, exact: true }).tap();
    const region = page.getByRole("region", { name: area, exact: true }).first();
    await region.waitFor();
    assert.equal(await region.locator("[data-cozy-scene]").count(), 0);
    assert(await region.evaluate(element => {
      const root = element.closest("[data-kw-scene]");
      const header = element.querySelector(":scope > header");
      return getComputedStyle(root).backgroundImage.includes("url(") && header.getBoundingClientRect().height < 92 &&
        !getComputedStyle(header).backgroundImage.includes("url(");
    }));
    assert.equal(await page.getByRole("dialog", { name: area, exact: true }).count(), 0);
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      assert(await region.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: fileURLToPath(new URL(`direcao-${file}-390.png`, reportFolder)) });
    if (tab === "Militar") {
      assert.equal(await region.evaluate(element => {
        const panel = element.querySelector("[data-crown-panel=military]");
        return getComputedStyle(panel.parentElement).overflowY;
      }), "visible");
      const scroll = await region.evaluate(element => {
        element.scrollTop = Math.min(240, element.scrollHeight - element.clientHeight);
        return element.scrollTop;
      });
      assert(scroll > 0, "A área Militar precisa rolar para validar a retomada.");
      await page.waitForFunction(() => document.querySelector('[data-crown-tone=military]').scrollTop > 0);
      await page.getByRole("button", { name: "Menu do reino" }).tap();
      await page.getByRole("region", { name: "Seu mundo" }).getByRole("button", { name: "Voltar", exact: true }).tap();
      await region.waitFor();
      assert.equal(await region.evaluate(element => element.scrollTop), scroll);
    }
    if (tab === "Sociedade") {
      await page.getByRole("group", { name: "Sociedade", exact: true }).getByRole("button", { name: "Aliança", exact: true }).tap();
      const alliance = page.getByRole("region", { name: "Aliança do reino", exact: true });
      await alliance.waitFor();
      assert.equal(await alliance.locator("header [data-cozy-scene]").count(), 0);
      assert.match(await alliance.evaluate(region => getComputedStyle(region.closest("[data-kw-scene]")).backgroundImage), /alianca.jpg/);
      await page.screenshot({ path: fileURLToPath(new URL("direcao-alianca-390.png", reportFolder)) });
    }
  }
  await nav.getByRole("button", { name: "Reino", exact: true }).tap();
  await page.getByRole("group", { name: "Atalhos do Reino" }).getByRole("button", { name: "Dica", exact: true }).tap({ timeout: 60000 });
  const dialog = page.getByRole("region", { name: "Dicas", exact: true });
  assert.equal(await page.getByRole("dialog", { name: "Dicas", exact: true }).count(), 0);
  await dialog.getByText("3 de 3 consultas disponíveis hoje").waitFor();
  await dialog.getByRole("button", { name: "Pedir dica" }).tap();
  await dialog.getByText("2 de 3 consultas disponíveis hoje").waitFor();
  const answer = dialog.getByRole("region", { name: "Dica mais recente" });
  assert.equal(await answer.getByRole("listitem").count(), 2);
  assert.match(await answer.getByRole("listitem").first().textContent(), /custa .* materiais/);
  await answer.getByLabel("Publicidade").getByText("Patrocinador de teste").waitFor();
  await dialog.getByRole("button", { name: "Pedir dica" }).tap();
  await dialog.getByText("1 de 3 consultas disponíveis hoje").waitFor();
  assert.equal(await dialog.getByLabel("Publicidade").count(), 0);
  await dialog.getByRole("button", { name: "Pedir dica" }).tap();
  await dialog.getByText("0 de 3 consultas disponíveis hoje").waitFor();
  assert(await dialog.getByRole("button", { name: "Pedir dica" }).isDisabled());
  assert(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  const firstTip = await db.query("select user_id from world_players where id=$1", [payload.state.playerId]);
  await db.query(`insert into user_entitlements(user_id, provider, product_id, purchase_token, status, expires_at)
    values($1, 'google_play', 'premium_monthly', 'ui-prepaid', 'active', now()+interval '1 month')`, [firstTip.rows[0].user_id]);
  await dialog.getByRole("button", { name: "Voltar", exact: true }).tap();
  await page.getByRole("group", { name: "Atalhos do Reino" }).getByRole("button", { name: "Dica", exact: true }).tap();
  await dialog.getByText("2 de 5 consultas disponíveis hoje").waitFor();
  await dialog.getByRole("button", { name: "Pedir dica" }).tap();
  await dialog.getByText("1 de 5 consultas disponíveis hoje").waitFor();
  assert.equal(await dialog.getByLabel("Publicidade").count(), 0);
  await dialog.getByRole("button", { name: "Voltar" }).tap();
  await nav.getByRole("button", { name: "Infra", exact: true }).tap();
  await infrastructure.getByRole("button", { name: `Ver cidade ${payload.state.cities[0].name}`, exact: true }).tap();
  await page.getByRole("tab", { name: /Edifícios|Setores/ }).tap();
  await page.getByRole("button", { name: /Ver (setor Economia|edifício Fábrica)/ }).tap();
  let releaseUpgrade;
  const upgradeGate = new Promise(resolve => { releaseUpgrade = resolve; });
  await page.route(api + endpoint, async route => {
    if (route.request().method() === "POST" && route.request().postDataJSON()?.action?.type === "upgrade") {
      await upgradeGate;
    }
    await route.continue();
  });
  let result;
  try {
    const confirmation = page.waitForResponse(response =>
      response.url() === api + endpoint && response.request().method() === "POST" &&
      response.request().postDataJSON()?.action?.type === "upgrade");
    await workshop.getByRole("button", { name: /^Evoluir / }).tap();
    await workshop.getByText("Adicionar à fila - 2", { exact: true }).waitFor({ timeout: 2000 });
    assert(await workshop.isVisible());
    assert(await workshop.getByRole("button", { name: /Adicionar .* à fila/ }).isDisabled());
    await workshop.getByRole("progressbar", { name: "Progresso da obra" }).waitFor();
    assert.equal(await workshop.getByRole("status", { name: "Ação confirmada" }).count(), 0);
    releaseUpgrade();
    const reply = await confirmation;
    assert.equal(reply.status(), 200);
    result = await reply.json();
  } finally {
    releaseUpgrade();
  }
  const waitForForgeArt = () => workshop.locator('img[src$="forja-de-ferro.webp"]').evaluate(image => image.decode());
  await workshop.getByText(/Obra em andamento/).waitFor();
  const toast = page.locator("[data-toast-overlay]");
  await toast.getByRole("status", { name: "Ação confirmada" }).waitFor();
  assert.equal(await workshop.getByRole("status", { name: "Ação confirmada" }).count(), 0);
  assert((await toast.boundingBox()).y > 650);
  assert.equal(await page.getByRole("status", { name: "Ação confirmada" }).count(), 1);
  await waitForForgeArt();
  await workshop.locator("[data-sector=economy]").getByText("Nível", { exact: true }).locator("..")
    .getByText(String(result.state.cities[0].sectors.economy), { exact: true }).waitFor();
  await page.screenshot({ path: fileURLToPath(new URL("economia-obra-em-andamento-390.png", reportFolder)) });
  await workshop.getByRole("button", { name: /^Fechar / }).tap();
  await nav.getByRole("button", { name: "Infra", exact: true }).tap();
  const trackedWork = infrastructure.getByRole("button", { name: /(?:Fábrica|Economia) · Capital.*Conclui em/ });
  await trackedWork.tap();
  await page.getByRole("region", { name: "Fila de ordens" }).getByRole("button", { name: /^Cidades/ }).waitFor();
  assert.equal(await page.getByRole("region", { name: "Fila de ordens" }).getByRole("button", { name: /^Cidades/ }).getAttribute("aria-pressed"), "true");
  const fixture = result.state;
  const city = fixture.cities[0];
  const work = fixture.orders.find(order => order.kind === "upgrade" && order.sector === "economy");
  assert(work);
  fixture.settledAt = Date.now() - 2000;
  work.arrivesAt = Date.now() - 1000;
  fixture.resources.materials = 0;
  const save = () => db.query("update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2",
    [JSON.stringify(fixture), fixture.playerId]);
  const revisitWorkshop = async () => {
    await page.goto(app + world.href);
    await nav.getByRole("button", { name: "Infra", exact: true }).tap();
    await infrastructure.getByRole("button", { name: `Ver cidade ${city.name}`, exact: true }).tap();
    await page.getByRole("tab", { name: /Edifícios|Setores/ }).tap();
    await page.getByRole("button", { name: /Ver (setor Economia|edifício Fábrica)/ }).tap();
    await waitForForgeArt();
  };
  await save();
  await revisitWorkshop();
  await workshop.getByText(/^Faltam [\d.]+ materiais\.$/).waitFor();
  assert(await workshop.getByRole("button", { name: /^Evoluir / }).isDisabled());
  assert.equal(await workshop.getByText(/Obra em andamento/).count(), 0);
  await workshop.locator("[data-sector=economy]").getByText("Nível", { exact: true }).locator("..")
    .getByText(String(city.sectors.economy + 1), { exact: true }).waitFor();
  await page.screenshot({ path: fileURLToPath(new URL("economia-saldo-insuficiente-390.png", reportFolder)) });
  city.sectors.economy = city.cityBuildings ? 3 : 10;
  fixture.orders = [];
  fixture.settledAt = Date.now();
  await save();
  await revisitWorkshop();
  await workshop.getByText("Nível máximo", { exact: true }).waitFor();
  assert.equal(await workshop.getByRole("button", { name: /^Evoluir / }).count(), 0);
  await workshop.getByRole("region", { name: "Prévia da evolução" }).getByText("Materiais/dia", { exact: true }).waitFor();
  await page.screenshot({ path: fileURLToPath(new URL("economia-nivel-maximo-390.png", reportFolder)) });
  city.cityBuildings = true;
  city.sectors.economy = 1;
  fixture.resources.materials = 1800;
  await save();
  await revisitWorkshop();
  await workshop.getByRole("heading", { name: "Fábrica", exact: true }).waitFor();
  const factoryState = await (await fetch(api + endpoint, { headers })).json();
  const factoryCost = new Intl.NumberFormat("pt-BR").format(factoryState.computed.upgradeCosts[city.id].economy);
  const upgradeButton = workshop.getByRole("button", { name: "Evoluir Fábrica", exact: true });
  assert(await upgradeButton.getByText("Evoluir - 2", { exact: true }).isVisible());
  assert.equal(await workshop.getByText("Nível atual", { exact: true }).count(), 0);
  assert(await upgradeButton.getByText(factoryCost, { exact: true }).isVisible());
  assert(await upgradeButton.getByText(/\d+ min/).isVisible());
  assert.equal(await workshop.getByText(/No tesouro|Função do prédio|Ver decisões da cidade/).count(), 0);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await workshop.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: fileURLToPath(new URL("economia-fabrica-390.png", reportFolder)) });
  await workshop.getByRole("button", { name: /^Fechar / }).tap();
  await page.getByRole("tab", { name: "Decisões", exact: true }).tap();
  assert.equal(await page.getByRole("tab", { name: "Decisões", exact: true }).getAttribute("aria-selected"), "true");
  await page.evaluate(() => window.dispatchEvent(new Event("kw-android-back", { cancelable: true })));
  await nav.getByRole("button", { name: "Reino", exact: true }).tap();
  await page.getByRole("button", { name: "Relatos", exact: true }).tap();
  const reports = page.getByRole("region", { name: "Relatos do reino" });
  await reports.getByRole("button", { name: /^Não lidos/ }).tap();
  const firstReport = reports.locator("summary[aria-label^='Ler relato:']").first();
  await firstReport.waitFor();
  const reportLabel = await firstReport.getAttribute("aria-label");
  const firstEntry = reports.getByLabel(reportLabel, { exact: true }).first();
  const recorded = page.waitForResponse(reply => reply.url() === api + endpoint && reply.request().method() === "POST" && reply.request().postDataJSON()?.action?.type === "notice_seen" &&
    reply.request().postDataJSON().action.id.startsWith("report:"));
  await firstEntry.tap();
  assert.equal((await recorded).status(), 200);
  assert(await firstEntry.isVisible(), "O relato aberto permanece disponível para leitura.");
  await firstEntry.tap();
  await firstEntry.waitFor({ state: "hidden" });
  const markAll = reports.getByRole("button", { name: "Marcar todos como lidos" });
  await markAll.tap();
  await reports.getByRole("heading", { name: "Tudo em dia" }).waitFor();
  await reports.getByRole("button", { name: /^Todos/ }).tap();
  await reports.locator("summary[aria-label^='Ler relato:']").first().waitFor();
  await page.screenshot({ path: fileURLToPath(new URL("relatos-compactos-390.png", reportFolder)) });
  fixture.heroes = [
    { id: "court-general", role: "general", name: "Gareth Valkren", cityId: city.id },
    { id: "court-engineer", role: "engineer", name: "Karl Ponteiro", cityId: null },
  ];
  const revisitCourt = async expectedCount => {
    await save();
    const current = await (await fetch(api + endpoint, { headers })).json();
    assert.equal(current.state.heroes.length, expectedCount);
    await page.goto(app + world.href);
    await nav.getByRole("button", { name: "Governo", exact: true }).tap();
    const cards = court.locator("[data-court-slot]");
    await cards.nth(expectedCount - 1).waitFor();
    assert.equal(await cards.count(), expectedCount);
    assert(await page.locator("#government-heroes-tab").getByText(`${expectedCount}/10`, { exact: true }).isVisible());
  };
  await revisitCourt(2);
  const generalCard = court.getByRole("button", { name: "Gerenciar Gareth Valkren" });
  assert(await generalCard.getByText(city.name, { exact: true }).isVisible());
  assert(await court.getByText("Na reserva", { exact: true }).isVisible());
  assert.equal(await court.getByRole("button").last().textContent(), "Contratar herói");
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    assert(await court.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await court.locator("img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.screenshot({ path: fileURLToPath(new URL("governo-corte-390.png", reportFolder)) });
  await generalCard.tap();
  const memberDetail = page.getByRole("dialog", { name: "Herói da corte" });
  await memberDetail.getByRole("heading", { name: "Gareth Valkren" }).waitFor();
  await memberDetail.getByRole("button", { name: "Fechar detalhes do governo" }).tap();
  fixture.heroes = Array.from({ length: 10 }, (_, index) => ({
    ...fixture.heroes[index % 2],
    id: `court-hero-${index}`,
  }));
  await revisitCourt(10);
  assert.equal(await hireSlot.count(), 0);
  console.log("PASS Governo: vaga única na corte vazia, retratos e detalhes dos heróis, capacidade completa e encaixe mobile.");
  console.log("PASS Relatos abrem, registram leitura, saem do filtro ao fechar e podem ser marcados em lote.");
  console.log("PASS Economia: três recursos do tesouro, leitura da produção, saldo vazio, obra ativa, conclusão e nível máximo.");
  console.log("PASS shell Android em navegador: áreas embutidas, atualização da obra na mesma tela, recrutar, voltar, modal de detalhe e cotas do Conselho.");
} catch (error) {
  console.error(nextLog);
  throw error;
} finally {
  await browser?.close();
  await vite?.close();
  next?.kill();
  await rest?.close();
  await db.close();
}
