import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser=await chromium.launch({channel:"chromium",args:["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
page.on("console",event=>{if(event.type()==="error"&&!event.text().includes("404"))errors.push(event.text());});
const url="http://127.0.0.1:5174/comparar-vila.html?acervo=1";
const key="kw:comparar-largo:v1";
const point=(x,y)=>({x:720+((x-y)-(25.2-16))*36*(1440/890),y:450+((x+y)-(25.2+16))*18*(1440/890)});
const click=async(x,y)=>{const at=point(x,y);await page.mouse.click(at.x,at.y);};
const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
try {
  await page.goto(url);
  await page.locator("main[data-ready=true]").waitFor({timeout:45000});
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.screenshot({path:"reports/kw-comparacao-25d.png"});
  await page.getByRole("button",{name:"Mostrar ferramentas",exact:true}).click();
  await page.getByRole("button",{name:"2.5D com relevo",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("iframe").contentWindow.kwCampaignHybrid===true&&document.querySelector("#hint").value==="",
    null,{timeout:55000});
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.waitForTimeout(380);
  await page.screenshot({path:"reports/kw-largo-relevo-hibrido.png"});
  await page.getByRole("button",{name:"Mostrar ferramentas",exact:true}).click();
  await page.getByRole("button",{name:"3D autoral",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("iframe").contentWindow.kwCampaignPieces>0&&
    document.querySelector("iframe").contentWindow.kwCampaignHybrid===false&&document.querySelector("#hint").value==="",
    null,{timeout:55000});
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.waitForTimeout(380);
  await page.screenshot({path:"reports/kw-comparacao-3d.png"});
  await page.getByRole("button",{name:"Mostrar ferramentas",exact:true}).click();
  await page.getByRole("button",{name:"Casa",exact:true}).click();
  await click(21.4,21.9);
  const added=(await saved()).pieces.at(-1);
  assert.equal(added.kind,"townhouse");
  await page.getByRole("button",{name:"Passear e mover",exact:true}).click();
  const ground=page.getByRole("button",{name:"Selecionar pelo solo"});
  if(await ground.getAttribute("aria-pressed")!=="true")await ground.click();
  const from=point(21.4,21.9),to=point(21.8,22.5);
  await page.mouse.move(from.x,from.y);await page.mouse.down();
  await page.mouse.move(to.x,to.y,{steps:8});await page.mouse.up();
  assert.ok(Math.abs((await saved()).pieces.at(-1).x-added.x)>.25);
  await page.getByRole("button",{name:"Selecionar pelo solo"}).click();
  await page.getByRole("button",{name:"2.5D artesanal",exact:true}).click();
  await page.getByRole("button",{name:"Selecionar pelo solo"}).click();
  await click(24.5,13.5);
  const turn=page.getByRole("button",{name:"Girar 90°"});
  const orientations=[];
  for(let i=0;i<4;i++){
    await turn.click();
    orientations.push((await saved()).pieces.find(p=>p.kind==="townhouse"&&p.x===24&&p.y===13).turn);
  }
  assert.deepEqual(orientations,[1,2,3,0]);
  await page.getByRole("button",{name:"Árvore",exact:true}).click();
  await click(26.4,13.4);
  const tree=(await saved()).pieces.at(-1);
  assert.equal(tree.kind,"tree");
  assert.ok(tree.x%1!==0&&tree.y%1!==0);
  await page.getByRole("button",{name:"Caminho",exact:true}).click();
  const points=[[20.3,21],[21,21.4],[21.8,21.35],[22.5,20.5]].map(p=>point(...p));
  await page.mouse.move(points[0].x,points[0].y);await page.mouse.down();
  for(const p of points.slice(1))await page.mouse.move(p.x,p.y,{steps:5});
  await page.mouse.up();
  assert.equal((await saved()).paths.length,2);
  await page.getByRole("button",{name:"2.5D com relevo",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("iframe").contentWindow.kwCampaignHybrid===true,null,{timeout:50000});
  assert.equal(await page.locator("iframe").evaluate(el=>el.contentWindow.kwCampaignPieces),(await saved()).pieces.length);
  await page.getByRole("button",{name:"Passear e mover",exact:true}).click();
  if(await ground.getAttribute("aria-pressed")!=="true")await ground.click();
  await click(24.5,13.5);
  await turn.click();
  assert.equal((await saved()).pieces.find(piece=>piece.kind==="townhouse"&&piece.x===24&&piece.y===13).turn,1);
  await page.getByRole("button",{name:"3D autoral",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector("iframe").contentWindow.kwCampaignHybrid===false);
  await page.reload();
  await page.locator("main[data-ready=true]").waitFor();
  assert.equal((await saved()).paths.length,2);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({orientations,tree:[tree.x,tree.y],savedPaths:2}));
}finally{await browser.close();}
