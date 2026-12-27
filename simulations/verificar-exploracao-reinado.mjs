import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6206";
const output="reports/kw-25d-candidata/exploracao";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const save=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await context.addInitScript(({key,save})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  },{key,save});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  let now=save.campaign.settledAt;
  const resume=async hours=>{
    now+=hours*3_600_000;
    await page.clock.setFixedTime(new Date(now));
    await page.goto(origin+"/reinado.html");
    await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
    await home.waitFor();
  };
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});
  const expedition=page.getByRole("region",{name:"Expedições do Quartel"});
  const book=page.getByRole("region",{name:"Livro do Reinado"});
  const homeExpeditions=()=>home.getByRole("button",{name:"Militar",exact:true}).tap();
  await resume(0);
  for(const site of [
    {id:"spring",name:"Nascente das Azenhas",choice:"Levantar o traçado de irrigação",object:"irrigation",title:"Planta dos canais",city:"Campos do Oeste",cityId:"cidade-16-58",effect:"+2 alimentos/h"},
    {id:"abbey",name:"Abadia dos Copistas",choice:"Copiar os cadernos",object:"folio",title:"Caderno dos copistas",city:"Capital",cityId:"capital",effect:"+1 tipo de patrimônio"},
  ]){
    await homeExpeditions();
    await page.screenshot({path:output+"/"+site.id+"-sala.png"});
    await home.getByRole("button",{name:site.name,exact:true}).tap();
    await expedition.getByRole("heading",{name:site.name,exact:true}).waitFor();
    await expedition.getByRole("button",{name:"Ver local no mapa",exact:true}).tap();
    await page.getByRole("button",{name:site.name,exact:true}).tap();
    await expedition.getByRole("heading",{name:site.name,exact:true}).waitFor();
    await page.screenshot({path:output+"/"+site.id+"-preparo.png"});
    const train=expedition.getByRole("button",{name:/Preparar Batedores/i});
    if(await train.isVisible())await train.tap();
    else await expedition.getByRole("button",{name:"Selecionar batedores",exact:true}).tap();
    await expedition.getByRole("button",{name:/^Partir/}).tap();
    assert.equal((await read()).campaign.adventure.order.mission,site.id);

    await resume(0);
    await home.getByText(/^Chega em /).first().waitFor();
    await resume(12);
    await page.screenshot({path:output+"/"+site.id+"-pedido.png"});
    await home.getByRole("button",{name:"Decidir na expedição",exact:true}).tap();
    await page.screenshot({path:output+"/"+site.id+"-campo.png"});
    await expedition.getByRole("button",{name:site.choice,exact:true}).tap();
    assert.ok((await read()).campaign.adventure.order.choice);

    await resume(0);
    await home.getByText(/^Volta em /).first().waitFor();
    await resume(5);
    await home.getByText(site.title,{exact:true}).first().waitFor();
    await home.getByRole("button",{name:"Escolher onde expor",exact:true}).tap();
    await book.getByRole("button",{name:site.city,exact:true}).tap();
    await book.getByText(site.effect,{exact:true}).waitFor();
    await book.getByRole("button",{name:"Dedicar monumento",exact:true}).tap();
    assert.equal((await read()).campaign.adventure.discoveries[site.id].showcase,site.cityId);
    await page.screenshot({path:output+"/"+site.id+"-livro.png"});
    await book.getByRole("button",{name:"Ver exposição em "+site.city+" no mapa",exact:true}).tap();
    const markerName=site.cityId==="capital"?"2 descobertas em Capital":site.title;
    await page.getByRole("button",{name:markerName,exact:true}).waitFor();
    await page.screenshot({path:output+"/"+site.id+"-mapa.png"});
    await resume(0);
    assert.equal((await read()).campaign.adventure.discoveries[site.id].object,site.object);
    assert.equal((await read()).campaign.adventure.discoveries.bridge.object,"map");
  }
  await home.getByRole("button",{name:"Ascensão",exact:true}).tap();
  await home.getByLabel("Projetar bairros",{exact:true}).selectOption({label:"Campos do Oeste"});
  await page.getByText("Campos do Oeste",{exact:true}).last().waitFor();
  await page.screenshot({path:output+"/projetos-fora-da-capital.png"});
  assert.deepEqual(errors,[]);
  console.log("PASS · dois sítios, decisões, exposições, marcadores, recarga e projetos fora da Capital");
}finally{
  await browser.close();
}
