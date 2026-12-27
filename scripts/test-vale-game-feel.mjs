import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {chromium} from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:5187";
const output=process.argv[3];
const url=origin+"/imperio.html?laboratorio=1";
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:1400,height:840},reducedMotion:"reduce"});
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
await page.addInitScript(()=>{
  window.soundCheck={loops:0,tones:0,foley:0,pulses:[],targets:[]};
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args) {
    window.soundCheck[this.loop?"loops":"foley"]++;
    return start.apply(this,args);
  };
  const tone=OscillatorNode.prototype.start;
  OscillatorNode.prototype.start=function(...args) {
    window.soundCheck.tones++;
    return tone.apply(this,args);
  };
  const target=AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime=function(value,...args) {
    window.soundCheck.targets.push(value);
    return target.call(this,value,...args);
  };
  Object.defineProperty(navigator,"vibrate",{value:pattern=>{
    window.soundCheck.pulses.push(pattern);
    return true;
  }});
});

const readSound=()=>page.evaluate(()=>window.soundCheck);
const readSave=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("kw:vale-laboratorio:v1")));
const click=(name)=>page.getByRole("button",{name,exact:true}).click();
const moment=(cue)=>page.locator(".reign-moment[data-cue="+cue+"]");
const assertMoment=(cue)=>moment(cue).waitFor();
try {
  await page.goto(url);
  const plot=await page.evaluate(async()=>{
    const [{project,centerCamera},{cities,territoryError},{campaignOpening}]=await Promise.all(
      ["valley","cities","foundation"].map(name=>import("/prototype/"+name+".ts")));
    const {pieces}=campaignOpening();
    const {width,height}=document.querySelector("canvas").getBoundingClientRect();
    const camera=centerCamera(width,height);
    for(let x=13;x<=21;x++) for(let y=10;y<=21;y++) {
      const piece={x,y,kind:"house",facing:0};
      if(territoryError(piece,pieces,cities.slice(0,1))) continue;
      const mark=project(x+.5,y+.5);
      const sx=width/2+(mark.x-camera.x)*camera.zoom, sy=height/2+(mark.y-camera.y)*camera.zoom;
      if(sx>160&&sx<width-350&&sy>125&&sy<height-130) return {x,y,sx,sy};
    }
    throw Error("Sem lote de construção no viewport");
  });
  await click("Mapa");
  await click("Construir");
  await page.getByRole("button",{name:/Casa rural/}).click();
  await click("Girar prévia");
  const beforeBuild=await readSound();
  await page.mouse.click(plot.sx,plot.sy);
  await page.getByText("Casa rural no mapa.",{exact:true}).waitFor();
  const afterBuild=await readSound();
  assert.equal(afterBuild.loops,3);
  assert.ok(afterBuild.foley>beforeBuild.foley);
  assert.ok(afterBuild.pulses.includes(14));
  assert.ok((await readSave()).pieces.some(piece=>piece.kind==="house"&&piece.x===plot.x&&piece.y===plot.y&&piece.facing===1));

  await click("Corte");
  await click("Convidar para a corte");
  await assertMoment("recruit");
  await page.getByLabel("Cidade do mandato").selectOption("capital");
  await click("Nomear governador");
  await assertMoment("appointment");
  await click("Fechar corte");
  await page.getByLabel("Visitar cidade").selectOption("capital");
  await click("Bem-estar");
  await click("Conselho");
  await page.getByRole("heading",{name:"Conselho do Reinado",exact:true}).waitFor();
  await click("Propostas");
  await click("Aprovar feira comunitária");
  await assertMoment("dispatch");
  await click("Fechar conselho");
  const audible=await readSound();
  assert.ok(audible.tones>0 && audible.targets.length>=5);

  await click("Contemplar");
  assert.equal(await page.locator(".reign-moment").count(),0);
  assert.equal(await page.getByRole("button",{name:"Conselho",exact:true}).count(),0);
  await page.waitForFunction(()=>window.soundCheck.targets.includes(0));
  await click("Mostrar interface");

  await click("Identidade do império");
  await click("Sons do reinado ligados");
  await click("Salvar identidade");
  await click("Conselho");
  const muted=await readSound();
  await click("Fechar conselho");
  await click("Conselho");
  const stillMuted=await readSound();
  assert.equal(stillMuted.foley,muted.foley);
  assert.equal(stillMuted.tones,muted.tones);
  assert.equal((await readSave()).identity.sound,false);

  await page.evaluate(async()=>{
    const {campaignOpening}=await import("/prototype/foundation.ts");
    const {newCampaign}=await import("/prototype/campaign.ts");
    const {inviteHero}=await import("/prototype/reignHistory.ts");
    const seed=campaignOpening();
    const fresh=inviteHero(newCampaign(Date.now()),"mira");
    fresh.adventure.order={mission:"bridge",origin:"capital",hero:"mira",crew:"scouts",objective:"survey",
      departed:0,arrives:4,choice:"cross",returned:7};
    localStorage.setItem("kw:vale-laboratorio:v1",JSON.stringify({...seed,council:{},architecture:{preferences:{}},campaign:fresh}));
  });
  await page.reload();
  assert.equal(await page.locator(".reign-moment").count(),0);
  await click("Conselho");
  await click("Simular retorno em 8 h");
  await assertMoment("expedition");
  assert.ok((await readSave()).campaign.adventure.discoveries.bridge);
  if(output) {
    await mkdir(output,{recursive:true});
    await page.screenshot({path:join(output,"retorno-da-expedicao.png")});
  }
  await click("Fechar conselho");
  await click("Fundar cidade");
  const site=await page.evaluate(async()=>{
    const {centerCamera,project}=await import("/prototype/valley.ts");
    const {width,height}=document.querySelector("canvas").getBoundingClientRect();
    const camera=centerCamera(width,height);
    const point=project(17.5,42.5);
    return {x:width/2+(point.x-camera.x)*camera.zoom,y:height/2+(point.y-camera.y)*camera.zoom};
  });
  await page.mouse.click(site.x,site.y);
  await page.getByLabel("Nome da cidade").fill("Aurora");
  await click("Confirmar fundação");
  await assertMoment("foundation");

  await page.evaluate(()=>{
    const key="kw:vale-laboratorio:v1";
    const save=JSON.parse(localStorage.getItem(key));
    save.campaign.settledAt=Date.now();
    save.campaign.stock={food:210,materials:170,gold:120};
    for(const residents of Object.values(save.campaign.residents)) {
      residents.population=8;
      residents.satisfaction=84;
    }
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.reload();
  await click("Conselho");
  await click("Ascensão");
  const beforeAscension=await readSound();
  await click("Celebrar ascensão");
  await assertMoment("ascension");
  const afterAscension=await readSound();
  assert.ok(afterAscension.tones-beforeAscension.tones>=6);
  assert.equal((await readSave()).campaign.rank,"prosperous");
  if(output) await page.screenshot({path:join(output,"ascensao.png")});
  await click("Fechar Ascensão");
  await click("Construir");
  await page.getByRole("button",{name:"Governo e infraestrutura",exact:true}).click();
  await page.getByRole("button",{name:/^Castelo Real/}).click();
  const castlePanel=page.getByRole("region",{name:"Peça selecionada"});
  const beforeLuxury=await readSound();
  await castlePanel.getByRole("button",{name:/^Próspero/}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kw:vale-laboratorio:v1"))
    .pieces.find(piece=>piece.kind==="citadel").luxury==="prosperous");
  assert.ok((await readSound()).tones>beforeLuxury.tones);

  await page.evaluate(async()=>{
    const key="kw:vale-laboratorio:v1";
    const save=JSON.parse(localStorage.getItem(key));
    const {cities,territoryError}=await import("/prototype/cities.ts");
    const city=cities[0];
    for(const kind of ["monument","library"]) {
      let placed=false;
      for(let x=city.bounds.min.x;x<=city.bounds.max.x&&!placed;x++) {
        for(let y=city.bounds.min.y;y<=city.bounds.max.y&&!placed;y++) {
          const piece={kind,x,y,facing:0};
          if(!territoryError(piece,save.pieces,[city])) {
            save.pieces.push(piece);
            placed=true;
          }
        }
      }
      if(!placed) throw Error("Sem lote para "+kind);
    }
    save.campaign.settledAt=Date.now();
    save.campaign.rank="imperial";
    save.campaign.stock={food:210,materials:170,gold:120};
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.reload();
  assert.equal(await page.locator(".reign-moment").count(),0);
  await click("Conselho");
  await click("Ascensão");
  await click("Dedicar obra em Capital");
  await assertMoment("legacy");
  assert.ok((await readSave()).campaign.legacyCities.includes("capital"));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({loops:afterBuild.loops,buildFoley:afterBuild.foley-beforeBuild.foley,
    ascensionTones:afterAscension.tones-beforeAscension.tones,court:"recruit and appointment",expedition:"return",
    foundation:"Aurora",dispatch:"fair",luxury:"Castle · Prosperous",legacy:"Capital",quiet:"hidden",mute:"saved and respected"}));
} finally{await browser.close();}

