import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { startCozyRest } from "./lib/cozy-fixture.mjs";
import { createCozyFoundingDatabase } from "./lib/cozy-founding-fixture.mjs";

const root = new URL("../", import.meta.url);
const persistent = true;
const db = await createCozyFoundingDatabase({persistent,repeatMigrations:true});
const listener = createServer();
await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
const { port } = listener.address();
await new Promise(resolve => listener.close(resolve));
const rest = await startCozyRest(db);
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, [
  fileURLToPath(new URL("node_modules/next/dist/bin/next", root)), "dev", "--hostname", "127.0.0.1", "--port", String(port),
], {
  cwd: fileURLToPath(root), windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  env: {
    ...process.env, NEXT_DIST_DIR: ".next-cozy-test", KW_COZY_FOUNDATION_PREVIEW: "1",
    KW_COZY_PERSISTENT_PREVIEW: persistent ? "1" : "0",
    NEXT_PUBLIC_SUPABASE_URL: rest.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public",
    SUPABASE_SECRET_KEY: "fixture-service", SUPABASE_SERVICE_ROLE_KEY: "fixture-service",
  },
});
let log = "";
server.stdout.on("data", chunk => { log = (log + chunk).slice(-9000); });
server.stderr.on("data", chunk => { log = (log + chunk).slice(-9000); });
let browser;
try {
  for (let i = 0; i < 60; i++) {
    try { await fetch(base + "/login", { signal: AbortSignal.timeout(3000) }); break; }
    catch { await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    extraHTTPHeaders: { "x-kw-smoke": "1" },
  });
  await context.addCookies([{ name: "kw_dev_auth", value: "founding-ui", url: base }]);
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(60000);

  const created=await page.request.post(base+"/api/worlds/create",{data:{name:"Vale de Trocas",mode:"normal"}});
  assert.equal(created.status(),200,await created.text());
  const {world}=await created.json();
  const endpoint=base+"/api/worlds/"+world.slug+"/cozy";
  const owner="founding-ui", guest="trade-guest", watcher="trade-watcher";
  async function request(who,url=endpoint,body){
    const reply=await fetch(url,{method:body?"POST":"GET",headers:{cookie:"kw_dev_auth="+who,"x-kw-smoke":"1","Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
    const data=await reply.json();
    return {status:reply.status,data};
  }
  const ok=async pending=>{const r=await pending;assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
  const command=(who,action,requestId=crypto.randomUUID())=>request(who,endpoint,{action,requestId});
  const ids={};
  for(const who of [owner,guest,watcher]){
    if(who!==owner)await ok(request(who,base+"/api/worlds/join",{code:world.joinCode}));
    await ok(command(who,{type:"king_choose",profileId:"builder"}));
    await ok(command(who,{type:"counselor",slot:0,counselorId:"helena"}));
    await ok(command(who,{type:"counselor",slot:1,counselorId:"ines"}));
    const hire=await ok(command(who,{type:"hire",role:"engineer"}));
    const plot=hire.tiles.find(tile=>tile.foundation?.canFound);
    ids[who]=(await ok(command(who,{type:"found_capital",q:plot.q,r:plot.r,name:who,heroId:hire.state.heroes[0].id}))).state.playerId;
  }
  const {state:{allianceId}}=await ok(command(owner,{type:"alliance_create",name:"Guarda do Vale"}));
  for(const who of [guest,watcher])await ok(command(who,{type:"alliance_join",allianceId}));
  const openTrades=async who=>{
    await context.addCookies([{name:"kw_dev_auth",value:who,url:base}]);
    await context.addInitScript(id=>{for(const area of ["alliance","society","crown"])localStorage.setItem("kw-screen-help:v1:"+area+":"+id,"seen");},ids[who]);
    await page.goto(base+world.href,{waitUntil:"networkidle"});
    await page.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button",{name:"Sociedade",exact:true}).tap();
    await page.getByRole("group",{name:"Sociedade",exact:true}).getByRole("button",{name:"Aliança",exact:true}).tap();
    return page.getByRole("region",{name:"Trocas",exact:true});
  };
  await page.setViewportSize({width:320,height:800});
  const outgoing=await openTrades(owner);
  await outgoing.getByRole("button",{name:"Propor troca",exact:true}).tap();
  await outgoing.getByLabel("Aliado",{exact:true}).selectOption(ids[guest]);
  await outgoing.getByLabel("Quantidade oferecida",{exact:true}).selectOption("100");
  await outgoing.getByRole("button",{name:"Enviar proposta",exact:true}).tap();
  await outgoing.getByRole("group",{name:"Você entrega 100 materiais",exact:true}).waitFor();
  const proposal=await ok(request(owner));
  assert.equal(proposal.allianceTrades.length,1);
  assert.equal(proposal.shared.allianceTrades,undefined);
  assert.deepEqual((await ok(request(watcher))).allianceTrades,[]);
  const action={type:"alliance_trade_respond",tradeId:proposal.allianceTrades[0].id,accept:true};
  assert.equal((await command(watcher,action)).status,422);
  const incoming=await openTrades(guest);
  await incoming.getByRole("group",{name:"Você recebe 100 materiais",exact:true}).waitFor();
  const reports = new URL("reports/cozy/", root);
  await mkdir(reports,{recursive:true});
  await page.setViewportSize({width:390,height:844});
  await incoming.getByRole("button",{name:"Aceitar troca",exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:fileURLToPath(new URL("alianca-troca-390.png",reports))});
  const [reply]=await Promise.all([
    page.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON()?.action?.type==="alliance_trade_respond"),
    incoming.getByRole("button",{name:"Aceitar troca",exact:true}).tap(),
  ]);
  assert.equal(reply.status(),200,await reply.text());
  const attempt=reply.request().postDataJSON();
  await ok(command(guest,attempt.action,attempt.requestId));
  for(const who of [owner,guest]){
    const after=await ok(request(who));
    assert.deepEqual(after.allianceTrades,[]);
    assert.equal(after.state.reports.filter(report=>report.title==="Troca concluída").length,1);
  }
  await page.setViewportSize({width:320,height:800});
  const gifts=page.getByRole("region",{name:"Presentes",exact:true});
  await gifts.getByRole("button",{name:"Enviar presente",exact:true}).tap();
  const giftAction=gifts.getByRole("button",{name:"Confirmar envio",exact:true});
  assert(await giftAction.isDisabled());
  await gifts.getByLabel("Aliado",{exact:true}).selectOption(ids[owner]);
  await gifts.getByRole("button",{name:"Suprimentos",exact:true}).tap();
  await giftAction.getByText("50",{exact:true}).waitFor();
  assert(await giftAction.isEnabled());
  assert(await gifts.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
  const [giftReply]=await Promise.all([
    page.waitForResponse(r=>r.url()===endpoint&&r.request().postDataJSON()?.action?.type==="alliance_gift"),
    giftAction.tap(),
  ]);
  assert.equal(giftReply.status(),200,await giftReply.text());
  assert((await ok(request(guest))).state.reports.some(report=>report.allianceGift?.direction==="sent"));
  assert((await ok(request(owner))).state.reports.some(report=>report.allianceGift?.direction==="received"));
  console.log("PASS private offer, mobile acceptance, gift and single receipts through API and local PostgreSQL.");
} catch (error) {
  console.error(log);
  throw error;
} finally {
  if (browser) await browser.close();
  server.kill();
  await rest.close();
  await db.close();
}
