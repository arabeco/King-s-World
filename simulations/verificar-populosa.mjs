import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {build} from "esbuild";
import {applySharedIntent} from "../supabase/functions/vale-pilot/pilot.generated.mjs";

const dir="reports/kw-rio";
await mkdir(dir,{recursive:true});
await build({stdin:{contents:["campaign","riverStory","valeEconomy","foundation"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:process.cwd()},
  bundle:true,platform:"node",format:"esm",outfile:dir+"/game.mjs",define:{"import.meta.env":"{}"}});
const game=await import("../"+dir+"/game.mjs");
const imperial=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const time=imperial.campaign.settledAt;
const fresh=game.openEconomy(time);
// Old campaigns keep the original cast, including Rosa and Dário.
delete fresh.campaign.cast;
const run=(state,path,advisor)=>game.applyEconomyIntent(state,{type:"river-choice",path,advisor},time);
for(const advisor of ["helena","bento"]){
  const command={type:"river-choice",path:"",advisor};
  const solo=run(fresh,"",advisor);
  assert.equal(solo.error,undefined);
  const resource=advisor==="helena"?"food":"materials";
  const cost=advisor==="helena"?12:10;
  const afterHour=state=>game.settleEconomy(state,time+3600000).campaign.stock[resource];
  assert.equal(fresh.campaign.stock[resource]-solo.checkpoint.campaign.stock[resource],cost);
  assert.ok(Math.abs(afterHour(solo.checkpoint)-afterHour(fresh)+cost-0.5)<1e-6);
  const shared=applySharedIntent(fresh,command,time);
  assert.deepEqual(shared.checkpoint.campaign,solo.checkpoint.campaign);
  assert.ok(applySharedIntent(shared.checkpoint,command,time).error);
  assert.ok(run(solo.checkpoint,solo.checkpoint.campaign.riverPath,advisor).error);
  const blocked={...fresh,campaign:{...fresh.campaign,reserve:{...fresh.campaign.stock}}};
  assert.ok(run(blocked,"",advisor).error);
}
const study={type:"resident",action:"study",person:"rosa",city:"capital",level:0};
const govern={type:"policy",city:"capital",policy:{governor:"rosa",priority:"supply"}};
assert.ok(applySharedIntent(fresh,govern,time).error);
const first=applySharedIntent(fresh,study,time);
assert.equal(first.error,undefined);
assert.ok(applySharedIntent(first.checkpoint,study,time).error);
assert.ok(applySharedIntent(first.checkpoint,govern,time).error);
const graduate=applySharedIntent(first.checkpoint,{...study,level:1},time);
assert.equal(graduate.error,undefined);
assert.equal(graduate.checkpoint.campaign.stock.gold,fresh.campaign.stock.gold-12);
assert.equal(applySharedIntent(graduate.checkpoint,govern,time).checkpoint.council.capital.governor,"rosa");
assert.ok(applySharedIntent(fresh,{...study,person:"lina"},time).error);
assert.ok(applySharedIntent({...fresh,campaign:{...fresh.campaign,reserve:fresh.campaign.stock}},study,time).error);
const paths=new Set();
function walk(state){
  const path=state.campaign.riverPath??"";
  if(path.length===4){
    paths.add(path);
    assert.ok(run(state,path,"helena").error);
    return;
  }
  for(const advisor of ["helena","bento"]){
    const next=run(state,path,advisor);
    assert.equal(next.error,undefined,path);
    const campaign=game.readCampaign(JSON.parse(JSON.stringify(next.checkpoint.campaign)),time);
    assert.equal(campaign.riverPath,path+(advisor==="helena"?"H":"B"));
    assert.ok(run(next.checkpoint,path,advisor).error);
    walk({...next.checkpoint,campaign});
  }
}
walk(imperial);
assert.equal(paths.size,16);
console.log("PASS · 16 caminhos, reservas, pré-requisitos, recarga, repetição e motor do Vale");
const origin=process.argv[2]??"http://127.0.0.1:6262";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.log(e.message);});
  await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(time));
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).campaign,key);
  const tap=name=>page.getByRole("button",{name,exact:typeof name==="string"}).tap();
  const start=async save=>{
    await page.goto(origin+"/reinado.html");
    if(save)await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
    await page.locator("#solo").tap();
    await page.locator("dialog.realm-stage").waitFor();
  };
  const story=page.locator(".river-story");
  const shot=async name=>{
    await page.waitForTimeout(250);
    await page.screenshot({path:dir+"/"+name+".png"});
  };
  const populated=game.openEconomy(time);
  const other=populated.campaign.cast;
  const profileCatalog=JSON.parse(await readFile("public/images/pessoas/catalogo.json","utf8"));
  populated.campaign.residents.capital.population=300;
  populated.campaign.riverPath="H";
  for(const item of profileCatalog.slice(0,25))
    populated.campaign.cast.meetings[item.id]={city:"capital",at:0,reason:"native"};
  populated.campaign.people={parteira:{home:"capital",level:1},vigia_noturno:{home:"capital",level:2}};
  populated.campaign.cast.meetings.vigia_noturno={city:"capital",at:0,reason:"work"};
  populated.council={capital:{governor:"vigia_noturno",priority:"balanced",budget:0}};
  await start(populated);
  await tap("Sociedade");await tap("Pessoas");
  const directory=page.locator("dialog.town-directory");
  assert.equal(await directory.locator(".resident>button").count(),6);
  await directory.locator(".notable-heading").filter({hasText:"300 habitantes"}).waitFor();
  await directory.getByRole("button",{name:other.names.parteira,exact:true}).waitFor();
  await directory.getByRole("button",{name:other.names.vigia_noturno,exact:true}).waitFor();
  await shot("cidade-populosa");
  assert.deepEqual(errors,[]);
  console.log("PASS cidade de 300 habitantes, seis destaques e prioridade de aprendiz e governador");
}finally{await browser.close();}
