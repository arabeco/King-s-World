import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
const root=process.argv[2]??"http://127.0.0.1:5174";
const url=root+"/campanha-25d.html?playtest=imperial&perfil=1";
const key="kw:vale-campanha-25d:v1:imperial";
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
const ready=()=>page.locator(".valley-opening").waitFor({state:"hidden",timeout:25000});
const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
try {
  await page.goto(url);
  await ready();
  const original=await read();
  const levels=["rustic","prosperous","noble","royal","imperial"];
  const camera=await page.evaluate(async ()=>{
    const {focus}=await import("/prototype/valley.ts");
    const {cities}=await import("/prototype/cities.ts");
    const view=focus(cities[0].center,.92);
    return {...view,y:view.y-75};
  });
  const seen=new Set();
  for(const [index,luxury] of levels.entries()){
    await page.evaluate(async ({key,original,luxury})=>{
      const {hasLuxuryArt,supportsLuxury}=await import("/prototype/valley.ts");
      const pieces=original.pieces.map(piece=>hasLuxuryArt(piece.kind)||supportsLuxury(piece.kind)?
        {...piece,luxury}:piece);
      localStorage.setItem(key,JSON.stringify({...original,pieces,architecture:{preferences:{capital:luxury}},editUndo:undefined}));
    },{key,original,luxury});
    await page.reload();
    await ready();
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),camera);
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>450);
    const changed=await read();
    const functional=({luxury,...piece})=>piece;
    assert.deepEqual(changed.pieces.map(functional),original.pieces.map(functional));
    assert.equal(changed.campaign.rank,original.campaign.rank);
    assert.equal(changed.pieces.find(piece=>piece.kind==="citadel")?.luxury,luxury);
    const pixels=await page.locator("canvas[data-map25d]").evaluate(canvas=>canvas.toDataURL());
    assert.ok(!seen.has(pixels),"A vista de "+luxury+" precisa ser visualmente distinta.");
    seen.add(pixels);
    await page.screenshot({path:"reports/kw-25d-patamar-"+(index+1)+"-"+luxury+".png"});
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({levels,pieces:original.pieces.length,sameGeography:true,sameOperationalLayout:true}));
}finally {
  await browser.close();
}
