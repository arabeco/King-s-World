import assert from "node:assert/strict";
import { chromium } from "playwright";

const base=process.argv[2]??"http://127.0.0.1:5187";
const browser=await chromium.launch({channel:"chromium"});
try {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  for(const scenario of ["novo","imperial"]){
    const key="kw:vale-playtest:"+scenario+":v1";
    await page.goto(base+"/imperio.html?jogar=1&perfil=1&playtest="+scenario);
    await page.waitForFunction(()=>window.__valeRenderAudit?.camera);
    await page.getByLabel("Visitar cidade").waitFor();
    const tip=page.getByRole("button",{name:"Dispensar primeiros passos"});
    if(await tip.count())await tip.tap();
    const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const before=await read();
    const plots=await page.evaluate(async save=>{
      const [{cities,contains},{project,placementError,withValleyGeography},editor]=await Promise.all(
        ["cities","valley","urbanEditor"].map(m=>import("/prototype/"+m+".ts")));
      const camera={x:250,y:505,zoom:.39};
      window.__valeRenderAudit.camera(camera);
      const screen=cell=>{
        const point=project(cell.x+.5,cell.y+.5);
        return {...cell,sx:422+(point.x-camera.x)*camera.zoom,sy:195+(point.y-camera.y)*camera.zoom};
      };
      return withValleyGeography(save.valleySeed,()=>{
      for(let y=8;y<22;y++)for(let x=8;x<23;x++){
        const a={x,y},b={x:x+2,y},c={x:x+2,y:y+1},d={x:x+1,y:y+1};
        const screens=[a,b,c,d].map(screen);
        if(!screens.every(p=>p.sx>345&&p.sx<720&&p.sy>105&&p.sy<212))continue;
        const street=editor.planUrbanEdit("street","paint","stone",editor.urbanCells("street",[a,b]),save.pieces,save.roads,[cities[0]]);
        if(street.error||street.cost.materials!==3)continue;
        if([c,d].some(cell=>placementError({...cell,kind:"fountain",facing:0},save.pieces)||!contains(cities[0].bounds,cell)))continue;
        return screens;
      }
      });
    },before);
    assert.ok(plots,"clear lots in "+scenario);
    const [a,b,c,d]=plots;
    await page.waitForTimeout(1000);
    const click=name=>page.getByRole("button",{name,exact:true}).tap();
    const tap=point=>page.touchscreen.tap(point.sx,point.sy);
    await click("Construir");
    await click("Fechar catálogo");
    const tools=page.getByRole("navigation",{name:"Ferramentas de construção"});
    await tools.getByRole("button",{name:"Rua",exact:true}).tap();
    const urban=page.getByRole("region",{name:"Ruas em lote"});
    const prior=await read();
    await tap(a);await tap(b);
    await urban.getByText("3 lotes · Sem custo",{exact:true}).waitFor();
    await click("Aplicar trecho");
    assert.equal((await read()).pieces.filter(p=>p.kind==="road").length,prior.pieces.filter(p=>p.kind==="road").length+3);
    await urban.getByLabel("Material").selectOption("stone");
    await tap(a);await tap(b);
    await urban.getByText("3 lotes · 3 materiais",{exact:true}).waitFor();
    await click("Aplicar trecho");
    const built=await read();
    assert.equal(built.pieces.filter(p=>p.kind==="stone"&&!p.surface).length,prior.pieces.filter(p=>p.kind==="stone"&&!p.surface).length+3);
    assert.ok(Math.abs(prior.campaign.stock.materials-built.campaign.stock.materials-3)<.2);
    await click("Apagar trecho");
    await tap(a);await tap(b);await click("Aplicar trecho");
    assert.equal((await read()).pieces.filter(p=>p.kind==="stone"&&!p.surface).length,prior.pieces.filter(p=>p.kind==="stone"&&!p.surface).length);
    await tools.getByRole("button",{name:"Desfazer",exact:true}).tap();
    assert.equal((await read()).pieces.filter(p=>p.kind==="stone"&&!p.surface).length,built.pieces.filter(p=>p.kind==="stone"&&!p.surface).length);
    assert.ok(await tools.getByRole("button",{name:"Desfazer",exact:true}).isDisabled());
    await tools.getByRole("button",{name:"Pavimento",exact:true}).tap();
    await tap(a);await tap(c);await click("Aplicar trecho");
    assert.equal((await read()).pieces.filter(p=>p.surface).length,6);
    await tools.getByRole("button",{name:"Decorar",exact:true}).tap();
    await page.getByRole("region",{name:"Catálogo"}).getByRole("button",{name:/^Fonte/}).tap();
    await tap(d);
    const client=await page.context().newCDPSession(page);
    const touchPoint=(point,id=1)=>({x:point.sx,y:point.sy,id});
    const transition=(type,touchPoints)=>client.send("Input.dispatchTouchEvent",{type,touchPoints});
    const draftBefore=await read();
    await page.evaluate(()=>{window.__valeRenderAudit.frames.length=0;});
    const second={sx:d.sx+60,sy:d.sy};
    await transition("touchStart",[touchPoint(d),touchPoint(second,2)]);
    await transition("touchMove",[touchPoint(d),touchPoint({...second,sx:second.sx+50},2)]);
    await transition("touchEnd",[]);
    await page.waitForFunction(()=>window.__valeRenderAudit.frames.some(frame=>frame.zooming));
    assert.deepEqual((await read()).pieces,draftBefore.pieces,"pinching must not build");
    await page.evaluate(()=>window.__valeRenderAudit.camera({x:250,y:505,zoom:.39}));
    await transition("touchStart",[touchPoint(d)]);
    await transition("touchMove",[touchPoint(c)]);
    await transition("touchEnd",[]);
    assert.deepEqual((await read()).pieces,draftBefore.pieces,"dragging must not build");
    const confirm=page.getByRole("button",{name:"Posicionar",exact:true});
    await client.detach();
    await confirm.tap();
    await page.waitForFunction(({key,c})=>JSON.parse(localStorage.getItem(key)).pieces.some(p=>p.kind==="fountain"&&p.x===c.x&&p.y===c.y),{key,c},{timeout:7000});
    assert.equal((await read()).pieces.filter(p=>p.surface).length,6);
    await page.reload();
    await page.getByLabel("Visitar cidade").waitFor();
    assert.equal((await read()).pieces.filter(p=>p.surface).length,6);
    console.log("PASS editor em",scenario);
  }
  const key="kw:vale-playtest:imperial:v1";
  const original=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const crossings=await page.evaluate(async original=>{
    const [{campaignPlaces,planGateRoute},{roadAnchors},{footprint,isBridgeKind,withValleyGeography}]=await Promise.all(
      ["foundation","territorialRoads","valley"].map(m=>import("/prototype/"+m+".ts")));
    return withValleyGeography(original.valleySeed,()=>{
    const places=campaignPlaces(original.campaign.foundations);
    const withoutBridge=original.pieces.filter(p=>!isBridgeKind(p.kind));
    const gates=roadAnchors(withoutBridge,places);
    const choices=[];
    for(const [i,a] of gates.entries())for(const [j,b] of gates.entries()){
      if(!a.gate||!b.gate||a.gate>=b.gate)continue;
      const plan=planGateRoute(a,b,places,withoutBridge,"test");
      if(plan?.bridge)choices.push({i,j,span:footprint(plan.bridge).x});
    }
    return {withoutBridge,choices};
    });
  },original);
  assert.ok(new Set(crossings.choices.map(p=>p.span)).size>=2,"pontes de vãos diferentes");
  await page.evaluate(({key,original,pieces})=>localStorage.setItem(key,JSON.stringify({...original,pieces,roads:[]})),
    {key,original,pieces:crossings.withoutBridge});
  await page.reload();
  await page.getByRole("button",{name:"Construir",exact:true}).tap();
  await page.getByRole("button",{name:"Fechar catálogo",exact:true}).tap();
  await page.getByRole("button",{name:"Ligação territorial",exact:true}).tap();
  await page.getByRole("button",{name:"Ligar portões",exact:true}).tap();
  const choice=crossings.choices[0];
  await page.getByLabel("Portão de partida").selectOption(String(choice.i));
  await page.getByLabel("Portão de destino").selectOption(String(choice.j));
  await page.getByText("Total da ligação · 22 materiais",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Salvar estrada",exact:true}).tap();
  const after=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(after.roads.length,1);
  assert.equal(after.pieces.filter(p=>p.adaptive).length,1);
  await page.getByRole("button",{name:"Fechar estradas",exact:true}).tap();
  await page.getByRole("button",{name:"Desfazer",exact:true}).tap();
  const restored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(restored.roads.length,0);
  assert.equal(restored.pieces.filter(p=>p.adaptive).length,0);
  assert.ok(Math.abs(restored.campaign.stock.materials-after.campaign.stock.materials-22)<.25);
  console.log("PASS portões, vãos variáveis, ligação e ponte como operação única");
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
