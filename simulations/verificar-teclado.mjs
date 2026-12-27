import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6260/jogar";
const dir="reports/kw-reinado-guia";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
page.setDefaultTimeout(9000);
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
const home=page.getByRole("dialog",{name:"Reinado",exact:true});
const dirUI=page.getByRole("dialog",{name:"Cidades do reino",exact:true});
const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
const resize=async(width,height,file)=>{
  await page.setViewportSize({width,height});
  await page.waitForTimeout(300);
  if(file)await page.screenshot({path:dir+"/teclado-"+file+".png"});
};
async function shown(el){
  const box=await el.boundingBox();
  const {width,height}=page.viewportSize();
  assert(box&&box.y>=0&&box.y+box.height<=height+1&&box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));
  assert(await el.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
}
try{
  await page.goto(origin+"/reinado.html");
  await page.locator("#solo").tap();
  await button("Cidades",home).tap();
  let name="Capital";
  for(const [w,h,reduced,next] of [[844,390,148,"Serra Azul"],[390,844,390,"Vale Verde"],[568,320,128,"Porto Real"]]){
    await resize(w,h);
    await button("Renomear "+name,dirUI).tap();
    const field=dirUI.getByLabel("Nome da cidade");
    await field.fill(next);
    await resize(w,reduced,String(w));
    await shown(field);
    await shown(button("Salvar nome",dirUI));
    if(w===390)await field.press("Enter");else await button("Salvar nome",dirUI).tap();
    await resize(w,h);
    assert.equal(await page.locator("html[data-editing-space]").count(),0);
    await button("Renomear "+next,dirUI).waitFor();
    name=next;
  }
  await resize(844,390);
  await button("Voltar",dirUI).tap();
  await button("Procurar terrenos",home).tap();
  await page.getByRole("list",{name:"Terrenos sugeridos"}).getByRole("button").first().tap({timeout:30000});
  const input=page.getByLabel("Nome da cidade",{exact:true});
  await input.fill("Vila Clara");
  await resize(844,148,"fundar");
  await shown(input);
  await input.press("Enter");
  await resize(844,390);
  assert.equal(await input.inputValue(),"Vila Clara");
  assert(await button("Confirmar fundação").isEnabled());
  await page.goto(origin+"/conta.html");
  const password=page.locator('input[name="password"]');
  await password.fill("senha-ficticia");
  await resize(844,148,"conta");
  await shown(password);
  await password.blur();
  await resize(844,390);
  assert.deepEqual(errors,[]);
  console.log("PASS edição de cidade em 3 tamanhos, fundação e conta com altura reduzida");
}catch(e){
  console.log((await page.locator("body").innerText()).slice(-470));
  await page.screenshot({path:dir+"/teclado-erro.png"});
  throw e;
}finally{await browser.close();}
