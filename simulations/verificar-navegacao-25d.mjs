import assert from "node:assert/strict";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const browser=await chromium.launch({channel:"chromium"});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,
    deviceScaleFactor:1,reducedMotion:"reduce"});
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(root+"/campanha-25d.html");
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  const button=name=>page.getByRole("button",{name,exact:true});
  const dock=page.locator(".reign-mobile-dock");
  await dock.waitFor();
  for(const control of await dock.locator("button").all()){
    const box=await control.boundingBox();
    assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=844&&box.y+box.height<=390);
  }
  await button("Salas do reino").tap();
  const shortcuts=page.getByLabel("Atalhos do reino");
  for(const menu of ["Conselho","Corte","Livro","Diplomacia"]){
    const control=shortcuts.getByRole("button",{name:menu,exact:true});
    await control.waitFor();
  }
  await page.screenshot({path:"reports/kw-25d-hud-horizontal.png"});
  await button("Fechar atalhos").tap({position:{x:620,y:195}});
  for(const [menu,region,close,file] of [
    ["Conselho","Conselho do império","Fechar conselho","conselho"],
    ["Corte","Corte do império","Fechar corte","corte"],
    ["Livro","Livro do Reinado","Fechar livro","livro"],
    ["Diplomacia","Diplomacia","Fechar Diplomacia","diplomacia"],
  ]){
    await button("Salas do reino").tap();
    await shortcuts.getByRole("button",{name:menu,exact:true}).tap();
    await page.getByRole("region",{name:region,exact:true}).waitFor();
    const bounds=await button(close).boundingBox();
    assert.ok(bounds&&bounds.width>=44&&bounds.height>=44&&bounds.x+bounds.width<=844&&bounds.y+bounds.height<=390);
    await page.screenshot({path:`reports/kw-25d-sala-${file}.png`});
    if(menu==="Conselho"){
      await button(close).focus();
      await page.keyboard.press("Escape");
    }else{
      await button(close).tap();
    }
    await page.getByRole("region",{name:region,exact:true}).waitFor({state:"hidden"});
  }
  await button("Abrir tesouro do império").tap();
  await page.getByRole("region",{name:"Tesouro do Reinado"}).waitFor();
  await page.screenshot({path:"reports/kw-25d-sala-tesouro.png"});
  await button("Fechar tesouro").tap();
  await button("Construir").tap();
  await page.getByRole("region",{name:"Catálogo"}).waitFor();
  await button("Fechar catálogo").focus();
  await page.keyboard.press("Escape");
  await page.getByRole("region",{name:"Catálogo"}).waitFor({state:"hidden"});
  await page.getByRole("navigation",{name:"Ferramentas de construção"}).waitFor();
  await button("Contemplar").tap();
  assert.equal(await dock.count(),0);
  await button("Mostrar interface").waitFor();
  await page.keyboard.press("Escape");
  await button("Contemplar").waitFor();
  await page.getByRole("navigation",{name:"Ferramentas de construção"}).waitFor();
  for(const [width,height] of [[667,375],[844,390],[915,412]]){
    const charterPage=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
      deviceScaleFactor:1,reducedMotion:"reduce"});
    charterPage.on("pageerror",error=>errors.push(error.message));
    await charterPage.goto(root+"/campanha-25d.html");
    await charterPage.locator(".valley-opening").waitFor({state:"hidden"});
    const charterButton=name=>charterPage.getByRole("button",{name,exact:true});
    const cities=charterPage.locator(".reign-mobile-city");
    if(await cities.isVisible()){
      await cities.tap();
      await charterPage.getByLabel("Cidades",{exact:true}).getByRole("button").first().tap();
    }else await charterButton("Governar").tap();
    const governance=charterPage.getByRole("region",{name:"Cidade selecionada",exact:true});
    const cityName=await governance.getByRole("heading",{level:2}).innerText();
    await governance.getByRole("button",{name:"Crônica de "+cityName,exact:true}).tap();
    await governance.getByRole("button",{name:"Voltar à governança",exact:true}).tap();
    for(const closeWithEscape of [false,true]){
      await governance.getByRole("button",{name:"Preferências de arquitetura",exact:true}).tap();
      const architecture=charterPage.getByRole("region",{name:"Arquitetura do império",exact:true});
      const close=architecture.getByRole("button",{name:"Fechar arquitetura",exact:true});
      await close.waitFor();
      if(closeWithEscape){
        await close.focus();
        await charterPage.keyboard.press("Escape");
      }else await close.tap();
      await architecture.waitFor({state:"hidden"});
      await governance.getByRole("heading",{name:cityName,exact:true}).waitFor();
    }
    await governance.getByRole("button",{name:"Fechar governança",exact:true}).tap();
    if(await charterButton("Salas do reino").isVisible()){
      await charterButton("Salas do reino").tap();
      await charterPage.getByLabel("Atalhos do reino").getByRole("button",{name:"Conselho",exact:true}).tap();
    }else await charterButton("Conselho").tap();
    await charterPage.getByRole("navigation",{name:"Seções do conselho"}).getByRole("button",{name:"Ascensão",exact:true}).tap();
    const ascension=charterPage.getByRole("dialog",{name:"Ascensão",exact:true});
    await ascension.waitFor();
    await ascension.getByRole("button",{name:"Fechar Ascensão",exact:true}).tap();
    await ascension.waitFor({state:"hidden"});
    if(await cities.isVisible())await cities.tap();
    await charterButton("Fundar cidade").tap();
    const charter=charterPage.getByRole("region",{name:"Fundar cidade",exact:true});
    await charter.getByText("440 lotes por cidade").waitFor();
    const confirm=charter.getByRole("button",{name:"Confirmar fundação",exact:true});
    assert.ok(await confirm.isDisabled());
    const box=await confirm.boundingBox();
    const panel=await charter.boundingBox();
    assert.ok(box&&panel&&box.y+box.height<=Math.min(panel.y+panel.height,height));
    await charterPage.screenshot({path:`reports/kw-25d-carta-fundacao-${width}.png`});
    await charter.getByRole("button",{name:"Cancelar",exact:true}).tap();
    await charter.waitFor({state:"hidden"});
    await charterButton("Identidade do império").tap();
    const identity=charterPage.getByRole("region",{name:"Identidade do império",exact:true});
    await identity.getByLabel("Prévia do estandarte").waitFor();
    await charterButton("Fechar identidade").tap();
    await charterButton("Abrir tesouro do império").tap();
    await charterButton("Ajustar reserva").tap();
    const treasury=charterPage.getByRole("region",{name:"Tesouro do Reinado"});
    const slider=treasury.getByRole("slider");
    const before=Number(await slider.inputValue());
    assert.equal(await treasury.locator('input[type="number"]').count(),0);
    await treasury.getByRole("button",{name:"Aumentar em 1",exact:true}).tap();
    assert.equal(Number(await slider.inputValue()),before+1);
    await charterButton("Guardar reserva").tap();
    await charterButton("Fechar tesouro").tap();
    await charterPage.evaluate(async()=>{
      const key="kw:vale-campanha-25d:v1:novo",state=JSON.parse(localStorage.getItem(key));
      const {territoryError}=await import("/prototype/cities.ts");
      const {campaignPlaces}=await import("/prototype/foundation.ts");
      const {withValleyGeography}=await import("/prototype/valley.ts");
      withValleyGeography(state.valleySeed,()=>{
        const cities=campaignPlaces([]);
        const city=cities[0];
        for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++)for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
          const barracks={x,y,kind:"barracks",facing:0};
          if(territoryError(barracks,state.pieces,cities))continue;
          state.pieces.push(barracks);
          state.campaign={...state.campaign,rank:"royal"};
          localStorage.setItem(key,JSON.stringify(state));
          return;
        }
        throw Error("Sem espaço para o quartel da verificação");
      });
    });
    await charterPage.goto(root+"/campanha-25d.html?perfil=1");
    await charterPage.locator(".valley-opening").waitFor({state:"hidden"});
    await charterPage.evaluate(async()=>{
      const {focus}=await import("/prototype/valley.ts");
      const {journeys}=await import("/prototype/expeditions.ts");
      window.__valeRenderAudit.camera(focus(journeys.bridge.destination,.7));
    });
    await charterButton("Ruínas da velha ponte").tap();
    const expedition=charterPage.getByRole("region",{name:"Expedições do Quartel"});
    await expedition.waitFor();
    const destination=expedition.getByRole("group",{name:"Objetivo"});
    const options=destination.getByRole("button");
    assert.ok(await options.count()>1);
    await options.last().tap();
    assert.equal(await options.last().getAttribute("aria-pressed"),"true");
    await expedition.getByRole("button",{name:"Ir à Corte",exact:true}).tap();
    await expedition.waitFor({state:"hidden"});
    const court=charterPage.getByRole("region",{name:"Corte do império"});
    await court.getByRole("button",{name:"Talia Vael",exact:true}).tap();
    await court.getByRole("button",{name:"Convidar para a corte",exact:true}).tap();
    await court.getByRole("button",{name:"Voltar à expedição",exact:true}).tap();
    await expedition.waitFor();
    assert.equal(await options.last().getAttribute("aria-pressed"),"true");
    await expedition.getByRole("group",{name:"Herói da Corte"}).getByRole("button",{name:"Talia Vael"}).waitFor();

    await expedition.getByRole("button",{name:/^Preparar guardas/}).tap();
    assert.equal(await expedition.getByRole("button",{name:"Selecionar guardas"}).getAttribute("aria-pressed"),"true");
    const dispatch=expedition.getByRole("button",{name:/^Partir/});
    assert.ok(await dispatch.isEnabled());
    await expedition.locator(".reign-expedition-scroll").evaluate(node=>{node.scrollTop=0;});
    await charterPage.screenshot({path:`reports/kw-25d-quartel-${width}.png`});
    await dispatch.tap();
    await expedition.getByRole("heading",{name:"A caminho das ruínas"}).waitFor();
    await charterButton("Ver ruínas no mapa").tap();
    await expedition.waitFor({state:"hidden"});
    if(await charterButton("Salas do reino").isVisible()){
      await charterButton("Salas do reino").tap();
      await charterPage.getByLabel("Atalhos do reino").getByRole("button",{name:"Conselho",exact:true}).tap();
    }else await charterButton("Conselho").tap();
    const council=charterPage.getByRole("region",{name:"Conselho do império",exact:true});
    await council.getByRole("button",{name:"Crônica",exact:true}).tap();
    await council.getByRole("button",{name:/Acompanhar a expedição/}).tap();
    await expedition.getByRole("button",{name:"Voltar ao Conselho",exact:true}).focus();
    await charterPage.keyboard.press("Escape");
    await council.getByRole("button",{name:/Acompanhar a expedição/}).waitFor();
    await charterPage.close();
  }
  const soundPage=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  soundPage.on("pageerror",error=>errors.push(error.message));
  await soundPage.addInitScript(()=>{
    window.feedback={sources:0,pulses:0};
    for(const proto of [AudioBufferSourceNode.prototype,OscillatorNode.prototype]){
      const start=proto.start;
      proto.start=function(...args){window.feedback.sources++;return start.apply(this,args);};
    }
    Object.defineProperty(navigator,"vibrate",{value:()=>{window.feedback.pulses++;return true;}});
  });
  await soundPage.goto(root+"/campanha-25d.html");
  await soundPage.locator(".valley-opening").waitFor({state:"hidden"});
  const soundButton=name=>soundPage.getByRole("button",{name,exact:true});
  await soundButton("Construir").tap();
  await soundButton("Fechar catálogo").tap();
  await soundPage.waitForFunction(()=>window.feedback.sources>0&&window.feedback.pulses>0);
  await soundButton("Identidade do império").tap();
  await soundButton("Sons do reinado ligados").tap();
  await soundButton("Salvar identidade").tap();
  const muted=await soundPage.evaluate(()=>window.feedback.sources);
  await soundButton("Contemplar").tap();
  await soundButton("Mostrar interface").tap();
  assert.equal(await soundPage.evaluate(()=>window.feedback.sources),muted);
  await soundPage.close();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({viewport:[844,390],touchEmulated:true,catalog:true,contemplation:true,keyboardReturn:true,
    openedRooms:5,secondaryWidths:[667,844,915],cityChronicle:true,architectureReturn:true,ascension:true,
    foundation:true,identity:true,reserveWithoutKeyboard:true,expedition:true,expeditionReturn:true,audioWeb:true,vibrationApiEmulated:true}));
}finally {
  await browser.close();
}
