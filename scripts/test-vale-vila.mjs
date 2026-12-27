import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:5187";
const output=process.argv[3]??".android-qa";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chromium",args:["--enable-unsafe-swiftshader"]});

async function visit(engine,village){
  const context=await browser.newContext({viewport:{width:960,height:480},isMobile:true,hasTouch:true});
  const page=await context.newPage();
  const faults=[];
  page.on("pageerror",error=>faults.push(error.message));
  await page.goto(origin+"/vila-lab.html?motor="+engine+"&vila="+village);
  await page.waitForFunction(()=>window.__vilaLab?.inspect().frameCount>0);
  const read=()=>page.evaluate(()=>window.__vilaLab.inspect());
  const state=await read();
  const point=(x,y,id=1)=>({x:480+(x-state.camera.x)*state.camera.zoom,y:240+(y-state.camera.y)*state.camera.zoom,id});
  const tool=name=>page.getByRole("button",{name,exact:true}).click();
  const click=(x,y)=>{const at=point(x,y);return page.mouse.click(at.x,at.y);};
  const drag=async points=>{
    const a=point(...points[0]);
    await page.mouse.move(a.x,a.y);await page.mouse.down();
    for(const coords of points.slice(1)){
      const b=point(...coords);await page.mouse.move(b.x,b.y,{steps:5});
    }
    await page.mouse.up();
  };
  return {context,page,faults,read,point,tool,click,drag};
}

try{
  for(const engine of ["canvas","webgl"]){
    const {context,page,faults,read,point,tool,click,drag}=await visit(engine,"remanso");
    const base=await read();
    if(engine==="canvas")await page.screenshot({path:output+"/remanso-base-atual.png"});
    await page.waitForTimeout(400);
    assert.equal((await read()).frameCount,base.frameCount,"redraw em repouso");
    await tool("Casa");
    await drag([[646,497],[648,509],[648,522]]);
    const added=(await read()).layout.pieces.at(-1);
    assert.equal((await read()).objects,base.objects+1);
    assert.deepEqual([added.x,added.y],[648,522]);
    await tool("Passear");
    await click(648,498);
    assert.equal((await read()).selected,added.id);
    await tool("Girar");
    assert.equal((await read()).layout.pieces.find(p=>p.id===added.id).facing,1);
    await drag([[648,498],[655,505],[666,507]]);
    const moved=(await read()).layout.pieces.find(p=>p.id===added.id);
    assert.deepEqual([moved.x,moved.y],[666,531]);
    await tool("Duplicar");
    await click(720,558);
    assert.equal((await read()).objects,base.objects+2);
    await tool("Remover");
    assert.equal((await read()).objects,base.objects+1);
    await tool("Desfazer");
    assert.equal((await read()).objects,base.objects+2);
    await tool("Desfazer");
    assert.equal((await read()).objects,base.objects+1);
    const client=await context.newCDPSession(page);
    const touch=(type,touchPoints)=>client.send("Input.dispatchTouchEvent",{type,touchPoints});
    await touch("touchStart",[point(709,423),point(753,423,2)]);
    await touch("touchMove",[point(686,423),point(775,423,2)]);
    await touch("touchEnd",[]);
    assert.ok((await read()).camera.zoom>base.camera.zoom);
    assert.equal((await read()).objects,base.objects+1);
    await client.detach();
    await page.reload();
    await page.waitForFunction(()=>window.__vilaLab?.inspect().frameCount>0);
    assert.equal((await read()).objects,base.objects+1);
    assert.deepEqual(faults,[]);
    await context.close();
    console.log("PASS",engine,"construção, mover, girar, duplicar, remover, desfazer, pinça e persistência");
  }
  const plaza=await visit("canvas","remanso");
  const plazaBefore=await plaza.read();
  await plaza.tool("Pátio");
  await plaza.drag([[486,431],[709,530]]);
  await plaza.tool("Caminho");
  await plaza.drag([[505,479],[488,502],[493,529],[525,552],[551,526]]);
  await plaza.tool("Jardim");
  await plaza.drag([[536,547],[621,595]]);
  const plazaAfter=await plaza.read();
  assert.equal(plazaAfter.areas,plazaBefore.areas+2);
  assert.equal(plazaAfter.paths,plazaBefore.paths+1);
  assert.ok(plazaBefore.layout.roads[1].some(p=>Math.hypot(p.x-plazaAfter.layout.roads.at(-1)[0].x,p.y-plazaAfter.layout.roads.at(-1)[0].y)<38));
  await plaza.tool("Passear");
  await plaza.page.screenshot({path:output+"/remanso-largo.png"});
  assert.deepEqual(plaza.faults,[]);
  await plaza.context.close();

  const garden=await visit("webgl","clareira");
  const gardenBefore=await garden.read();
  await garden.tool("Pátio");
  await garden.drag([[550,399],[701,497]]);
  await garden.tool("Caminho");
  await garden.drag([[489,563],[541,525],[585,511],[624,498],[661,457],[703,451],[747,455],[825,470]]);
  await garden.tool("Jardim");
  await garden.drag([[712,495],[803,560]]);
  await garden.drag([[548,541],[640,596]]);
  await garden.tool("Casa");
  await garden.click(540,422);
  await garden.tool("Ardósia");
  await garden.click(666,405);
  await garden.tool("Barro");
  await garden.click(756,459);
  await garden.tool("Fonte");
  await garden.click(616,455);
  await garden.tool("Árvore");
  await garden.click(694,523);
  const gardenAfter=await garden.read();
  assert.equal(gardenAfter.areas,3);
  assert.equal(gardenAfter.paths,1);
  assert.equal(gardenAfter.objects,gardenBefore.objects+5);
  assert.ok(gardenAfter.layout.pieces.some(piece=>piece.kind==="casaAzul"));
  await garden.tool("Passear");
  await garden.page.locator("#options summary").click();
  await garden.tool("Contemplar");
  assert.ok(await garden.page.locator("footer").isHidden());
  await garden.page.screenshot({path:output+"/remanso-clareira.png"});
  assert.deepEqual(garden.faults,[]);
  await garden.context.close();
  console.log("PASS duas composições produzidas pelas ferramentas do jogo");
}finally{
  await browser.close();
}
