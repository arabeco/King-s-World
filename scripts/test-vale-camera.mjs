import assert from "node:assert/strict";
import { chromium } from "playwright";

const base=process.argv[2]??"http://127.0.0.1:5181";
const browser=await chromium.launch({channel:"chromium"});
const url=base+"/imperio.html?escala=25&perfil=1";
const viewport={width:1440,height:850};
const reset=page=>page.evaluate(()=>{
  window.__valeRenderAudit.frames.length=0;
  window.__valeRenderAudit.commits.length=0;
});
async function measurements(page) {
  await page.waitForFunction(()=>window.__valeRenderAudit.frames.length>0);
  return page.evaluate(()=>({frames:window.__valeRenderAudit.frames.length,commits:window.__valeRenderAudit.commits.length}));
}

try {
  const page=await browser.newPage({viewport,reducedMotion:"reduce"});
  const faults=[];
  page.on("pageerror",error=>faults.push(error.message));
  await page.goto(url);
  await measurements(page);
  const marker=page.locator(".valley-city-label").filter({hasText:/^Capital$/});
  await marker.waitFor();
  const before=await marker.evaluate(node=>node.style.transform);
  await reset(page);
  await page.mouse.move(380,530);
  await page.mouse.down();
  await page.mouse.move(540,560,{steps:16});
  await page.mouse.up();
  const after=await marker.evaluate(node=>node.style.transform);
  assert.notEqual(after,before);
  const drag=await measurements(page);
  assert.equal(drag.commits,0);

  await reset(page);
  await page.mouse.move(650,425);
  await page.mouse.wheel(0,-85);
  const wheel=await measurements(page);
  assert.equal(wheel.commits,0);
  await page.getByRole("button",{name:"Capital Máxima",exact:true}).click();
  await page.waitForFunction(()=>document.querySelector(".valley-city-label")?.style.display==="none");
  assert.deepEqual(faults,[]);

  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const mobile=await context.newPage();
  const session=await context.newCDPSession(mobile);
  await mobile.goto(url);
  await measurements(mobile);
  await mobile.waitForTimeout(250);
  await reset(mobile);
  const pair=(distance)=>[{x:700-distance,y:375,id:1},{x:700+distance,y:375,id:2}];
  await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:pair(32)});
  for(const distance of [40,52,64,76]) {
    await session.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:pair(distance)});
  }
  await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  const pinch=await measurements(mobile);
  assert.equal(pinch.commits,0);

  const retina=await browser.newPage({viewport,reducedMotion:"reduce",deviceScaleFactor:2});
  await retina.goto(url);
  await retina.waitForFunction(()=>window.__valeRenderAudit.frames.some(frame=>frame.width===2880));
  await reset(retina);
  await retina.evaluate(async()=>{
    const audit=window.__valeRenderAudit;
    for(let i=0;i<8;i++) {
      audit.camera({x:120+i*10,y:430,zoom:.73});
      await new Promise(requestAnimationFrame);
    }
  });
  const moving=await retina.evaluate(()=>window.__valeRenderAudit.frames.map(f=>f.width));
  await retina.waitForFunction(()=>window.__valeRenderAudit.frames.at(-1)?.width===2880);
  assert.equal(await retina.locator("canvas").getAttribute("width"),"2880");
  console.log(JSON.stringify({drag,wheel,pinch,motionRaster:Math.min(...moving),restoredRaster:2880}));
} finally {
  await browser.close();
}
