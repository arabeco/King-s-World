import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve, sep } from "node:path";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const folder=process.argv[3]?pathToFileURL(resolve(process.argv[3])+sep):
  new URL("../reports/kw-25d-castelo-registrado/",import.meta.url);
const activeKind=process.argv[4];
const useActive=Boolean(activeKind);
if(useActive)await mkdir(folder,{recursive:true});
const activeRegistrations={
  "aqueduct-royal":{kind:"aqueduct",tier:"royal",occupiedLots:[3,1],files:2,mirrors:[true,false,true,false]},
  "aqueduct-imperial":{kind:"aqueduct",tier:"imperial",occupiedLots:[3,1],files:2,mirrors:[true,false,true,false]},
  "garden-prosperous":{kind:"garden",tier:"prosperous",occupiedLots:[1,1],files:1,mirrors:[false,true,false,true]},
  "crop-prosperous":{kind:"crop",tier:"prosperous",occupiedLots:[2,2],files:1,mirrors:[false,true,false,true]},
  "mill-prosperous":{kind:"mill",tier:"prosperous",occupiedLots:[1,1],files:2},
  "market-prosperous":{kind:"market",tier:"prosperous",occupiedLots:[2,2],files:2},
  "stall-rustic":{kind:"stall",tier:"rustic",occupiedLots:[1,1],files:2},
  "stall-prosperous":{kind:"stall",tier:"prosperous",occupiedLots:[1,1],files:2},
  "granary-rustic":{kind:"granary",tier:"rustic",occupiedLots:[2,1],files:2},
  "granary-prosperous":{kind:"granary",tier:"prosperous",occupiedLots:[2,1],files:2},
  "infirmary-rustic":{kind:"infirmary",tier:"rustic",occupiedLots:[2,1],files:2},
  "forge-prosperous":{kind:"forge",tier:"prosperous",occupiedLots:[2,1],files:2},
  "temple-prosperous":{kind:"temple",tier:"prosperous",occupiedLots:[2,1],files:2},
  "well-prosperous":{kind:"well",tier:"prosperous",occupiedLots:[1,1],files:2},
  "house-royal":{kind:"house",tier:"royal",occupiedLots:[1,1],files:2},
  "warehouse-prosperous":{kind:"warehouse",tier:"prosperous",occupiedLots:[2,1],files:2},
  "noblehouse-prosperous":{kind:"noblehouse",tier:"prosperous",occupiedLots:[1,1],files:2},
  "tavern-imperial":{kind:"tavern",tier:"imperial",occupiedLots:[1,1],files:2},
  "noblehouse-noble":{kind:"noblehouse",tier:"noble",occupiedLots:[1,1],files:2},
  "mill-royal":{kind:"mill",tier:"royal",occupiedLots:[1,1],files:2},
  "sawmill-imperial":{kind:"sawmill",tier:"imperial",occupiedLots:[2,1],files:2},
  "embassy-royal":{kind:"embassy",tier:"royal",occupiedLots:[2,2],files:2},
  "temple-noble":{kind:"temple",tier:"noble",occupiedLots:[2,1],files:2},
  "university-imperial":{kind:"university",tier:"imperial",occupiedLots:[2,2],files:2},
  "house-imperial":{kind:"house",tier:"imperial",occupiedLots:[1,1],files:2},
  "townhouse-royal":{kind:"townhouse",tier:"royal",occupiedLots:[1,1],files:2},
  "guildhall-noble":{kind:"guildhall",tier:"noble",occupiedLots:[2,1],files:2},
  "market-royal":{kind:"market",tier:"royal",occupiedLots:[2,2],files:2},
  "bank-noble":{kind:"bank",tier:"noble",occupiedLots:[2,2],files:2},
  "warehouse-royal":{kind:"warehouse",tier:"royal",occupiedLots:[2,1],files:2},
  "hospital-imperial":{kind:"hospital",tier:"imperial",occupiedLots:[2,2],files:2},
  market:{kind:"market",tier:"rustic",occupiedLots:[2,2],files:2},
  "forge-imperial":{kind:"forge",tier:"imperial",occupiedLots:[2,1],files:2},
  "forge-royal":{kind:"forge",tier:"royal",occupiedLots:[2,1],files:2},
  "forge-noble":{kind:"forge",tier:"noble",occupiedLots:[2,1],files:2},
  forge:{kind:"forge",tier:"rustic",occupiedLots:[2,1],files:2},
  fountain:{kind:"fountain",tier:"royal",occupiedLots:[1,1],files:1},
  "marble-fountain-noble":{kind:"marble-fountain",tier:"noble",occupiedLots:[2,2],files:1},
  "marble-fountain":{kind:"marble-fountain",tier:"imperial",occupiedLots:[2,2],files:1},
};
const activeBatch=activeKind?.match(/^([a-z-]+):(rustic|prosperous|noble|royal|imperial):(\d+)x(\d+)(?::(1|2|4))?$/);
const registration=activeBatch
  ? {kind:activeBatch[1],tier:activeBatch[2],occupiedLots:activeBatch.slice(3,5).map(Number),files:Number(activeBatch[5]??2)}
  : useActive?activeRegistrations[activeKind]:JSON.parse(await readFile(new URL("registro.json",folder),"utf8"));
assert.ok(registration,"Informe um registro conhecido ou tipo:patamar:larguraxprofundidade e, opcionalmente, :1, :2 ou :4.");
const tier=registration.tier??"imperial";
const kind=registration.kind??"citadel";
const url=root+"/campanha-25d.html?perfil=1&"+(kind==="port"?"vale=ampliado":"playtest=imperial");
const key="kw:vale-campanha-25d:v1:"+(kind==="port"?"vale-ampliado":"imperial");
const [baseWidth,baseDepth]=registration.occupiedLots;
const roadside=useActive&&tier==="rustic"&&["forge","market"].includes(kind);
const viewport={width:1080,height:720};
const browser=await chromium.launch({channel:"chromium"});
const errors=[];
const setup=async()=>{
  const page=await browser.newPage({viewport,reducedMotion:"reduce"});
  page.on("pageerror",error=>errors.push(error.message));
  return page;
};
const read=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const placement=(page,piece)=>page.evaluate(async piece=>{
  const {footprint,cellsOf}=await import("/prototype/valley.ts");
  return {footprint:footprint(piece),lots:cellsOf(piece)};
},piece);
const waitForDrawing=page=>page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>300);
async function open(page){
  await page.goto(url);
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  await page.waitForLoadState("networkidle");
  await waitForDrawing(page);
}
async function chooseTier(page) {
  if(tier==="imperial"&&kind==="citadel"&&!useActive)return;
  await page.evaluate(async ({key,tier,kind,nearStreet})=>{
    const {withValleyGeography,footprint,isRoad}=await import("/prototype/valley.ts");
    const {recenterFootprint}=await import("/prototype/placementGeometry.ts");
    const {territoryError}=await import("/prototype/cities.ts");
    const {campaignOpening,campaignPlaces,planFoundation}=await import("/prototype/foundation.ts");
    const saved=JSON.parse(localStorage.getItem(key));
    const index=saved.pieces.findIndex(piece=>piece.kind===kind);
    const original=saved.pieces[index]??{kind,x:0,y:0};
    const piece={...original,luxury:tier,facing:0,turn:0};
    if(kind==="port"){
      for(const name of ["vale-dos-freixos","porto-de-figueira","vale-dos-lagos"]){
        const seed={version:3,seed:name};
        const coast=withValleyGeography(seed,()=>{
          const starting=campaignOpening(seed);
          const places=campaignPlaces([]);
          for(let y=8;y<121;y+=4)for(let x=8;x<121;x+=4){
            const site={x,y,name:"Vila do Cais",territory:"full"};
            const planned=planFoundation(site,places,starting.pieces,starting.roads);
            if(planned.error)continue;
            const lands=[...places,planned.city];
            const {bounds}=planned.city;
            for(let ry=bounds.min.y;ry<bounds.max.y;ry++)for(let rx=bounds.min.x;rx<bounds.max.x;rx++){
              const candidate={...piece,x:rx,y:ry};
              if(!territoryError(candidate,planned.pieces,lands))return {planned,site,candidate,starting};
            }
          }
        });
        if(!coast)continue;
        saved.valleySeed=seed;
        saved.campaign.foundations=[coast.site];
        saved.roads=[...coast.starting.roads,coast.planned.road];
        saved.pieces=[...coast.planned.pieces,coast.candidate];
        localStorage.setItem(key,JSON.stringify(saved));
        return;
      }
      throw new Error("A geografia de teste precisa ter uma cidade costeira com espaço para o cais.");
    }
    if(kind!=="citadel"){
      const others=saved.pieces.filter((_,i)=>i!==index);
      withValleyGeography(saved.valleySeed,()=>{
        const places=campaignPlaces(saved.campaign.foundations);
        const capital=places[0];
        const tower=others.find(piece=>piece.kind==="citadel");
        const positions=[];
        for(let y=capital.bounds.min.y;y<capital.bounds.max.y;y++)for(let x=capital.bounds.min.x;x<capital.bounds.max.x;x++)
          positions.push({x,y});
        const streets=others.filter(piece=>isRoad(piece.kind)&&!piece.surface&&
          piece.x>=capital.bounds.min.x&&piece.y>=capital.bounds.min.y&&piece.x<capital.bounds.max.x&&piece.y<capital.bounds.max.y);
        const streetDistance=(position,size)=>Math.min(...streets.map(street=>{
          const dx=Math.max(position.x-street.x-.5,0,street.x+.5-position.x-size.x);
          const dy=Math.max(position.y-street.y-.5,0,street.y+.5-position.y-size.y);
          return Math.hypot(dx,dy);
        }));
        if(tower&&!nearStreet)positions.sort((a,b)=>Math.hypot(b.x-tower.x,b.y-tower.y)-Math.hypot(a.x-tower.x,a.y-tower.y));
        for(const {x,y} of positions){
          const home={...piece,x,y};
          const turned={...home,facing:1};
          const rotated={...turned,...recenterFootprint(home,footprint(home),footprint(turned))};
          if(territoryError(home,others,places)||territoryError(rotated,others,places))continue;
          if(nearStreet&&!(streetDistance(home,footprint(home))<1.35&&streetDistance(rotated,footprint(rotated))<1.35))continue;
          Object.assign(piece,home);
          return;
        }
        throw new Error("Nenhum local livre para girar "+kind);
      });
    }
    if(index<0)saved.pieces.push(piece);
    else saved.pieces[index]=piece;
    localStorage.setItem(key,JSON.stringify(saved));
  },{key,tier,kind,nearStreet:roadside||kind==="plaza"});
  await open(page);
}
const shot=(page,file)=>page.locator("canvas[data-map25d]").screenshot({path:fileURLToPath(new URL(file,folder))});
async function frame(page,piece,zoom){
  const target=await page.evaluate(async ({piece,zoom})=>{
    const valley=await import("/prototype/valley.ts");
    const size=valley.footprint(piece);
    const base=valley.project(piece.x+size.x*.5,piece.y+size.y*.5);
    const offset=piece.kind==="citadel"?124:50;
    const camera={x:base.x,y:base.y-offset,zoom};
    const last=window.fixtureArtCamera;
    const changed=!last||last.x!==camera.x||last.y!==camera.y||last.zoom!==camera.zoom;
    const frames=window.__valeRenderAudit.frames.length;
    if(changed)window.__valeRenderAudit.camera(camera);
    window.fixtureArtCamera=camera;
    return {x:innerWidth*.5,y:innerHeight*.5+offset*zoom,frames,changed};
  },{piece,zoom});
  if(target.changed)await page.waitForFunction(frames=>window.__valeRenderAudit.frames.length>frames,target.frames);
  return target;
}

try {
  const legacy=await setup();
  if(activeBatch||registration.mirrors)await legacy.route(/\/prototype\/campaignPainted\.ts(?:\?.*)?$/,async route=>{
    const response=await route.fetch();
    const source=await response.text();
    const assignment="export const campaignSpriteSet";
    assert.ok(source.includes(assignment));
    const baseline=`const legacyIndex=medievalSprites.findIndex(sprite=>sprite.kind===${JSON.stringify(kind)}&&sprite.luxury===${JSON.stringify(tier)});
if(legacyIndex>=0)medievalSprites.splice(legacyIndex,1);
`;
    await route.fulfill({response,body:source.replace(assignment,baseline+assignment)});
  });
  if(roadside)await legacy.route(/\/comparacao-vila\/tecidoUrbano\.ts(?:\?.*)?$/,async route=>{
    const response=await route.fetch();
    const body=await response.text();
    const source=body.replace(/const rusticWorkshopOrMarket = [^;]+;/,"const rusticWorkshopOrMarket = false;");
    assert.notEqual(source,body);
    await route.fulfill({response,body:source});
  });
  await open(legacy);
  await chooseTier(legacy);
  const legacySave=await read(legacy);
  const original=legacySave.pieces.find(piece=>piece.kind===kind);
  assert.ok(original);
  const groundPlan=await placement(legacy,original);
  assert.equal(groundPlan.lots.length,baseWidth*baseDepth);
  for(const [label,zoom] of [["bairro",.83],["perto",1.32]]){
    await frame(legacy,original,zoom);
    await waitForDrawing(legacy);
    await shot(legacy,"original-"+label+".png");
  }
  await legacy.close();

  const candidate=await setup();
  const assets=registration.views?.map(({turn})=>"/__castle_fixture__/"+tier+"-"+turn+".webp");
  const loaded=new Set();
  if(!useActive){
    await candidate.route("**/__castle_fixture__/*",async route=>{
      const url=new URL(route.request().url());
      await route.fulfill({
        status:200,contentType:"image/webp",
        path:fileURLToPath(new URL(url.pathname.split("/").at(-1),folder)),
      });
      loaded.add(url.pathname);
    });
    await candidate.route(/\/prototype\/campaignPainted\.ts(?:\?.*)?$/,async route=>{
      const response=await route.fetch();
      const source=await response.text();
      const hook="export const campaignSpriteSet";
      assert.ok(source.includes(hook));
      const pack={
        kind,luxury:tier,theme:"medieval-base",perspective:"vale-fixo",lighting:"noroeste",
        footprint:{x:baseWidth,y:baseDepth},widthInLots:registration.widthInLots??310/(.75*36*Math.SQRT2),
        views:assets.map(asset=>({asset,anchor:{x:registration.pivot[0]/768,y:registration.pivot[1]/768}})),
      };
      const install=`const fixturePack=${JSON.stringify(pack)};
const fixtureIndex=medievalSprites.findIndex(item=>item.kind===fixturePack.kind&&item.luxury===fixturePack.luxury&&item.theme===fixturePack.theme);
if(fixtureIndex>=0)medievalSprites.splice(fixtureIndex,1,fixturePack);
else medievalSprites.push(fixturePack);
`;
      await route.fulfill({response,body:source.replace(hook,install+hook)});
    });
  }
  await open(candidate);
  if(kind==="port"){
    await candidate.evaluate(({key,legacySave})=>localStorage.setItem(key,JSON.stringify(legacySave)),{key,legacySave});
    await open(candidate);
  }else await chooseTier(candidate);
  const initial=(await read(candidate)).pieces.find(piece=>piece.kind===kind);
  assert.deepEqual(initial,original);
  if(useActive){
    const savedView=await candidate.evaluate(async piece=>{
      const {campaignSpriteSet,campaignSpriteView}=await import("/prototype/campaignPainted.ts");
      const {loadArt,pieceArtKey}=await import("/prototype/landscape.ts");
      const legacy={...piece,turn:undefined,facing:1};
      const art=await loadArt();
      const set=campaignSpriteSet(legacy);
      if(set.legacyOddTurn===undefined)return null;
      return {resolved:campaignSpriteView(legacy,set).asset,old:art[pieceArtKey(legacy,art)].url};
    },initial);
    if(savedView)assert.equal(savedView.resolved,savedView.old);
  }
  const label=await candidate.evaluate(async kind=>(await import("/prototype/valley.ts")).name[kind],kind);
  await candidate.getByRole("button",{name:"Construir",exact:true}).click();
  await candidate.getByRole("button",{name:"Fechar catálogo",exact:true}).click();
  await candidate.getByRole("button",{name:"Selecionar pelo solo",exact:true}).click();
  const angles=[];
  let linkedTurns=0;
  let current=initial;
  const center=(piece,width,depth)=>[piece.x+width/2,piece.y+depth/2];
  for(const turn of [0,1,2,3]){
    if(turn){
      const ground=await frame(candidate,current,.83);
      await waitForDrawing(candidate);
      await candidate.mouse.click(ground.x,ground.y);
      const panel=candidate.getByRole("region",{name:"Peça selecionada"});
      await panel.getByRole("heading",{name:label,exact:true}).waitFor();
      if(useActive){
        const view=await candidate.evaluate(async piece=>{
          const {campaignSpriteSet,campaignSpriteView}=await import("/prototype/campaignPainted.ts");
          return campaignSpriteView(piece,campaignSpriteSet(piece));
        },current);
        const thumbnail=panel.locator(".reign-building-model img");
        assert.ok((await thumbnail.getAttribute("src")).endsWith(view.asset));
        assert.equal((await thumbnail.getAttribute("style")??"").includes("scaleX(-1)"),Boolean(view.mirror));
      }
      await panel.getByRole("button",{name:"Girar",exact:true}).click();
      await candidate.waitForFunction(({key,turn,kind})=>JSON.parse(localStorage.getItem(key)).pieces.some(piece=>piece.kind===kind&&piece.turn===turn),{key,turn,kind});
      await panel.getByRole("button",{name:"Fechar edifício"}).click();
    }
    current=(await read(candidate)).pieces.find(piece=>piece.kind===kind&&piece.luxury===tier&&piece.turn===turn);
    if(useActive)assert.equal(current.facing,turn%2);
    const actual=await placement(candidate,current);
    assert.deepEqual([current.kind,current.luxury,current.stage],[original.kind,original.luxury,original.stage]);
    assert.equal(actual.footprint.x*actual.footprint.y,baseWidth*baseDepth);
    assert.deepEqual(center(current,actual.footprint.x,actual.footprint.y),center(original,baseWidth,baseDepth));
    if(baseWidth===baseDepth)assert.deepEqual(actual,groundPlan);
    if(roadside){
      const state=await read(candidate);
      const joinsStreet=await candidate.evaluate(async ({piece,size,pieces})=>{
        const {isRoad}=await import("/prototype/valley.ts");
        const {urbanCourts}=await import("/comparacao-vila/tecidoUrbano.ts");
        const item={...piece,w:size.x,d:size.y,model:"Villa",rank:0};
        const streets=pieces.filter(p=>isRoad(p.kind)&&!p.surface).map(p=>({...p,w:1,d:1}));
        const court=urbanCourts([item],streets)[0];
        return court?.rusticWorkshopOrMarket&&Boolean(court.access);
      },{piece:current,size:actual.footprint,pieces:state.pieces});
      assert.ok(joinsStreet,"O acesso da peça deve alcançar a rua no giro "+turn);
      linkedTurns++;
    }
    for(const [label,zoom] of [["bairro",.83],["perto",1.32]]){
      await frame(candidate,current,zoom);
      await candidate.waitForLoadState("networkidle");
      await waitForDrawing(candidate);
      await shot(candidate,"vista-"+turn+"-"+label+".png");
    }
    angles.push(current.turn??current.facing);
  }
  await candidate.reload();
  await candidate.locator(".valley-opening").waitFor({state:"hidden"});
  const reloaded=(await read(candidate)).pieces.find(piece=>piece.kind===kind&&piece.turn===3);
  assert.deepEqual(reloaded,current);
  assert.deepEqual(await placement(candidate,reloaded),await placement(candidate,current));
  assert.deepEqual(angles,[0,1,2,3]);
  if(useActive){
    const views=await candidate.evaluate(async piece=>{
      const {campaignSpriteSet}=await import("/prototype/campaignPainted.ts");
      return campaignSpriteSet(piece).views;
    },current);
    assert.equal(new Set(views.map(view=>view.asset)).size,registration.files);
    const expectedMirrors=registration.mirrors??(registration.files===2?[false,false,true,true]:[false,false,false,false]);
    assert.deepEqual(views.map(view=>!!view.mirror),expectedMirrors);
    for(const asset of new Set(views.map(view=>view.asset))){
      const response=await candidate.request.get(root+asset);
      assert.ok(response.ok()&&response.headers()["content-type"]?.includes("image"));
    }
  }else assert.deepEqual([...loaded].sort(),assets.toSorted());
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({kind,angles,footprint:[baseWidth,baseDepth],sameCenter:true,mode:useActive?"active campaign":"candidate injected only into Playwright",zooms:[.83,1.32],reload:true,...(roadside?{linkedTurns}:{})}));
} finally {
  await browser.close();
}
