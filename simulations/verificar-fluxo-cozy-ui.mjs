import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir,readFile} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6262";
const dir="reports/kw-fluxo-cozy";
await mkdir(dir,{recursive:true});
const checkpoint=JSON.parse(await readFile(dir+"/em-viagem.json","utf8"));
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>new URL(route.request().url()).origin===new URL(origin).origin?route.continue():route.abort());
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const load=async(save,at)=>{
    await page.goto(origin+"/reinado.html");
    await page.clock.setFixedTime(at);
    await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
    await page.locator("#solo").tap();
    await page.getByRole("dialog",{name:"Reinado",exact:true}).waitFor();
  };
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});
  const go=name=>home.getByRole("button",{name,exact:true}).tap();
  const back=process.argv.includes("--empacotado")?async()=>{await page.keyboard.press("Escape");return true}:()=>page.evaluate(async()=>{const {backOneLayer}=await import("/prototype/nativeBack.ts");return backOneLayer()});
  await load(checkpoint,new Date(checkpoint.campaign.settledAt));
  await go("Sociedade");await go("Pessoas");
  const directory=page.getByRole("dialog",{name:"Cidades do reino"});
  await directory.locator(".resident>button").first().tap();
  await page.locator(".resident-sheet").waitFor();
  assert.equal(await back(),true);
  await page.locator(".resident-sheet").waitFor({state:"detached"});
  await directory.waitFor();
  await back();
  await directory.waitFor({state:"detached"});
  await home.waitFor();
  await go("Militar");
  await home.getByRole("button",{name:"Missões",exact:true}).tap();
  await home.locator(".army-expeditions summary").tap();
  await home.getByRole("button",{name:"Acompanhar expedição",exact:true}).tap();
  const panel=page.getByRole("region",{name:"Expedições do Quartel"});
  await panel.getByText(/5 min para chegar/).waitFor();
  await page.screenshot({path:dir+"/trilha-em-viagem.png"});
  await load(await read(),new Date(checkpoint.campaign.settledAt+5*60000+100));
  // Local turns freeze wall-clock progress; one explicit turn reaches the choice.
  const advance=home.getByRole("button",{name:"Avançar 8 horas",exact:true});
  if(await advance.count())await advance.tap();
  await go("Militar");
  await home.getByRole("button",{name:"Missões",exact:true}).tap();
  await home.locator(".army-expeditions summary").tap();
  await home.getByRole("button",{name:"Decidir na expedição",exact:true}).tap();
  await panel.getByRole("button",{name:"Desenhar o caminho",exact:true}).waitFor();
  for(const [width,height] of [[568,320],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    if(!await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)){
      await page.screenshot({path:dir+"/trilha-transbordamento-"+width+".png"});
      console.log(await panel.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,children:[...el.querySelectorAll("*")].filter(item=>item.getBoundingClientRect().right>el.getBoundingClientRect().right+1).map(item=>({tag:item.tagName,cls:item.className,text:item.innerText?.slice(0,50)})).slice(0,8)})));
    }
    assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    const choose=panel.getByRole("button",{name:"Desenhar o caminho",exact:true});
    await choose.scrollIntoViewIfNeeded();
    const box=await choose.boundingBox();
    assert.ok(box&&box.width>=100&&box.height>=34&&box.x>=0&&box.x+box.width<=width+1);
    await page.screenshot({path:dir+"/trilha-escolha-"+width+".png"});
  }
  await page.screenshot({path:dir+"/trilha-escolha.png"});
  await panel.getByRole("button",{name:"Desenhar o caminho",exact:true}).tap();
  await panel.getByText("Voltando ao Quartel",{exact:true}).waitFor();
  const returning=await read();
  await load(returning,new Date(checkpoint.campaign.settledAt+8*60000+1000));
  const returnTurn=home.getByRole("button",{name:"Avançar 8 horas",exact:true});
  if(await returnTurn.count())await returnTurn.tap();
  assert.equal((await read()).campaign.adventure.discoveries.trail.object,"map");
  await page.screenshot({path:dir+"/trilha-retorno.png"});
  assert.deepEqual(errors,[]);
  console.log("PASS Voltar fecha uma camada, cidade preservada, viagem curta, escolha e retorno com descoberta salva");
}finally{await browser.close()}
