import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({channel:"chromium",
  args:["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"]});
const page = await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
page.on("console",entry=>{
  if(entry.type()==="error" && !entry.text().includes("404")) errors.push(entry.text());
});
const url="http://127.0.0.1:5174/campanha-3d.html?playtest=largo";
const key="kw:vale-campanha-3d:v1:largo";
const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const ready=()=>page.locator("canvas[data-map3d]").waitFor({timeout:65000});

try {
  await page.goto(url);
  await ready();
  const opening=await saved();
  const fronts=opening.pieces.filter(piece=>piece.x>=20 && piece.x<=26 &&
    ["hall","tavern","townhouse","house","market","forge"].includes(piece.kind));
  assert.equal(fronts.length,6);
  assert.ok(["plaza","garden","fountain","stone-bridge","crop"].every(kind=>
    opening.pieces.some(piece=>piece.kind===kind&&piece.x>=20)));
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.screenshot({path:"reports/kw-largo-campanha-contemplar.png"});
  await page.getByRole("button",{name:"Mostrar interface",exact:true}).click();
  const targets=await page.evaluate(async () => {
    const {project}=await import("/prototype/valley.ts");
    const frame=document.querySelector("iframe").contentWindow;
    const camera=frame.kwCampaignView;
    const points=[[23.5,17.5],[23.5,20.5]].map(([x,y])=>{
      const world=project(x,y);
      return [innerWidth/2+(world.x-camera.x)*camera.zoom,innerHeight/2+(world.y-camera.y)*camera.zoom];
    });
    const [x,y]=points[0];
    for(let rise=-8;rise<44;rise+=2)for(const offset of [0,-8,8,-16,16]){
      const point=[x+offset,y-rise];
      frame.kwCampaignPick(point[0]/innerWidth,point[1]/innerHeight);
      const hit=frame.kwCampaignHit&&JSON.parse(frame.kwCampaignHit);
      if(hit?.[0]===23&&hit?.[1]===17&&hit?.[2]==="garden")return [point,points[1]];
    }
    return null;
  });
  assert.ok(targets,"O canteiro deve estar acessível na praça");
  await page.mouse.click(...targets[0]);
  await page.getByRole("region",{name:"Peça selecionada"}).getByRole("heading",{name:"Jardim",exact:true}).waitFor();
  await page.getByRole("button",{name:"Mover",exact:true}).click();
  await page.mouse.move(...targets[1]);
  await page.screenshot({path:"reports/kw-largo-campanha-editar.png"});
  await page.mouse.click(...targets[1]);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).pieces.some(piece=>
    piece.kind==="garden"&&piece.x===23&&piece.y===20),key,{timeout:5000});
  await page.reload();
  await ready();
  assert.ok((await saved()).pieces.some(piece=>piece.kind==="garden"&&piece.x===23&&piece.y===20));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({facades:fronts.map(piece=>piece.kind),moved:"garden",saved:true}));
} finally {
  await browser.close();
}
