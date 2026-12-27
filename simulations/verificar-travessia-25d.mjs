import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
const origin=process.argv[2]??"http://127.0.0.1:5174";
const capture=process.argv[3]??"reports/kw-25d-portao-travessia.png";
const checkGeometry=process.argv.includes("--geometria");
const closeCapture=kind=>capture.replace(/\.png$/, "-"+kind+".png");
const base=origin+"/campanha-25d.html?playtest=imperial&perfil=1";
const key="kw:vale-campanha-25d:v1:imperial";
const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const button=name=>page.getByRole("button",{name,exact:true});
const ready=()=>page.locator(".valley-opening").waitFor({state:"hidden"});

try {
  await page.goto(base);
  await ready();
  const original=await saved();
  const scenario=await page.evaluate(async original=>{
    const valley=await import("/prototype/valley.ts");
    const {campaignPlaces,planGateRoute}=await import("/prototype/foundation.ts");
    const {roadAnchors,roadError,resolveRoadPoints}=await import("/prototype/territorialRoads.ts");
    const {curveLots,joinUrbanStroke}=await import("/prototype/urbanCurves.ts");
    const {planUrbanEdit}=await import("/prototype/urbanEditor.ts");
    return valley.withValleyGeography(original.valleySeed,()=>{
      const places=campaignPlaces(original.campaign.foundations);
      const pieces=original.pieces.filter(piece=>!valley.isBridgeKind(piece.kind));
      const gates=roadAnchors(pieces,places);
      const skipped={};
      const skip=reason=>skipped[reason]=(skipped[reason]??0)+1;
      for(const [i,a] of gates.entries())for(const [j,b] of gates.entries()){
        if(!a.gate||!b.gate||a.gate===b.gate)continue;
        const plan=planGateRoute(a,b,places,pieces,"test");
        if(!plan?.bridge)continue;
        const connected=[...pieces,plan.bridge];
        const anchors=roadAnchors(connected,places);
        const error=roadError(plan.road,connected,anchors,places);
        if(error){skip(error);continue;}
        const gate=resolveRoadPoints(plan.road.points,anchors)[0];
        for(const entry of connected.filter(p=>valley.isRoad(p.kind)&&!p.surface)){
          const end={x:entry.x+.5,y:entry.y+.5};
          const scale=Math.hypot(end.x-gate.x,end.y-gate.y);
          if(scale>2.2||Math.min(Math.abs(end.x-gate.x),Math.abs(end.y-gate.y))>.01)continue;
          for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
            if(Math.abs(dx)+Math.abs(dy)<2)continue;
            const start={x:end.x+dx,y:end.y+dy};
            const input=[start,{x:start.x*.55+end.x*.45+.125,y:start.y*.55+end.y*.45-.125},end];
            const snapped=joinUrbanStroke(input,[],connected);
            const urban=planUrbanEdit("street","paint","stone",curveLots(snapped),connected,[plan.road],places);
            if(urban.error||urban.cost.materials<1){skip(urban.error||"no cost");continue;}
            const projected=valley.project(gate.x,gate.y);
            const camera={x:projected.x,y:projected.y,zoom:1.05};
            const screen=p=>{
              const at=valley.project(p.x,p.y);
              return {x:innerWidth*.5+(at.x-camera.x)*camera.zoom,y:innerHeight*.5+(at.y-camera.y)*camera.zoom};
            };
            const span=valley.footprint(plan.bridge);
            const bridgeCenter=valley.project(plan.bridge.x+span.x*.5,plan.bridge.y+span.y*.5);
            const overview={x:(projected.x+bridgeCenter.x)*.5,y:(projected.y+bridgeCenter.y)*.5,zoom:.88};
            return {i,j,input:input.map(screen),camera,overview,end,gate,span,bridge:plan.bridge,bridgeCenter};
          }
        }
      }
      return {missing:true,gates:gates.length,skipped};
    });
  },original);
  assert.ok(!scenario.missing,JSON.stringify(scenario));
  await page.evaluate(({key,original})=>localStorage.setItem(key,JSON.stringify({
    ...original,pieces:original.pieces.filter(piece=>piece.kind!=="bridge"&&piece.kind!=="stone-bridge"),
    roads:[],urbanStreets:[]
  })),{key,original});
  await page.reload();
  await ready();
  await button("Construir").click();
  await button("Fechar catálogo").click();
  await button("Ligação territorial").click();
  await button("Ligar portões").click();
  await page.getByLabel("Portão de partida").selectOption(String(scenario.i));
  await page.getByLabel("Portão de destino").selectOption(String(scenario.j));
  await page.getByText("Inclui ponte de madeira",{exact:false}).waitFor();
  await button("Salvar estrada").click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).roads.length===1,key);
  const traversed=await saved();
  assert.equal(traversed.pieces.filter(p=>p.adaptive).length,1);
  await button("Fechar estradas").click();
  await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),scenario.camera);
  await button("Rua").click();
  await page.getByRole("region",{name:"Traçado de rua"}).getByLabel("Material").selectOption("stone");
  for(const point of scenario.input)await page.mouse.click(point.x,point.y);
  await button("Aplicar trecho").click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).urbanStreets?.length===1,key);
  const joined=await saved();
  assert.deepEqual(joined.urbanStreets[0].points.at(-1),scenario.end);
  assert.deepEqual(joined.roads,traversed.roads);
  assert.ok(joined.campaign.stock.materials<traversed.campaign.stock.materials);
  await page.reload();
  await ready();
  await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),scenario.overview);
  await page.waitForLoadState("networkidle");
  assert.deepEqual((await saved()).roads,joined.roads);
  assert.deepEqual((await saved()).urbanStreets,joined.urbanStreets);
  await button("Construir").click();
  await button("Fechar catálogo").click();
  await button("Ligação territorial").click();
  await page.screenshot({path:capture});
  if(checkGeometry){
    await button("Fechar estradas").click();
    const close={...scenario.bridgeCenter,zoom:1.32};
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),close);
    await page.screenshot({path:closeCapture("madeira")});
    await page.mouse.click(720,450-12*close.zoom);
    const panel=page.getByRole("region",{name:"Peça selecionada"});
    await panel.getByRole("heading",{name:"Ponte de madeira"}).waitFor();
    const savedCrossing=(await saved()).pieces.find(piece=>piece.adaptive);
    await panel.getByRole("button",{name:"Girar",exact:true}).click();
    assert.deepEqual((await saved()).pieces.find(piece=>piece.adaptive),savedCrossing);
    assert.deepEqual((await saved()).roads,joined.roads);

    await page.evaluate(({key,original})=>localStorage.setItem(key,JSON.stringify({
      ...original,pieces:original.pieces.filter(piece=>piece.kind!=="bridge"&&piece.kind!=="stone-bridge"),
      roads:[],urbanStreets:[]
    })),{key,original});
    await page.reload();
    await ready();
    await button("Construir").click();
    const catalog=page.getByRole("region",{name:"Catálogo"});
    await catalog.getByRole("button",{name:"Governo e infraestrutura",exact:true}).click();
    await catalog.getByRole("button",{name:/^Ponte de pedra/}).click();
    if(scenario.bridge.facing)await button("Girar prévia").click();
    const target=await page.evaluate(async where=>{
      const {project}=await import("/prototype/valley.ts");
      return project(where.x+.5,where.y+.5);
    },scenario.bridge);
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),{...target,zoom:1.05});
    await page.mouse.click(720,450);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).pieces.some(piece=>piece.kind==="stone-bridge"),key);
    const stone=(await saved()).pieces.find(piece=>piece.kind==="stone-bridge");
    assert.equal(stone.adaptive,true);
    assert.equal(stone.facing,scenario.bridge.facing);
    assert.equal(stone.x,scenario.bridge.x);
    assert.equal(stone.y,scenario.bridge.y);
    await page.reload();
    await ready();
    assert.deepEqual((await saved()).pieces.find(piece=>piece.kind==="stone-bridge"),stone);
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),close);
    await page.screenshot({path:closeCapture("pedra")});
    const secondCrossing=await page.evaluate(async ({key,firstFacing})=>{
      const valley=await import("/prototype/valley.ts");
      const {territoryError,clearNaturalGrowth}=await import("/prototype/cities.ts");
      const {campaignPlaces}=await import("/prototype/foundation.ts");
      const save=JSON.parse(localStorage.getItem(key));
      const places=campaignPlaces(save.campaign.foundations);
      const facing=1-firstFacing;
      return valley.withValleyGeography(save.valleySeed,()=>{
        for(let y=4;y<55;y++)for(let x=4;x<valley.SIZE-4;x++){
          if(!valley.isRiver({x:x+(facing?0:1),y:y+(facing?1:0)}))continue;
          const candidate={x,y,facing,kind:"stone-bridge",adaptive:true};
          if(territoryError(candidate,clearNaturalGrowth(candidate,save.pieces,places),places))continue;
          const size=valley.footprint(candidate);
          const entry=valley.project(x+.5,y+.5);
          const middle=valley.project(x+size.x*.5,y+size.y*.5);
          return {candidate,entry,middle,size};
        }
      });
    },{key,firstFacing:stone.facing});
    assert.ok(secondCrossing);
    await button("Construir").click();
    await catalog.getByRole("button",{name:"Governo e infraestrutura",exact:true}).click();
    await catalog.getByRole("button",{name:/^Ponte de pedra/}).click();
    if(secondCrossing.candidate.facing)await button("Girar prévia").click();
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),{...secondCrossing.entry,zoom:1.05});
    await page.mouse.click(720,450);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).pieces.filter(piece=>piece.kind==="stone-bridge").length===2,key);
    await page.reload();
    await ready();
    const secondStone=(await saved()).pieces.find(piece=>piece.kind==="stone-bridge"&&piece.facing!==stone.facing);
    assert.equal(secondStone?.x,secondCrossing.candidate.x);
    assert.equal(secondStone?.y,secondCrossing.candidate.y);
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),{...secondCrossing.middle,zoom:1.32});
    await page.screenshot({path:closeCapture("segundo-eixo")});
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({gate:scenario.gate,approach:scenario.end,span:scenario.span,persisted:true,checkGeometry}));
}finally {
  await browser.close();
}
