const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
 await page.waitForFunction(()=>window.prototypeState);
 await page.evaluate(()=>Promise.all([...document.images,terrain,cityArt,villageArt,materialsArt,mineArt,townArt].map(i=>i.decode())));
 for(const width of [390,360]){
  await page.setViewportSize({width,height:width===390?844:640});
  for(const stage of [1,7,10]){
   await page.locator(`[data-stage="${stage}"]`).click();
   await page.locator('[data-view="world"]').click();
   const state=await page.evaluate(()=>prototypeState());
   assert.equal(state.starts,20);assert.equal(state.tiles,3571);assert.equal(state.cities,20*stage);assert.equal(new Set(state.cityIds).size,20*stage);
   assert.equal(state.areas.length,8);assert(state.areas.every(a=>a.size>=37));
   await page.screenshot({path:path.join(__dirname,`mundo-${stage}-cidades-${width}.png`)});
  }
  await page.locator('[data-stage="7"]').click();
  const before=await page.evaluate(()=>prototypeState());
  await page.getByRole('button',{name:'Esgotar áreas',exact:true}).click();
  const depleted=await page.evaluate(()=>prototypeState());
  assert(depleted.areas.every(a=>a.depleted));assert.deepEqual(depleted.claims,before.claims);assert.deepEqual(depleted.cityIds,before.cityIds);
  await page.screenshot({path:path.join(__dirname,`esgotado-${width}.png`)});
  await page.getByRole('button',{name:'Restaurar áreas',exact:true}).click();
  await page.evaluate(()=>prototypeSelectArea(1));
  assert.match(await page.locator('#copy').innerText(),/Compartilhada/);
  await page.screenshot({path:path.join(__dirname,`area-compartilhada-${width}.png`)});
  await page.getByRole('button',{name:'Simular esgotamento desta área'}).click();
  const single=await page.evaluate(()=>prototypeState());assert.equal(single.areas.filter(a=>a.depleted).length,1);assert.deepEqual(single.claims,before.claims);
  await page.getByRole('button',{name:'Esgotar áreas',exact:true}).click();await page.getByRole('button',{name:'Restaurar áreas',exact:true}).click();
  await page.getByRole('button',{name:'Centralizar na capital'}).click();
  await page.screenshot({path:path.join(__dirname,`regiao-${width}.png`)});
  // Click the visible capital sprite, including when a resource overlaps the city.
  const capital=await page.evaluate(()=>{const c=cities.get(own.id),p=screenPoint(c),rect=canvas.getBoundingClientRect();return {x:rect.x+p.x,y:rect.y+p.y-7};});
  await page.mouse.click(capital.x,capital.y);
  assert.equal(await page.locator('#title').innerText(),'Sua capital');
  assert.match(await page.locator('#badges').innerText(),/Seu território/);
  await page.screenshot({path:path.join(__dirname,`territorio-${width}.png`)});
  await page.keyboard.press('Escape');assert(await page.locator('.detail').isHidden());
  // Resource labels and crests are separate interactive targets at world scale.
  await page.locator('[data-view="world"]').click();
  const resource=await page.evaluate(()=>{const h=mapHitTargets.find(h=>h.area),rect=canvas.getBoundingClientRect();return h?{x:rect.x+h.x+h.w/2,y:rect.y+h.y+h.h/2,id:areaCells.get(h.cell.id).id}:null;});
  assert(resource,'At least one resource label must be visible at world scale');
  await page.mouse.click(resource.x,resource.y);
  assert.equal(await page.evaluate(()=>areaCells.get(selected.id).id),resource.id);
  await page.getByRole('button',{name:'Fechar território'}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.locator('[data-view="world"]').click();assert(await page.getByRole('button',{name:'Afastar',exact:true}).isDisabled());
  for(let i=0;i<30;i++){if(await page.getByRole('button',{name:'Aproximar',exact:true}).isDisabled())break;await page.getByRole('button',{name:'Aproximar',exact:true}).click();}
  assert(await page.getByRole('button',{name:'Aproximar',exact:true}).isDisabled());
 }
 const neighbours=await page.evaluate(()=>{const lookup=new Map(cells.map(c=>[c.id,c])),near=new Map(starts.map(s=>[s.owner,new Set()]));for(const c of cells)for(const [dq,dr] of dirs){const other=lookup.get(key(c.q+dq,c.r+dr));if(other&&other.region!==c.region)near.get(c.region).add(other.region);}return [...near.values()].map(s=>s.size);});
 assert(neighbours.every(n=>n>=3));
 assert.equal(await page.evaluate(()=>tile(cells.find(c=>c.q===0&&c.r===0)).portal),undefined);
 console.log(JSON.stringify({neighbouringExpansionRegions:neighbours},null,2));
 const access=await page.evaluate(()=>starts.map(start=>({owner:start.owner,gold:Math.min(...areas.filter(a=>a.kind==='gold').flatMap(a=>a.members.map(c=>distance(start,c)))),materials:Math.min(...areas.filter(a=>a.kind==='materials').flatMap(a=>a.members.map(c=>distance(start,c)))),village:distance(start,allCities.find(c=>c.owner===start.owner&&c.index===1))})));
 assert(access.every(a=>Number.isFinite(a.gold)&&Number.isFinite(a.materials)&&a.village<=4));
 console.log(JSON.stringify({initialAccess:{gold:[Math.min(...access.map(a=>a.gold)),Math.max(...access.map(a=>a.gold))],materials:[Math.min(...access.map(a=>a.materials)),Math.max(...access.map(a=>a.materials))],village:[Math.min(...access.map(a=>a.village)),Math.max(...access.map(a=>a.village))]}},null,2));
 const reserved=await page.evaluate(()=>({sites:monumentSites.length,cityConflicts:allCities.filter(c=>reservedSites.some(s=>distance(c,s)<=3)).length,resourceConflicts:areas.flatMap(a=>a.members).filter(c=>reservedSites.some(s=>distance(c,s)<=3)).length}));
 assert.equal(reserved.sites,7);assert.equal(reserved.cityConflicts,0);assert.equal(reserved.resourceConflicts,0);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({status:'PASS',scope:'Isolated visual prototype',...(await page.evaluate(()=>{const s=prototypeState();return {tiles:s.tiles,empires:s.starts,areas:s.areas.map(a=>a.size),claimedHexes:s.claims.length,cities:s.cities};})),verified:'20/140/200 cities; single/all depletion preserves city IDs and territory; mobile390/360; finite zoom'},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
