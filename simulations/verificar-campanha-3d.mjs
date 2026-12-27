import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({channel:"chromium",
  args:["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"]});
const page = await browser.newPage({viewport:{width:1366,height:860}});
const errors = [];
page.on("pageerror",error=>errors.push(error.message));
page.on("console",entry=>{if(entry.type()==="error" && !entry.text().includes("404"))errors.push(entry.text())});
const main = "http://127.0.0.1:5174/campanha-3d.html";
const saveKey = "kw:vale-campanha-3d:v1:novo";
const saved = () => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
const rendered = () => page.locator("iframe").evaluate(frame=>frame.contentWindow.kwCampaignPieces);
const ready = () => page.locator("canvas[data-map3d]").waitFor({timeout:55000});
try {
  await page.goto(main);
  await ready();
  await page.waitForTimeout(450);
  const initial = await saved();
  assert.equal(await rendered(), initial.pieces.length);
  await page.screenshot({path:"reports/kw-campanha-3d-novo.png"});
  await page.getByRole("button",{name:"Construir",exact:true}).click();
  const house = page.getByRole("button",{name:/^Casa\b/i}).first();
  await house.waitFor({timeout:8000});
  await house.click();
  const clickTargets = await page.evaluate(async key=>{
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const {contains,territoryError}=await import("/prototype/cities.ts");
    const {project,withValleyGeography}=await import("/prototype/valley.ts");
    const state=JSON.parse(localStorage.getItem(key));
    const places=campaignPlaces(state.campaign.foundations);
    const cap=places[0];
    const targets=[];
    for(let x=cap.bounds.min.x;x<=cap.bounds.max.x;x++)for(let y=cap.bounds.min.y;y<=cap.bounds.max.y;y++){
      const cell={x,y,kind:"house",facing:0};
      if(!contains(cap.bounds,cell)||state.pieces.some(item=>item.x===x&&item.y===y))continue;
      if(withValleyGeography(state.valleySeed,()=>territoryError(cell,state.pieces,places)))continue;
      targets.push({...cell,projected:project(x+.5,y+.5)});
    }
    return targets.sort((a,b)=>Math.hypot(a.x-cap.center.x,a.y-cap.center.y)-Math.hypot(b.x-cap.center.x,b.y-cap.center.y));
  },saveKey);
  // Use the mirrored camera on the renderer to translate a known legal lot into a real click.
  const camera=await page.locator("iframe").evaluate(el=>el.contentWindow.kwCampaignView);
  assert.ok(camera);
  const target=clickTargets.map(cell=>({...cell,screenX:683+(cell.projected.x-camera.x)*camera.zoom,
    screenY:430+(cell.projected.y-camera.y)*camera.zoom})).find(cell=>cell.screenX>430&&cell.screenX<1040&&cell.screenY>180&&cell.screenY<650);
  assert.ok(target);
  await page.mouse.click(target.screenX,target.screenY);
  await page.waitForFunction(({key,x,y})=>JSON.parse(localStorage.getItem(key)).pieces.some(item=>item.x===x&&item.y===y&&item.kind==="house"),
    {key:saveKey,x:target.x,y:target.y},{timeout:7000});
  const after=await saved();
  assert.ok(after.campaign.stock.materials<initial.campaign.stock.materials);
  await page.waitForFunction(count=>document.querySelector("iframe").contentWindow.kwCampaignPieces===count,after.pieces.length);
  await page.screenshot({path:"reports/kw-campanha-3d-construcao.png"});
  await page.reload();
  await ready();
  assert.ok((await saved()).pieces.some(item=>item.x===target.x&&item.y===target.y&&item.kind==="house"));
  assert.equal(await rendered(),after.pieces.length);
  const facade=await page.evaluate(async lot=>{
    const {tileAt}=await import("/prototype/valley.ts");
    const frame=document.querySelector("iframe").contentWindow;
    const camera=frame.kwCampaignView;
    const width=innerWidth,height=innerHeight;
    const centerX=width/2+(lot.projected.x-camera.x)*camera.zoom;
    const centerY=height/2+(lot.projected.y-camera.y)*camera.zoom;
    for(let rise=7;rise<90;rise+=2)for(const offset of [0,-6,6,-12,12]){
      const point={x:centerX+offset,y:centerY-rise};
      const cell=tileAt(point,camera,width,height);
      if(cell.x===lot.x&&cell.y===lot.y)continue;
      frame.kwCampaignPick(point.x/width,point.y/height);
      const hit=frame.kwCampaignHit&&JSON.parse(frame.kwCampaignHit);
      if(hit?.[0]===lot.x&&hit?.[1]===lot.y&&hit?.[2]==="house")return point;
    }
    return null;
  },target);
  assert.ok(facade,"A construção deve ser selecionável acima de seu lote visual");
  await page.mouse.click(facade.x,facade.y);
  await page.getByRole("region",{name:"Peça selecionada"}).getByRole("heading",{name:/Casa/}).waitFor();
  await page.getByRole("button",{name:"Fechar edifício",exact:true}).click();
  await page.getByRole("button",{name:"Conselho",exact:true}).click();
  await page.screenshot({path:"reports/kw-campanha-3d-conselho.png"});
  await page.goto(main+"?playtest=imperial");
  await ready();
  assert.ok(await rendered()>after.pieces.length);
  await page.screenshot({path:"reports/kw-campanha-3d-imperial.png"});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({initial:initial.pieces.length,after:after.pieces.length,imperial:await rendered(),target,materials:[initial.campaign.stock.materials,after.campaign.stock.materials]}));
}finally{await browser.close();}
