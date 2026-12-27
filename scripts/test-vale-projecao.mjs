import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser=await chromium.launch({channel:"chromium"});
const base=process.argv[2]??"http://127.0.0.1:5187";
try{
  const cases=["vale","artesanal"].flatMap(library=>[30,39,45].map(angle=>({library,angle,engine:"canvas"})));
  cases.push({library:"artesanal",angle:39,engine:"webgl"});
  for(const {library,angle,engine} of cases){
    const page=await browser.newPage({viewport:{width:960,height:480},hasTouch:true,isMobile:true});
    const faults=[];
    page.on("pageerror",error=>faults.push(error.message));
    await page.goto(base+"/vila-lab.html?mostra=solo&pecas="+library+"&inclinacao="+angle+"&motor="+engine);
    await page.waitForFunction(()=>window.__vilaLab?.inspect().frameCount>0);
    const read=()=>page.evaluate(()=>window.__vilaLab.inspect());
    const initial=await read();
    assert.equal(initial.angle,angle);
    assert.equal(initial.library,library);
    assert.equal(initial.objects,7);
    assert.equal(initial.areas,1);
    const button=name=>page.getByRole("button",{name,exact:true});
    async function contemplate(value){
      await page.locator("#options summary").click();
      await button(value?"Contemplar":"Mostrar ferramentas").click();
    }
    await contemplate(true);
    const tag=".android-qa/projecao-"+library+"-"+angle;
    if(engine==="canvas")await page.screenshot({path:tag+"-aberto.jpg",quality:92});
    await contemplate(false);
    await button("Aproximar").click();
    await button("Aproximar").click();
    await contemplate(true);
    if(engine==="canvas")await page.screenshot({path:tag+"-proximo.jpg",quality:92});
    await contemplate(false);
    const state=await read();
    const fountain=state.layout.pieces.find(piece=>piece.kind==="fonte");
    function point(x,y,visualY=0){
      return {x:480+(x-state.camera.x)*state.camera.zoom,
        y:240+((y-state.camera.y)*state.floorScale+visualY)*state.camera.zoom};
    }
    const touch=await page.context().newCDPSession(page);
    const dispatch=(type,touchPoints)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints});
    const from=point(fountain.x,fountain.y,-25);
    await dispatch("touchStart",[{...from,id:1}]);
    await dispatch("touchEnd",[]);
    assert.equal((await read()).selected,fountain.id);
    await button("Mover").click();
    const target=point(728,478);
    await dispatch("touchStart",[{...target,id:1}]);
    await dispatch("touchEnd",[]);
    const moved=(await read()).layout.pieces.find(piece=>piece.id===fountain.id);
    assert.ok(Math.abs(moved.x-728)<2&&Math.abs(moved.y-478)<2);
    const a={x:460,y:190,id:1},b={x:520,y:190,id:2};
    await dispatch("touchStart",[a,b]);
    await dispatch("touchMove",[{...a,x:448},{...b,x:536}]);
    await dispatch("touchEnd",[]);
    assert.ok((await read()).camera.zoom>state.camera.zoom);
    await touch.detach();
    await button("Desfazer").click();
    assert.deepEqual((await read()).layout,initial.layout);
    const drag=await page.context().newCDPSession(page);
    const camera=(await read()).camera;
    const coord=(x,y,visualY=0)=>({
      x:480+(x-camera.x)*camera.zoom,y:240+((y-camera.y)*state.floorScale+visualY)*camera.zoom,id:1,
    });
    await drag.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[coord(fountain.x,fountain.y,-25)]});
    for(let step=1;step<=4;step++){
      await drag.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[coord(fountain.x+(728-fountain.x)*step/4,fountain.y,-25)]});
    }
    await drag.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    const dragged=(await read()).layout.pieces.find(piece=>piece.id===fountain.id);
    assert.ok(Math.abs(dragged.x-728)<2&&Math.abs(dragged.y-fountain.y)<2);
    await drag.detach();
    await button("Desfazer").click();
    assert.deepEqual((await read()).layout,initial.layout);
    assert.deepEqual(faults,[]);
    console.log("PASS",engine,library,angle,"2 zooms, seleção, toque, arrasto, pinça e desfazer");
    await page.close();
  }
}finally{await browser.close();}
