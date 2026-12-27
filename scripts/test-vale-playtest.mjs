import assert from "node:assert/strict";
import { chromium } from "playwright";

const root=process.env.KW_VALE_TEST_URL??"http://127.0.0.1:5187";
const browser=await chromium.launch({channel:"chromium"});
try {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:"reduce"});
  const errors=[], network=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>{if(new URL(request.url()).hostname.endsWith(".supabase.co"))network.push(request.url());});
  const read=key=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const main="kw:vale-reinado:v1";
  const key=scenario=>"kw:vale-playtest:"+scenario+":v1";
  const launcher=root+"/playtest.html";
  await page.goto(root+"/imperio.html?jogar=1");
  await page.waitForFunction(k=>localStorage.getItem(k),main);
  const original=await page.evaluate(k=>localStorage.getItem(k),main);
  const snapshots={};
  for(const [scenario,label,rank,cityCount] of [
    ["novo","Novo reinado","rustic",1],["nobre","Reinado Nobre","noble",3],["imperial","Reinado Imperial","imperial",4],
  ]){
    await page.goto(launcher);
    await page.getByRole("link",{name:new RegExp(label)}).click();
    await page.waitForFunction(k=>localStorage.getItem(k),key(scenario));
    const save=await read(key(scenario));
    if(scenario==="novo"){
      assert.deepEqual(Object.values(save.campaign.stock).map(Math.floor),[48,90,28]);
      await page.getByRole("button",{name:"Construir uma casa",exact:true}).tap();
      await page.getByRole("region",{name:"Catálogo"}).getByRole("button",{name:/Casa rural/}).tap();
      const lot=await page.evaluate(async save=>{
        const {cities,territoryError}=await import("/prototype/cities.ts");
        const {project,focus,withValleyGeography}=await import("/prototype/valley.ts");
        const {innerWidth:w,innerHeight:h}=window;
        const camera=focus(cities[0].center,Math.max(.29,Math.min(.82,w/1400,h/950)));
        return withValleyGeography(save.valleySeed,()=>{
        for(let y=cities[0].bounds.min.y;y<cities[0].bounds.max.y;y++)for(let x=cities[0].bounds.min.x;x<cities[0].bounds.max.x;x++){
          if(territoryError({kind:"house",x,y,facing:0},save.pieces))continue;
          const p=project(x+.5,y+.5);
          const sx=w/2+(p.x-camera.x)*camera.zoom,sy=h/2+(p.y-camera.y)*camera.zoom;
          if(sx>265&&sx<575&&sy>110&&sy<240)return {x,y,sx,sy};
        }
        });
      },save);
      assert.ok(lot);
      await page.touchscreen.tap(lot.sx,lot.sy);
      await page.getByRole("button",{name:"Posicionar",exact:true}).tap();
      assert.ok((await read(key(scenario))).pieces.some(p=>p.kind==="house"&&p.x===lot.x&&p.y===lot.y));
    }else{
      const economy=await page.evaluate(async save=>{
        const [{campaignPlaces},{realmEconomy,cityStatus},{roadError,roadAnchors},{placementError,withValleyGeography}]=await Promise.all(
          ["foundation","campaign","territorialRoads","valley"].map(name=>import("/prototype/"+name+".ts")));
        const places=campaignPlaces(save.campaign.foundations);
        const economy=realmEconomy({...save,places});
        return withValleyGeography(save.valleySeed,()=>({roads:save.roads.map(road=>roadError(road,save.pieces,roadAnchors(save.pieces,places),places)),
          invalidPiece:save.pieces.find((p,i)=>placementError(p,save.pieces.slice(0,i),true)),
          settlements:economy.map(row=>({name:row.city.name,connected:row.connected,net:cityStatus(save.campaign,row).food-cityStatus(save.campaign,row).demand}))}));
      },save);
      assert.ok(!economy.invalidPiece);
      assert.ok(!economy.roads.some(Boolean));
      assert.equal(Object.keys(save.council).length,cityCount);
      assert.ok(economy.settlements.every(city=>city.connected));
      assert.ok(economy.settlements.reduce((sum,city)=>sum+city.net,0)>=0,JSON.stringify(economy));
      await page.getByLabel("Visitar cidade").selectOption({label:"Aurora"});
      await page.getByRole("heading",{name:"Aurora",exact:true}).waitFor();
      await page.getByRole("button",{name:"Fechar governança",exact:true}).tap();
      await page.getByRole("button",{name:"Livro",exact:true}).tap();
      await page.getByRole("heading",{name:"Livro do Reinado",exact:true}).waitFor();
      assert.equal(save.legacyCities?.length??save.campaign.legacyCities.length,scenario==="imperial"?1:0);
    }
    assert.equal(save.campaign.rank,rank);
    assert.equal(save.campaign.foundations.length+1,cityCount);
    assert.equal(await page.getByRole("button",{name:/Simular retorno|Comparar escala|Diplomacia/}).count(),0);
    const placed=await read(key(scenario));
    await page.reload();
    await page.getByRole("button",{name:"Identidade do império",exact:true}).waitFor();
    const reloaded=await read(key(scenario));
    assert.equal(reloaded.valleySeed.seed,save.valleySeed.seed);
    assert.equal(reloaded.pieces.length,placed.pieces.length);
    assert.equal(reloaded.campaign.rank,rank);
    snapshots[scenario]={seed:save.valleySeed.seed,pieces:placed.pieces.length,cities:cityCount};
  }
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),main),original);
  assert.equal(new Set(Object.values(snapshots).map(save=>save.seed)).size,3);
  assert.deepEqual(network,[]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(snapshots));
} finally { await browser.close(); }
