import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir,readFile} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6260/jogar";
const dir="reports/kw-reinado-guia";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
page.setDefaultTimeout(25000);
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const start=async()=>{
  await page.goto(origin+"/reinado.html");
  await page.locator("#solo").tap();
  await page.getByRole("dialog",{name:"Reinado",exact:true}).waitFor();
};
const nav=page.getByRole("navigation",{name:"Áreas do reino"});
const home=page.locator("dialog.realm-stage[aria-label=Reinado]");
const tap=(name,root=home)=>root.getByRole("button",{name,exact:true}).tap();
const go=name=>tap(name,nav);
const shot=async name=>{
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode().catch(()=>{}))));
  await page.waitForTimeout(90);
  await page.screenshot({path:dir+"/hall-"+name+".png"});
  const sizes=await home.locator(".stage-body").evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]);
  if(sizes[0]!==sizes[1]||sizes[2]+1<sizes[3])console.log(name,sizes);
  assert.equal(sizes[0],sizes[1]);
  if(name.endsWith("-infra"))assert.equal(sizes[2],sizes[3]);
};
const load=async save=>{
  await page.goto(origin+"/reinado.html");
  await page.clock.setFixedTime(new Date(save.campaign.settledAt));
  await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
  await start();
};
const tour=async(prefix,w,h)=>{
  await page.setViewportSize({width:w,height:h});
  for(const [id,name] of Object.entries({home:"Reinado",infra:"Infraestrutura",forces:"Militar",soc:"Sociedade",history:"Legado",rank:"Ascensão"})){
    await go(name);
    await shot(prefix+w+"-"+id);
    if(id==="infra"){
      assert.equal(await home.locator(".room-towns > *").count(),10);
      assert.equal(await home.locator(".future-town").count(),prefix==="start"?1:0);
    }
    if(id==="history")await home.getByText(/^Capítulos ·/).waitFor();
    if(id==="forces"){await tap("Recrutar");await shot(prefix+w+"-units");}
  }
};
try{
  await start();await page.waitForLoadState("networkidle");
  const save=await read();
  await tour("start",844,390);
  save.council={capital:{governor:"mira",priority:"welfare",budget:0}};
  await load(save);
  await go("Sociedade");
  await shot("society");
  await tap("Recusar");
  await page.waitForTimeout(450);
  const declined=await read();
  assert.equal(declined.campaign.councilLog.at(-1).answer,"decline");
  await load(declined);
  await go("Sociedade");
  assert.equal(await home.locator(".room-events article").count(),0);
  await load(save);
  await go("Sociedade");
  await tap("Pontos de Sociedade");
  assert.equal(await home.locator(".influence-index").count(),0);
  await tap("Fechar pontos");
  await home.locator(".room-alert").tap();
  const directory=page.getByRole("dialog",{name:"Cidades do reino"});
  await directory.getByText(/Com abastecimento pleno/).waitFor();
  await tap("Voltar",directory);
  await home.locator(".room-events article").first().waitFor();
  await shot("fair");
  await tap("Aceitar");
  await page.waitForTimeout(440);
  assert.equal((await read()).campaign.decisions.at(-1).kind,"fair");
  await go("Governo");
  await shot("government");
  assert.match(await home.locator(".council-seat").first().getAttribute("aria-label"),/2 avisos/);
  await go("Sociedade");
  assert.equal(await home.locator(".room-events button").count(),0);
  await tap("Ver influência do reino");
  assert.equal(await home.locator(".influence-index button").count(),5);
  await tap("Voltar");
  await home.locator(".room-alert").waitFor();
  const imperial=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
  imperial.campaign.residents.capital.satisfaction=48;
  await load(imperial);
  for(const [w,h] of [[844,390],[390,844],[568,320],[1280,720]])await tour("late",w,h);
  await go("Infraestrutura");
  await home.locator(".room-towns button").nth(3).tap();
  await directory.waitFor();
  await tap("Voltar",directory);
  await go("Militar");await tap("Recrutar");
  if(await home.getByRole("button",{name:"Recrutar Cavaleiros"}).isEnabled()){
    await tap("Recrutar Cavaleiros");
    await page.waitForTimeout(440);
    assert.ok((await read()).campaign.adventure.crews.includes("riders"));
    console.log("PASS Cavaleiros");
  }
  const many=structuredClone(imperial);
  many.campaign.decisions=[];
  many.campaign.councilLog=[];
  for(const [id,person] of Object.entries(many.campaign.residents)){
    person.satisfaction=55;
    person.heldFair=false;
    person.festival=0;
    many.council[id].priority="welfare";
    many.council[id].budget=0;
  }
  await load(many);
  await go("Sociedade");
  const queue=home.locator(".realm-requests .hero-mail");
  assert.ok(await queue.count()>1);
  await shot("central");
  const first=queue.first();
  const title=await first.locator("span").evaluate(el=>el.lastChild.textContent);
  const originName=(await first.locator("small").innerText()).split(" · ").at(-2);
  await first.tap();
  await home.locator(".council-talk h4").filter({hasText:title}).waitFor();
  await tap("Fechar audiência");
  await tap("Pessoas");
  await directory.locator(".town-list").getByRole("button",{name:originName,exact:true}).tap();
  await tap("Decisões",directory);
  const local=directory.locator(".hero-mail").filter({hasText:title}).first();
  await local.tap();
  await tap("Recusar",directory);
  await page.waitForTimeout(430);
  await tap("Voltar",directory);
  assert.equal(await queue.filter({hasText:originName}).filter({hasText:title}).count(),0);
  console.log("PASS central e decisão local");
  assert.deepEqual(errors,[]);
  console.log("PASS Salas");
}catch(e){await page.screenshot({path:dir+"/hall-error.png"});console.log(errors);throw e;}
finally{await browser.close();}
