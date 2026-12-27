import assert from "node:assert/strict";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:915,height:412},hasTouch:true,isMobile:true,deviceScaleFactor:2});
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
const button=name=>page.getByRole("button",{name,exact:true});
const key="kw:vale-campanha-25d:v1:imperial";
const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
try{
  await page.goto(root+"/campanha-25d.html?playtest=imperial&perfil=1");
  await page.locator("canvas[data-map25d]").waitFor({timeout:20000});
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  const state=await saved();
  assert.ok(state.pieces.length>=200);
  await button("Construir").tap();
  await button("Fechar catálogo").tap();
  await button("Rua").tap();
  await page.getByRole("region",{name:"Traçado de rua"}).getByRole("combobox",{name:"Material"}).selectOption("stone");
  await button("Desenhar ao arrastar").tap();
  const path=await page.evaluate(async state=>{
    const valley=await import("/prototype/valley.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const {curveLots,joinUrbanStroke}=await import("/prototype/urbanCurves.ts");
    const {canonicalPlacement}=await import("/prototype/placementGeometry.ts");
    const {planUrbanEdit}=await import("/prototype/urbanEditor.ts");
    const places=campaignPlaces(state.campaign.foundations);
    const map=document.querySelector("canvas[data-map25d]").getBoundingClientRect();
    const camera=valley.focus(places[0].center,Math.max(.29,Math.min(.82,map.width/1400,map.height/950)));
    camera.y-=74;
    window.__valeRenderAudit.camera(camera);
    const screen=point=>{
      const p=valley.project(point.x,point.y);
      return {x:map.left+map.width*.5+(p.x-camera.x)*camera.zoom,y:map.top+map.height*.5+(p.y-camera.y)*camera.zoom};
    };
    return valley.withValleyGeography(state.valleySeed,()=>{
      for(let y=9;y<=22;y++)for(let x=9;x<25;x++){
        const points=[{x:x+.5,y:y+.5},{x:x+1.5,y:y+1.25},{x:x+3.5,y:y+.5}];
        const targets=points.map(screen);
        if(!targets.every(p=>p.y>60&&p.y<260&&document.elementFromPoint(p.x,p.y)?.hasAttribute("data-map25d")))continue;
        const samples=[points[0]];
        for(let i=1;i<points.length;i++){
          for(const t of [.3,.6,1]){
            const point=canonicalPlacement({
              x:points[i-1].x+(points[i].x-points[i-1].x)*t,
              y:points[i-1].y+(points[i].y-points[i-1].y)*t,
            },false);
            const prior=samples.at(-1);
            if(Math.hypot(point.x-prior.x,point.y-prior.y)>=.18)samples.push(point);
          }
        }
        // CDP can quantize touch coordinates before dispatch. Use a route with clearance.
        const adjustments=[-.09,0,.09];
        if(adjustments.every(dx=>adjustments.every(dy=>{
          const shifted=samples.map(point=>({x:point.x+dx,y:point.y+dy}));
          const coverage=curveLots(joinUrbanStroke(shifted,state.urbanStreets??[],state.pieces));
          return !planUrbanEdit("street","paint","stone",coverage,state.pieces,state.roads,places).error;
        })))return targets;
      }
    });
  },state);
  assert.ok(path,"O cenário Imperial deve oferecer uma rua desenhável na área visível.");
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  await touch("touchStart",[{...path[0],id:1}]);
  for(let i=1;i<path.length;i++){
    for(const t of [.3,.6,1])await touch("touchMove",[{id:1,
      x:path[i-1].x+(path[i].x-path[i-1].x)*t,y:path[i-1].y+(path[i].y-path[i-1].y)*t}]);
  }
  await touch("touchEnd",[]);
  assert.ok(await button("Aplicar trecho").isEnabled(), await page.getByRole("region",{name:"Traçado de rua"}).innerText());
  await button("Aplicar trecho").tap();
  const priorStrokes=JSON.stringify(state.urbanStreets??[]);
  await page.waitForFunction(({key,priorStrokes})=>
    JSON.stringify(JSON.parse(localStorage.getItem(key)).urbanStreets??[])!==priorStrokes,{key,priorStrokes});
  const applied=await saved();
  assert.ok(applied.pieces.length>state.pieces.length);
  await page.screenshot({path:"reports/kw-25d-rua-imperial-toque-emulado.png"});
  await touch("touchStart",[{...path[0],id:1}]);
  await touch("touchMove",[{...path[1],id:1}]);
  const other={x:path[1].x+45,y:path[1].y+18,id:2};
  await touch("touchStart",[{...path[1],id:1},other]);
  await touch("touchMove",[{x:path[1].x-10,y:path[1].y,id:1},{...other,x:other.x+15}]);
  await touch("touchEnd",[]);
  assert.equal(await button("Aplicar trecho").isDisabled(),true);
  assert.deepEqual((await saved()).urbanStreets,applied.urbanStreets);

  await page.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(this.canvas.matches("canvas[data-map25d]")&&image instanceof HTMLImageElement){
        const draws=window.fixtureDraws??=[];
        draws.push({image,args,matrix:this.getTransform(),opacity:this.globalAlpha});
        if(draws.length>1000)draws.shift();
      }
      return draw.call(this,image,...args);
    };
  });
  const largoKey="kw:vale-campanha-25d:v1:largo";
  await page.goto(root+"/campanha-25d.html?playtest=largo&perfil=1");
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  await page.waitForFunction(()=>window.fixtureDraws?.length>10);
  await button("Construir").tap();
  await page.getByRole("button",{name:/^Casa\b/}).first().tap();
  const hiddenPlot=await page.evaluate(async key=>{
    const state=JSON.parse(localStorage.getItem(key));
    const valley=await import("/prototype/valley.ts");
    const {largoCenter}=await import("/prototype/largoDoVale.ts");
    const {territoryError}=await import("/prototype/cities.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const places=campaignPlaces(state.campaign.foundations);
    const camera=valley.focus(largoCenter,Math.max(.65,Math.min(1.75,innerWidth/890,innerHeight/510)));
    const canvas=document.querySelector("canvas[data-map25d]");
    const mapScale=canvas.width/innerWidth;
    const sample=document.createElement("canvas");
    sample.width=sample.height=1;
    const ctx=sample.getContext("2d",{willReadFrequently:true});
    return valley.withValleyGeography(state.valleySeed,()=>{
      for(let y=8.125;y<22;y+=.25)for(let x=8.125;x<27;x+=.25){
        const piece={x,y,kind:"house",facing:0};
        if(territoryError(piece,state.pieces,places))continue;
        const p=valley.project(x+.5,y+.5);
        const touch={x:innerWidth*.5+(p.x-camera.x)*camera.zoom,y:innerHeight*.5+(p.y-camera.y)*camera.zoom};
        if(!document.elementFromPoint(touch.x,touch.y)?.matches("canvas[data-map25d]"))continue;
        for(const {image,args,matrix} of window.fixtureDraws.slice(-150).reverse()){
          const [dx,dy,dw,dh]=args.slice(-4);
          if(!dw||!dh||!image.src.match(/\/sprites\/|\/prototype\/art\//))continue;
          const local=matrix.inverse().transformPoint({x:touch.x*mapScale,y:touch.y*mapScale});
          const u=(local.x-dx)/dw,v=(local.y-dy)/dh;
          if(u<.12||u>.88||v<.1||v>.65)continue;
          const [sx,sy,sw,sh]=args.length===8?args:[0,0,image.width,image.height];
          ctx.clearRect(0,0,1,1);
          ctx.drawImage(image,Math.floor(sx+u*sw),Math.floor(sy+v*sh),1,1,0,0,1,1);
          if(ctx.getImageData(0,0,1,1).data[3]>235)return {piece,touch};
        }
      }
    });
  },largoKey);
  assert.ok(hiddenPlot,"Deve haver um lote válido encoberto por uma silhueta opaca.");
  await page.evaluate(()=>{window.fixtureDraws.length=0;});
  await page.touchscreen.tap(hiddenPlot.touch.x,hiddenPlot.touch.y);
  await page.waitForFunction(()=>window.fixtureDraws.some(draw=>draw.opacity===.36));
  const beforeCancel=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),largoKey);
  await button("Cancelar posicionamento").tap();
  assert.ok(await button("Posicionar").isDisabled(),"Cancelar a prévia mantém a ferramenta selecionada.");
  assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).pieces,largoKey),beforeCancel.pieces);
  await page.touchscreen.tap(hiddenPlot.touch.x,hiddenPlot.touch.y);
  const position=button("Posicionar");
  assert.equal(await position.isEnabled(),true);
  await page.screenshot({path:"reports/kw-25d-edicao-sob-fachada-toque.png"});
  const readLargo=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),largoKey);
  const beforePlacement=await readLargo();
  const draft={...hiddenPlot.touch,id:1};
  await touch("touchStart",[draft]);
  await touch("touchMove",[{...draft,x:draft.x+15}]);
  await touch("touchCancel",[]);
  assert.deepEqual((await readLargo()).pieces,beforePlacement.pieces);
  await position.tap();
  await page.waitForFunction(({key,piece})=>JSON.parse(localStorage.getItem(key)).pieces.some(p=>
    p.kind===piece.kind&&Math.abs(p.x-piece.x)<.13&&Math.abs(p.y-piece.y)<.13),{key:largoKey,piece:hiddenPlot.piece});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({engine:"Chromium, toque emulado",startingPieces:state.pieces.length,
    addedPieces:applied.pieces.length-state.pieces.length,pinchCancelledDraft:true,hiddenPlot:hiddenPlot.piece,cancelledBuildDrag:true}));
}finally{
  await browser.close();
}
