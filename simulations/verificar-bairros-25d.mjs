import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const root=process.argv[2]??'http://127.0.0.1:6197';
const delivery=process.argv.find(arg=>arg.startsWith('--entrega='))?.slice(10);
if(delivery)await mkdir(delivery,{recursive:true});
const browser=await chromium.launch({channel:'chromium'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(root+'/playtest.html');
  const gallery=await page.locator('a[data-reinado]').evaluateAll(links=>
    Object.fromEntries(links.map(link=>[link.dataset.reinado,link.href])));
  assert.deepEqual(Object.keys(gallery).sort(),['imperial','nobre','novo']);
  for(const rank of ['novo','nobre','imperial']){
    const key='kw:vale-campanha-25d:v1:'+rank;
    const destination=new URL(gallery[rank]);
    assert.equal(destination.origin,new URL(root).origin);
    assert.equal(destination.searchParams.get('playtest'),rank);
    destination.searchParams.set('perfil','1');
    await page.goto(destination.href);
    await page.locator('canvas[data-map25d]').waitFor();
    await page.locator('.valley-opening').waitFor({state:'hidden'});
    await page.waitForFunction(key=>localStorage.getItem(key)!==null,key);
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const saved=await read();
    assert.equal(saved.valleySeed.version,3);
    assert.equal(saved.campaign.foundations.length,{novo:0,nobre:2,imperial:4}[rank]);
    assert.ok(saved.campaign.foundations.every(record=>record.territory==='full'));
    if(delivery){
      if(rank==='novo')await page.getByRole('button',{name:'Dispensar primeiros passos',exact:true}).click();
      await page.getByRole('button',{name:'Visão geral do Vale',exact:true}).click();
      await page.getByRole('button',{name:'Contemplar',exact:true}).click();
      const still=()=>page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>470);
      await still();
      await page.screenshot({path:join(delivery,rank+'-vale.png')});
      const city=await page.evaluate(async saved=>{
        const {withValleyGeography}=await import('/prototype/valley.ts');
        const {campaignPlaces}=await import('/prototype/foundation.ts');
        return withValleyGeography(saved.valleySeed,()=>campaignPlaces(saved.campaign.foundations)[0].center);
      },saved);
      for(const [name,zoom] of [['cidade',.60],['bairro',1.08]]){
        await page.evaluate(async ({city,zoom})=>{
          const {focus}=await import('/prototype/valley.ts');
          const camera=focus(city,zoom);
          window.__valeRenderAudit.camera({...camera,y:camera.y-(zoom>1?105:25)});
        },{city,zoom});
        await still();
        await page.screenshot({path:join(delivery,rank+'-'+name+'.png')});
      }
      await page.keyboard.press('Escape');
    }
    if(rank==='novo'){
      const frontage=await page.evaluate(async()=>{
        const {urbanCourtLookup}=await import('/comparacao-vila/tecidoUrbano.ts');
        const house={x:1.05,y:4.3,w:1,d:1,kind:'house',model:'Villa',rank:0,turn:0,natural:false};
        const streets=[{...house,x:3,y:4,kind:'stone',model:'Solo'}];
        const curves=[{material:'stone',points:[{x:3.18,y:4},{x:3.18,y:4.85}],lots:[{x:3,y:4}]}];
        const court=urbanCourtLookup([house],streets,curves)(house);
        const divided=urbanCourtLookup([house],streets,curves,[],point=>point.x<2.35||point.x>3)(house);
        const withApron=urbanCourtLookup([house],streets,curves,[],()=>true,()=>true)(house);
        const narrow=urbanCourtLookup([house],streets,curves,[],point=>Math.abs(point.y-court.access.to.y)<.12,()=>true)(house);
        return {approach:court.access?.to,material:court.material,divided:!divided.access,
          properApron:withApron.apron?.length===6,narrowPassage:!!narrow.access&&!narrow.apron};
      });
      assert.ok(Math.abs(frontage.approach.x-3.18)<.001&&frontage.material==='stone'&&frontage.divided);
      assert.ok(frontage.properApron&&frontage.narrowPassage,JSON.stringify(frontage));
      const fields=await page.evaluate(async()=>{
        const {ruralFieldStrips,settlementGround,arrivalSegments}=await import('/prototype/campaignPainted.ts');
        const crop={x:10,y:10,w:2,d:2,kind:'crop',model:'Cultivo',rank:0,turn:0,natural:false};
        const town={id:'cidade-10-10',bounds:{min:{x:1,y:1},max:{x:22,y:22}}};
        const world={seed:'teste-talhoes',size:24,banks:Array.from({length:50},()=>[20,22]),lakes:[]};
        const initial=ruralFieldStrips([crop],world,[town],[],[]);
        const strip=initial[0];
        if(!strip)throw Error('Sem talhão junto à fazenda.');
        const blocker={...crop,x:Math.floor(strip.x),y:Math.floor(strip.y),w:1,d:1,kind:'house'};
        const moved=ruralFieldStrips([crop,blocker],world,[town],[],[]);
        const blockedByRoad=ruralFieldStrips([crop],world,[town],
          [{points:[{x:blocker.x+.5,y:blocker.y+.5}],width:1}],[]);
        const flooded={...world,banks:world.banks.map(()=>[blocker.x,blocker.x+1])};
        const blockedByWater=ruralFieldStrips([crop],flooded,[town],[],[]);
        const secondCrop={...crop,x:13};
        const approach=Array.from({length:12},(_,x)=>({x,y:2}));
        return {initial,repeat:ruralFieldStrips([crop],world,[town],[],[]),moved,
          blockedByRoad,blockedByWater,
          removed:ruralFieldStrips([],world,[town],[],[]),
          capital:ruralFieldStrips([crop],world,[{...town,id:'capital'}],[],[]),
          district:settlementGround([crop,secondCrop],[town],world.seed).length,
          single:settlementGround([crop],[town],world.seed).length,
          capitalDistrict:settlementGround([crop,secondCrop],[{...town,id:'capital'}],world.seed).length,
          arrival:arrivalSegments(approach,false,true,point=>point.x>7),
          waterArrival:arrivalSegments(approach,false,true,point=>point.x<11),
          capitalArrival:arrivalSegments(approach,false,false,()=>true)};
      });
      assert.deepEqual(fields.initial,fields.repeat);
      assert.ok(fields.moved.every(field=>field.x!==fields.initial[0].x||field.y!==fields.initial[0].y));
      for(const strips of [fields.blockedByRoad,fields.blockedByWater])
        assert.ok(strips.every(field=>field.x!==fields.initial[0].x||field.y!==fields.initial[0].y));
      assert.equal(fields.removed.length,0);
      assert.equal(fields.capital.length,0);
      assert.equal(fields.district,1);
      assert.equal(fields.single,0);
      assert.equal(fields.capitalDistrict,0);
      assert.deepEqual(fields.arrival.map(segment=>segment.map(point=>point.x)),[[11,10,9,8]]);
      assert.equal(fields.waterArrival.length,0);
      assert.equal(fields.capitalArrival.length,0);
      continue;
    }
    assert.ok(saved.urbanStreets.length>1);
    assert.ok(saved.pieces.some(piece=>piece.surface));
    const districts=await page.evaluate(async saved=>{
      const {withValleyGeography}=await import('/prototype/valley.ts');
      const {cityAt,territoryArea}=await import('/prototype/cities.ts');
      const {campaignPlaces}=await import('/prototype/foundation.ts');
      const {roadError,roadAnchors}=await import('/prototype/territorialRoads.ts');
      return withValleyGeography(saved.valleySeed,()=>{
        const cities=campaignPlaces(saved.campaign.foundations),anchors=roadAnchors(saved.pieces,cities);
        if(saved.roads.some(road=>roadError(road,saved.pieces,anchors,cities)))throw Error('Ligação inválida');
        return cities.map(city=>({name:city.name,area:territoryArea(city), kinds:[...new Set(saved.pieces
          .filter(piece=>cityAt(piece,cities)?.id===city.id).map(piece=>piece.kind))]}));
      });
    },saved);
    assert.ok(districts.every(city=>city.area===440));
    assert.ok(districts[1].kinds.includes('market')&&districts[2].kinds.includes('crop'));
    await page.reload();
    await page.locator('.valley-opening').waitFor({state:'hidden'});
    const reopened=await read();
    assert.deepEqual(reopened.pieces,saved.pieces);
    assert.deepEqual(reopened.urbanStreets,saved.urbanStreets);
    await page.getByRole('button',{name:'Visão geral do Vale',exact:true}).click();
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>450);
    await page.screenshot({path:`reports/kw-25d-bairros-${rank}-vale.png`});
    const directory=page.locator('.reign-city-directory');
    const viewpoints=rank==='imperial'?[['Ponte dos Freixos','mercado'],['Figueira','civico'],
      ['Vila dos Lagos','residencial'],['Campos do Oeste','campos']]:[['Campos do Oeste','campos']];
    for(const [city,name] of viewpoints){
      await directory.locator('summary').click();
      await directory.getByRole('button',{name:city,exact:true}).click();
      await page.getByRole('button',{name:'Contemplar',exact:true}).click();
      await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>450);
      await page.screenshot({path:`reports/kw-25d-bairros-${rank}-${name}.png`});
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button',{name:'Construir',exact:true}).click();
    await page.getByRole('button',{name:'Terreno',exact:true}).click();
    await page.getByRole('button',{name:'Limites',exact:true}).click();
    const limits=page.getByRole('region',{name:'Limites territoriais'});
    const cityAreas=await limits.locator('dd').allTextContents();
    assert.equal(cityAreas.length,districts.length);
    for(const area of cityAreas){
      const count=Number(/^\s*(\d+)\s*\/\s*440 lotes/.exec(area)?.[1]);
      assert.ok(count>0&&count<440,area);
    }
    console.log(JSON.stringify({rank,streets:saved.urbanStreets.length,districts:districts.map(d=>[d.name,d.kinds.length]),reload:true}));
  }
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
}
