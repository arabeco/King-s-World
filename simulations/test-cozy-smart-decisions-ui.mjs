import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createCozyDatabase,startCozyRest} from './lib/cozy-fixture.mjs';
import {loadCozyEngine} from './lib/load-cozy-engine.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),db=await createCozyDatabase(),E=loadCozyEngine(),L=loadCozyEngine('landmarks');
await db.exec('create schema auth;create function auth.uid() returns uuid language sql as $$select null::uuid$$;');
for(const name of ['11_SQL_PREMIUM_ENTITLEMENTS_PLAYSTORE.sql','63_SQL_COZY_EXPRESS_ECONOMY.sql','65_SQL_COZY_LOBBY.sql','66_SQL_ROYAL_ATTRIBUTES.sql','67_SQL_ACCOUNT_APPEARANCE.sql','68_SQL_COLLECTION_WALLET.sql','69_SQL_KING_GAMEPLAY_PROGRESSION.sql','70_SQL_COLLECTION_SEASON_REWARDS.sql','71_SQL_COZY_PREMIUM_BENEFITS.sql','73_SQL_SEASON_POSITION_REWARDS.sql','74_SQL_COMPETITIVE_WORLD_MODE.sql','75_SQL_PLAY_GEM_PURCHASES.sql','76_SQL_COZY_UNIFIED_RHYTHM.sql'])await db.exec(await readFile(path.join(root,name),'utf8'));
const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
const rest=await startCozyRest(db),base=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'dev','--hostname','127.0.0.1','--port',String(port)],{cwd:root,windowsHide:true,env:{...process.env,NEXT_DIST_DIR:'.next-smart-decisions-test',NEXT_PUBLIC_SUPABASE_URL:rest.url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'fixture-public',SUPABASE_SECRET_KEY:'fixture-service',SUPABASE_SERVICE_ROLE_KEY:'fixture-service'},stdio:['ignore','pipe','pipe']});
let browser,page,log='';server.stdout.on('data',b=>log=(log+b).slice(-5000));server.stderr.on('data',b=>log=(log+b).slice(-5000));
try{
 for(let i=0;i<90;i++){try{await fetch(base+'/login');break;}catch{await new Promise(r=>setTimeout(r,1000));}}
 browser=await chromium.launch();const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,extraHTTPHeaders:{'x-kw-smoke':'1'}});await context.addCookies([{name:'kw_dev_auth',value:'smart-decisions-ui',url:base}]);page=await context.newPage();
 const create=await page.request.post(base+'/api/worlds/create',{data:{name:'Smart Decisions UI',mode:'express'}});assert.equal(create.status(),200,await create.text());const made=await create.json(),slug=made.world.slug,endpoint=base+`/api/worlds/${slug}/cozy`;
 const command=async action=>{const reply=await page.request.post(endpoint,{data:{requestId:crypto.randomUUID(),action}});assert.equal(reply.status(),200,await reply.text());return reply.json();};
 await command({type:'start_world'});let data=await command({type:'king_choose',profileId:'builder',nickname:'Account king'});assert.equal(data.world.economyVersion,3);
 const city=data.state.cities[0];data.state.resources={gold:0,materials:1000,supplies:600};
 const save=async()=>{await db.query('update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2',[JSON.stringify(data.state),data.state.playerId]);};await save();
 await context.addInitScript(id=>{for(const screen of ['crown','cities','city','infrastructure','council','influence','map','alliance','reports'])localStorage.setItem(`kw-screen-help:v1:${screen}:${id}`,'seen');},data.state.playerId);
 let commands=0;page.on('request',request=>{
   if(request.method()!=='POST'||request.url()!==endpoint)return;
   if(!['read_reports','notice_seen'].includes(request.postDataJSON()?.action?.type))commands++;
 });
 let writes=0;page.on('request',request=>{if(request.method()==='POST'&&request.url()===endpoint&&['city_decision','decree'].includes(request.postDataJSON()?.action?.type))writes++;});
 const nav=()=>page.getByRole('navigation',{name:'Áreas do reino',exact:true});
 await page.goto(base+`/world/${slug}/intelligence`,{waitUntil:'networkidle'});
 await nav().waitFor();
 const destinations = nav().getByRole('button');
 const labels = ['Reino','Infra','Militar','Governo','Sociedade','Legado'];
 assert.deepEqual(await destinations.allTextContents(),labels);
 assert.equal(await nav().locator('svg circle[pathLength]').count(),5);
 for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});
   assert(await nav().evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Six destinations fit on mobile');
 }
 await page.setViewportSize({width:390,height:844});
 const shortcuts=page.getByRole('group',{name:'Atalhos do Reino',exact:true});
 await shortcuts.getByRole('button',{name:'Mapa',exact:true}).tap();
 const map=page.getByRole('region',{name:'Mapa do mundo',exact:true});
 await map.getByRole('button',{name:'Aliança',exact:true}).tap();
 await page.getByRole('region',{name:'Aliança do reino',exact:true}).waitFor();
 await nav().getByRole('button',{name:'Reino',exact:true}).tap();
 await shortcuts.getByRole('button',{name:'Relatos',exact:true}).tap();
 await nav().getByRole('button',{name:'Reino',exact:true}).tap();
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 const society=page.getByRole('group',{name:'Sociedade',exact:true});
 await society.getByRole('button',{name:'Aliança',exact:true}).tap();
 await page.getByRole('region',{name:'Aliança do reino',exact:true}).waitFor();
 await society.getByRole('button',{name:'Conselho',exact:true}).tap();
 await page.getByRole('region',{name:'Conselho',exact:true}).waitFor();
 await nav().getByRole('button',{name:'Reino',exact:true}).tap();
 assert.equal(commands,0,'Switching between areas submits no game commands');
 await page.getByRole('button',{name:'Evoluir Capital',exact:true}).tap();
 const guide=page.getByRole('dialog',{name:'Próximos passos do reino',exact:true});await guide.waitFor();assert.equal(commands,0,'Opening guidance never dispatches a command');
 for(const width of [320,390,430]){await page.setViewportSize({width,height:844});assert(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+1));}
 await page.setViewportSize({width:390,height:844});await guide.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));await page.screenshot({path:path.join(root,'reports/cozy/journey-first-step-390.png')});
 await guide.getByRole('button',{name:'Ver melhoria',exact:true}).tap();await page.getByRole('region',{name:'Economia',exact:true}).waitFor();assert.equal(commands,0,'Navigating from guidance never spends');await page.getByRole('button',{name:'Fechar setor',exact:true}).tap();
 await nav().getByRole('button',{name:'Infra',exact:true}).tap();await page.getByRole('button',{name:'Ver cidade Capital',exact:true}).tap();assert.equal(await page.getByRole('tab',{name:'Setores',exact:true}).getAttribute('aria-selected'),'true');
 // Inspect every building without paying, and keep the real numeric preview legible on mobile.
 const initialMaterials=data.state.resources.materials;
 for(const [name,key] of [['Administração','administration'],['Economia','economy'],['Sociedade','society'],['Recrutamento','recruitment'],['Defesa','defense']]){
  await page.getByRole('button',{name:`Ver setor ${name}`,exact:true}).tap();
  const sheet=page.getByRole('region',{name,exact:true});await sheet.waitFor();
  assert.equal(await sheet.getByRole('button',{name:`Evoluir ${name}`,exact:true}).isEnabled(),true);
  await sheet.getByRole('region',{name:'Prévia da evolução',exact:true}).waitFor();
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});assert(await sheet.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'No horizontal sheet overflow');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
  await page.setViewportSize({width:390,height:844});await sheet.locator('img').evaluateAll(async images=>{await Promise.all(images.map(img=>img.decode().catch(()=>{})));});await page.screenshot({path:path.join(root,`reports/cozy/welcoming-upgrade-${key}-390.png`)});
  await sheet.getByRole('button',{name:'Fechar setor',exact:true}).tap();
 }
 for(const width of [320,390,430]){await page.setViewportSize({width,height:844});for(const card of await page.getByRole('button',{name:/^Ver setor /}).all())assert(await card.evaluate(el=>Array.from(el.children).every(child=>child.getBoundingClientRect().right<=el.getBoundingClientRect().right+1)),'All sector content fits its row');}
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,'reports/cozy/welcoming-city-sectors-390.png')});
 assert.equal(commands,0,'Inspecting sectors submits no game commands');const inspected=(await (await page.request.get(endpoint)).json()).state.resources.materials;assert(inspected>=initialMaterials&&inspected<initialMaterials+5,'Only passive production changes while inspecting');
 await page.getByRole('tab',{name:'Decisões',exact:true}).tap();
 const local=page.getByRole('article',{name:'Decisão local da cidade',exact:true});await local.getByRole('button',{name:'Escolher: Vender parte dos materiais',exact:true}).tap();
 assert.equal(writes,0,'Selecting a local choice must not spend');await local.getByRole('button',{name:'Ouro: +16',exact:true}).tap();assert.equal(writes,0,'Reading an effect is free');
 for(const width of [320,390,430]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await local.getByRole('button',{name:'Confirmar decisão',exact:true}).scrollIntoViewIfNeeded();assert(await local.getByRole('button',{name:'Confirmar decisão',exact:true}).isEnabled());}
 await page.setViewportSize({width:390,height:844});await local.scrollIntoViewIfNeeded();await page.waitForLoadState('networkidle');await page.screenshot({path:path.join(root,'reports/cozy/smart-local-trade-390.png')});
 let response=page.waitForResponse(reply=>reply.url()===endpoint&&reply.request().method()==='POST'&&reply.request().postDataJSON()?.action?.type==='city_decision');await local.getByRole('button',{name:'Confirmar decisão',exact:true}).tap();let reply=await response;assert.equal(reply.status(),200,await reply.text());let result=await reply.json();assert.equal(result.state.resources.gold,16);assert.equal(writes,1);
 await await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();const council=page.getByRole('region',{name:'Conselho',exact:true});await council.getByRole('button',{name:'Vender materiais do reino',exact:true}).tap();assert.equal(writes,1,'Selecting a decree is free');
 for(const width of [320,390,430]){await page.setViewportSize({width,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
 await page.setViewportSize({width:390,height:844});await council.getByRole('button',{name:'Assinar',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:path.join(root,'reports/cozy/smart-council-trade-390.png')});
 response=page.waitForResponse(reply=>reply.url()===endpoint&&reply.request().method()==='POST'&&reply.request().postDataJSON()?.action?.type==='decree');await council.getByRole('button',{name:'Assinar',exact:true}).tap();reply=await response;assert.equal(reply.status(),200,await reply.text());result=await reply.json();assert.equal(result.state.resources.gold,76);assert.equal(writes,2);
 // Fixtures advance the real v3 clock to a merchant audience, never mock effects or the POST response.
 await db.query("update worlds set starts_at=now()-interval '18 hours',runtime_anchor_started_at=now()-interval '18 hours',ends_at=now()+interval '29 days' where id=$1",[data.world.id]);
 data.state=result.state;data.state.resources={gold:1000,materials:1000,supplies:1000};await save();
 await page.reload({waitUntil:'networkidle'});await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();await council.getByRole('button',{name:'Enviar uma caravana distante',exact:true}).tap();await council.getByText('70% de sucesso',{exact:true}).tap();await council.getByText('O custo é gasto também se falhar.',{exact:true}).waitFor();
 await council.getByRole('button',{name:'Assinar',exact:true}).scrollIntoViewIfNeeded();await page.waitForLoadState('networkidle');await page.screenshot({path:path.join(root,'reports/cozy/smart-council-risk-390.png')});assert.equal(writes,2,'Risk inspection never submits the selected decree');
 response=page.waitForResponse(reply=>reply.url()===endpoint&&reply.request().method()==='POST'&&reply.request().postDataJSON()?.action?.type==='decree');await council.getByRole('button',{name:'Assinar',exact:true}).tap();reply=await response;assert.equal(reply.status(),200,await reply.text());result=await reply.json();assert([975,1070].includes(result.state.resources.gold));assert.equal(writes,3);assert(result.state.resources.supplies>=800&&result.state.resources.supplies<801);
 const replay=await page.request.post(endpoint,{data:reply.request().postDataJSON()});assert.equal(replay.status(),200,await replay.text());const replayed=await replay.json();assert.equal(replayed.state.resources.gold,result.state.resources.gold);assert.equal(replayed.state.decreesSigned.filter(day=>day===4).length,1);
 // Confirm one actual improvement: spend once, create the order, then expose its waiting state.
 await nav().getByRole('button',{name:'Reino',exact:true}).tap();
 await nav().getByRole('button',{name:'Infra',exact:true}).tap();await page.getByRole('button',{name:'Ver cidade Capital',exact:true}).tap();
 await page.getByRole('tab',{name:'Setores',exact:true}).tap();await page.getByRole('button',{name:'Ver setor Economia',exact:true}).tap();
 const economy=page.getByRole('region',{name:'Economia',exact:true});
 response=page.waitForResponse(reply=>reply.url()===endpoint&&reply.request().method()==='POST'&&reply.request().postDataJSON()?.action?.type==='upgrade');
 await economy.getByRole('button',{name:'Evoluir Economia',exact:true}).tap();reply=await response;assert.equal(reply.status(),200,await reply.text());
 const upgraded=await reply.json();assert(upgraded.state.resources.materials<result.state.resources.materials);assert(upgraded.state.orders.some(order=>order.kind==='upgrade'&&order.sector==='economy'));
 await economy.getByRole('button',{name:'Adicionar Economia à fila',exact:true}).waitFor();
 await page.screenshot({path:path.join(root,'reports/cozy/welcoming-upgrade-waiting-390.png')});
 await economy.getByRole('button',{name:'Fechar setor',exact:true}).tap();
 // Arrival tracking survives reload without recommending a duplicate exploration.
 data.state=upgraded.state;data.state.resources={gold:0,materials:0,supplies:0};data.state.orders.push({id:'guide-exploring',kind:'explore',q:1,r:0,createdAt:Date.now(),arrivesAt:Date.now()+4*3600000});data.state.readAt=Date.now();await save();
 await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Exploração em curso',exact:true}).tap();await guide.getByText(/A expedição já está a caminho/).waitFor();const beforeTracking=commands;
 await page.screenshot({path:path.join(root,'reports/cozy/journey-waiting-390.png')});await guide.getByRole('button',{name:'Acompanhar ordens',exact:true}).tap();await page.getByRole('region',{name:'Ordens do reino',exact:true}).waitFor();assert.equal(commands,beforeTracking,'Tracking an expedition issues no new command');
 // Optional last-world preferences cannot turn a successful login into a broken lobby.
 await context.addInitScript(()=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;Storage.prototype.getItem=function(key){if(key.startsWith('kw:last-world:'))throw new DOMException('Storage unavailable','SecurityError');return get.call(this,key);};Storage.prototype.setItem=function(key,value){if(key.startsWith('kw:last-world:'))throw new DOMException('Storage unavailable','SecurityError');return set.call(this,key,value);};});
 await page.goto(base+'/lobby',{waitUntil:'networkidle'});const enter=page.locator('[data-smoke="lobby-enter-world"]');await enter.waitFor();assert(await enter.isEnabled());await page.screenshot({path:path.join(root,'reports/cozy/journey-lobby-390.png')});await enter.tap();await page.waitForURL(`**/world/${slug}/**`);assert.equal(commands,beforeTracking,'Returning through the lobby is navigation only');
 // A mid-season fixture exercises the Portal meter and the neutral reference in its details.
 await db.query("update worlds set starts_at=now()-interval '15 days',runtime_anchor_started_at=now()-interval '15 days',ends_at=now()+interval '15 days' where id=$1",[data.world.id]);
 data.state.orders=[];data.state.settledAt=Date.now();await save();
 await page.reload({waitUntil:'networkidle'});const influenceButton=page.getByRole('button',{name:/^Glória do Reino/});await influenceButton.waitFor();
 assert.equal(await influenceButton.locator('progress').getAttribute('max'),'1500');
 await page.setViewportSize({width:390,height:844});await influenceButton.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(root,'reports/cozy/influence-reference-crown-390.png')});const beforeReference=commands;
 await influenceButton.tap();const influencePanel=page.getByRole('region',{name:'Influência',exact:true});await influencePanel.getByRole('region',{name:'Referência de evolução',exact:true}).waitFor();await page.screenshot({path:path.join(root,'reports/cozy/influence-reference-details-390.png')});
 await influencePanel.getByText('Como é calculada',{exact:true}).tap();await influencePanel.getByText(/Não inclui disputas entre jogadores/).waitFor();assert.equal(commands,beforeReference,'Reference inspection is read-only');
 assert.equal(await influencePanel.getByText(/atrasado|abaixo do esperado/i).count(),0,'No negative comparison verdict');
 await influencePanel.getByRole('button',{name:'Abrir progresso de Militar',exact:true}).tap();await page.getByRole('region',{name:'Militar',exact:true}).waitFor();assert.equal(commands,beforeReference,'Opening an area from influence never spends');
 const buildingsMigration=await readFile(path.join(root,'83_SQL_COZY_CITY_BUILDINGS.sql'),'utf8');
 await db.exec(buildingsMigration);
 await db.exec(buildingsMigration);
 const crestMigration=await readFile(path.join(root,'84_SQL_COZY_BOOK_AND_RITE_CRESTS.sql'),'utf8');
 await db.exec(crestMigration);
 await db.exec(crestMigration);
 assert.equal((await db.query('select city_buildings from worlds where id=$1',[data.world.id])).rows[0].city_buildings,false);
 await assert.rejects(db.query('update worlds set city_buildings=true where id=$1',[data.world.id]),/COZY_CITY_BUILDINGS_LOCKED/);
 await context.addCookies([{name:'kw_dev_auth',value:'city-buildings-ui',url:base}]);
 const newWorld=await page.request.post(base+'/api/worlds/create',{data:{name:'Cinco Prédios',mode:'express'}});
 assert.equal(newWorld.status(),200,await newWorld.text());
 const {world:buildingWorld}=await newWorld.json(),buildingEndpoint=base+`/api/worlds/${buildingWorld.slug}/cozy`;
 const buildingCommand=async action=>{
   const result=await page.request.post(buildingEndpoint,{data:{requestId:crypto.randomUUID(),action}});
   assert.equal(result.status(),200,await result.text());
   return result.json();
 };
 await buildingCommand({type:'start_world'});
 const newReign=await buildingCommand({type:'king_choose',profileId:'builder',nickname:'Builder'});
 assert.equal(newReign.world.cityBuildings,true);
 assert.equal(newReign.state.cities[0].cityBuildings,true);
 assert.deepEqual(Object.values(newReign.state.cities[0].sectors),[0,0,0,0,0]);
 await context.addInitScript(id=>{
   for(const screen of ['crown','infrastructure','city','council','achievements','government','military'])localStorage.setItem(`kw-screen-help:v1:${screen}:${id}`,'seen');
 },newReign.state.playerId);
 await page.goto(base+`/world/${buildingWorld.slug}/intelligence`,{waitUntil:'networkidle'});
 const todayPanel=page.getByRole('region',{name:'Hoje no reino',exact:true});
 await todayPanel.waitFor();
 assert(await todayPanel.getByRole('button').count()<=3);
 const metalShortcuts=page.getByRole('group',{name:'Atalhos do Reino',exact:true});
 for (const width of [320,390,430]) {
   await page.setViewportSize({width,height:844});
   const navigationIcons=await nav().locator('[data-kw-glyph]').evaluateAll(icons=>icons.map(icon=>icon.getAttribute('data-kw-glyph')));
   assert.deepEqual(navigationIcons,['realm','infrastructure','military','government','council','achievements']);
   const buttons=await metalShortcuts.getByRole('button').evaluateAll(items=>items.map(item=>{
     const bounds=item.getBoundingClientRect();
     return {background:getComputedStyle(item).backgroundImage, height:bounds.height, width:bounds.width, content:item.scrollWidth};
   }));
   assert.equal(new Set(buttons.map(item=>item.background)).size,3);
   assert(buttons.every(item=>item.background.includes('linear-gradient') && item.height>=44 && item.content<=item.width+1));
   assert(await nav().evaluate(element=>[...element.querySelectorAll('button')].every(button=>button.scrollWidth<=button.clientWidth+1)));
 }
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:path.join(root,'reports/cozy/next-revolution-navegacao-390.png')});
 const capitalMarker=page.getByRole('button',{name:'Visitar Capital',exact:true});
 assert.match(await capitalMarker.getAttribute('aria-description'), /Satisfação.*Lealdade/);
 await capitalMarker.tap();
 const visitedCity=page.getByRole('region',{name:'Cidade Capital',exact:true});
 await visitedCity.waitFor();
 assert.equal(await visitedCity.getByRole('tab',{name:'Edifícios',exact:true}).getAttribute('aria-selected'),'true');
 assert(await visitedCity.locator('header').first().evaluate(header => {
   const scene = header.closest('[data-kw-scene="city"]');
   return header.getBoundingClientRect().height < 92 && !getComputedStyle(header).backgroundImage.includes('url(') &&
     getComputedStyle(scene).backgroundImage.includes('rua-da-capital.webp');
 }));
 assert(await visitedCity.getByRole('button',{name:'Ver edifício Fábrica',exact:true}).isVisible());
 await page.screenshot({path:path.join(root,'reports/cozy/next-revolution-visita-capital-390.png')});
 await visitedCity.getByRole('button',{name:'Voltar para o Reino',exact:true}).tap();
 await capitalMarker.waitFor();
 assert.equal(await capitalMarker.evaluate(button=>button===document.activeElement),true);
 await nav().getByRole('button',{name:'Governo',exact:true}).tap();
 await page.getByRole('tab',{name:'Pesquisas',exact:true}).tap();
 const researchGrid=page.getByRole('group',{name:'Nove níveis de pesquisa',exact:true});
 await researchGrid.waitFor();
 assert.equal(await researchGrid.getByRole('button').count(),9);
 for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});
   assert(await researchGrid.getByRole('button').evaluateAll(cells=>
     new Set(cells.map(cell=>cell.offsetTop)).size===3 &&
     cells.every(cell=>Math.abs(cell.offsetWidth-cell.offsetHeight)<=1)));
 }
 await researchGrid.getByRole('button',{name:'Militar nível 2',exact:true}).tap();
 const militaryTwo=page.getByRole('region',{name:'Doutrina militar · nível 2',exact:true});
 await militaryTwo.getByText('Requisito: Quartel nível 2 em uma cidade.',{exact:true}).waitFor();
 assert.equal(await militaryTwo.getByRole('button',{name:'Pesquisar - 2',exact:true}).isEnabled(),false);
 assert.equal(await page.getByRole('dialog',{name:/Doutrina militar/}).count(),0);
 await researchGrid.getByRole('button',{name:'Militar nível 1',exact:true}).tap();
 const militaryOne=page.getByRole('region',{name:'Doutrina militar · nível 1',exact:true});
 const researchAction=militaryOne.getByRole('button',{name:'Pesquisar - 1',exact:true});
 await researchAction.getByText('200',{exact:true}).waitFor();
 await page.setViewportSize({width:390,height:844});
 await researchAction.scrollIntoViewIfNeeded();
 await page.screenshot({path:path.join(root,'reports/cozy/governo-pesquisa-embutida-390.png')});
 const researchStarted=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='research');
 await researchAction.tap();
 const researchReply=await researchStarted;
 assert.equal(researchReply.status(),200,await researchReply.text());
 assert.equal((await researchReply.json()).state.resources.gold,newReign.state.resources.gold-200);
 await militaryOne.getByText('Pesquisa em andamento ou na fila.',{exact:true}).waitFor();
 assert(await militaryOne.getByText('Nível',{exact:true}).locator('..').getByText('0',{exact:true}).isVisible());
 await researchGrid.getByRole('button',{name:'Militar nível 1',exact:true}).getAttribute('aria-description')
   .then(value=>assert.equal(value,'Programada'));
 await nav().getByRole('button',{name:'Militar',exact:true}).tap();
 const militia=page.getByRole('article',{name:'Milícia',exact:true});
 await militia.getByRole('button',{name:'Recrutar 1 grupo de Milícia',exact:true}).waitFor();
 await militia.getByRole('button',{name:'Adicionar um grupo de Milícia',exact:true}).tap();
 await militia.getByText('Recrutar - 10',{exact:true}).waitFor();
 for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});
   assert(await militia.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
 }
 const recruiting=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='recruit');
 await militia.getByRole('button',{name:'Recrutar 2 grupos de Milícia',exact:true}).tap();
 const recruited=await recruiting;
 assert.equal(recruited.status(),200,await recruited.text());
 assert.equal(recruited.request().postDataJSON().action.amount,10);
 assert.equal((await recruited.json()).state.army.militia,newReign.state.army.militia+10);
 await nav().getByRole('button',{name:'Infra',exact:true}).tap();
 await page.getByRole('button',{name:'Ver cidade Capital',exact:true}).tap();
 await page.getByRole('tab',{name:'Decisões',exact:true}).tap();
 await page.locator('meter[aria-label="Satisfação da cidade"]').waitFor();
 await page.locator('meter[aria-label="Lealdade da cidade"]').waitFor();
 await page.getByRole('tab',{name:'Edifícios',exact:true}).tap();
 const buildings=page.getByRole('tabpanel',{name:'Edifícios',exact:true});
 assert.equal(await buildings.getByRole('button',{name:/^Ver edifício /}).count(),5);
 assert.equal(await buildings.getByRole('heading',{name:'Monumento',exact:true}).count(),0);
 for(const name of ['Fábrica','Quartel','Palácio','Praça','Templo'])await buildings.getByRole('button',{name:`Ver edifício ${name}`,exact:true}).waitFor();
 assert.equal(await buildings.getByRole('button',{name:/Planejar obras/}).count(),0);
 assert.equal(await page.getByLabel('Nível da cidade: 0 de 15',{exact:true}).count(),1);
 const evolve=buildings.getByRole('button',{name:'Evoluir Fábrica',exact:true});
 await evolve.waitFor();
 assert(await evolve.locator('[id$="-quick-upgrade-economy"]').getByText('Custo em materiais').count());
 let held=false, release;
 const gate=new Promise(resolve=>{release=resolve;});
 await page.route(buildingEndpoint,async route=>{
   if (route.request().method()==='POST' && route.request().postDataJSON()?.action?.type==='upgrade') {
     held=true;
     await gate;
   }
   await route.continue();
 });
 await page.setViewportSize({width:390,height:844});
 const oldToast = page.getByRole('button',{name:'Fechar confirmação',exact:true});
 if (await oldToast.isVisible()) await oldToast.tap();
 await page.screenshot({path:path.join(root,'reports/cozy/cidade-evoluir-direto-390.png')});
 const work=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().method()==='POST'&&reply.request().postDataJSON()?.action?.type==='upgrade');
 try {
   await evolve.tap();
   await buildings.getByText('Obra · 1',{exact:true}).waitFor();
   assert.equal(held,true);
   assert.equal(await page.getByRole('region',{name:'Fábrica',exact:true}).count(),0);
 } finally { release(); }
 const workReply=await work;
 await page.unroute(buildingEndpoint);
 assert.equal(workReply.status(),200,await workReply.text());
 const worked=await workReply.json();
 assert(worked.state.orders.some(order=>order.kind==='upgrade'&&order.sector==='economy'));
 await buildings.getByRole('button',{name:'Agendar Quartel',exact:true}).waitFor();
 await buildings.getByRole('button',{name:'Ver edifício Fábrica',exact:true}).tap();
 const factory=page.getByRole('region',{name:'Fábrica',exact:true});
 await factory.getByRole('region',{name:'Prévia da evolução',exact:true}).waitFor();
 for(const width of [320,390,430]){
   await page.setViewportSize({width,height:844});
   assert(await factory.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 assert.equal(worked.computed.nextHorde,null);
 const visible=structuredClone(worked.state);
 visible.explored=Array.from({length:81*81},(_,i)=>`${i%81-40},${Math.floor(i/81)-40}`);
 const ruin=E.getCozyTiles(visible,worked.shared,worked.world,worked.serverNow).find(tile=>tile.kind==='ruin'&&
   Math.abs(tile.q+tile.r)<=worked.computed.worldDiagonalLimit&&tile.exploreCost<=worked.state.resources.supplies);
 assert(ruin);
 const offer=loadCozyEngine('mini-missions').miniMissionOffer(worked.state,worked.world,Date.now());
 await factory.getByText(/Obra em andamento/).waitFor();
 await factory.getByRole('button',{name:'Fechar edifício',exact:true}).tap();
 await factory.waitFor({state:'hidden'});
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 await page.getByRole('region',{name:'Conselho',exact:true}).getByRole('button',{name:new RegExp(offer.title)}).tap();
 const mission=page.getByRole('dialog',{name:offer.title,exact:true});
 await mission.getByText(/(Chance alta|Arriscado) · (65|90)%/).waitFor();
 const refusal=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='mini_mission');
 await mission.getByRole('button',{name:'Recusar',exact:true}).tap();
 const refused=await refusal;
 assert.equal(refused.status(),200,await refused.text());
 assert.equal((await refused.json()).state.cities[0].life.contentment,68);
 const expedition=await buildingCommand({type:'explore',q:ruin.q,r:ruin.r});
 const arrival=expedition.state.orders.find(order=>order.kind==='explore');
 arrival.arrivesAt=Date.now()-100;
 expedition.state.settledAt=arrival.arrivesAt-100;
 const counselor=loadCozyEngine('catalog').COUNSELORS.find(person=>person.id===expedition.state.counselors[0]);
 (expedition.state.decisionInbox??={cities:{},affinity:{}}).affinity[counselor.id]=[false,false,false];
 await db.query('update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2',
   [JSON.stringify(expedition.state),expedition.state.playerId]);
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 const rescues=page.getByRole('region',{name:'Resgates',exact:true});
 const collectRescue=rescues.getByRole('button',{name:/^Recolher .* de ouro em /});
 const rescueRequest=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='council_claim_rescue');
 await collectRescue.tap();
 const collected=await rescueRequest;
 assert.equal(collected.status(),200,await collected.text());
 const credited=(await collected.json()).state;
 assert.equal(credited.councilRescues.length,0);
 assert(credited.resources.gold>expedition.state.resources.gold);
 const rescueReplay=await page.request.post(buildingEndpoint,{data:collected.request().postDataJSON()});
 assert.equal(rescueReplay.status(),200,await rescueReplay.text());
 assert.equal((await rescueReplay.json()).state.resources.gold,credited.resources.gold);
 await rescues.getByText('Nenhum resgate disponível.',{exact:true}).waitFor();
 const warning=page.getByRole('region',{name:`Relação com ${counselor.name}`,exact:true});
 await warning.getByText(`${counselor.name} pediu uma conversa`,{exact:true}).waitFor();
 await warning.getByRole('button',{name:`Conversar com ${counselor.name}`,exact:true}).tap();
 await warning.waitFor({state:'hidden'});
 await nav().getByRole('button',{name:'Infra',exact:true}).tap();
 await page.getByRole('button',{name:'Ver cidade Capital',exact:true}).tap();
 await page.getByRole('tab',{name:'Decisões',exact:true}).tap();
 await page.getByText('Ordens do rei',{exact:true}).tap();
 let orderPosts=0;
 page.on('request',request=>{if(request.url()===buildingEndpoint&&request.method()==='POST'&&request.postDataJSON()?.action?.type==='city_royal_order')orderPosts++;});
 await page.getByRole('button',{name:'Dar uma festa',exact:true}).tap();
 assert.equal(orderPosts,0);
 await page.getByRole('button',{name:'Satisfação: +12',exact:true}).waitFor();
 const ordered=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='city_royal_order');
 await page.getByRole('button',{name:'Confirmar ordem',exact:true}).tap();
 const orderReply=await ordered;
 assert.equal(orderReply.status(),200,await orderReply.text());
 const festive=(await orderReply.json()).state;
 assert.equal(festive.cities[0].life.contentment,80);
 await page.getByText('Festa na praça',{exact:true}).waitFor();
 assert.equal(orderPosts,1);
 const gift=festive.councilRescues.find(entry=>entry.reaction);
 assert(gift);
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 assert.equal(await rescues.getByText('Os mercadores agradeceram a festa',{exact:true}).count(),0);
 gift.reaction.availableAt=Date.now()-100;
 await db.query('update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2',
   [JSON.stringify(festive),festive.playerId]);
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 await rescues.getByText('Os mercadores agradeceram a festa',{exact:true}).waitFor();
 await rescues.getByRole('button',{name:/^Recolher 80 de ouro/}).tap();
 await rescues.getByText('Nenhum resgate disponível.',{exact:true}).waitFor();
 await nav().getByRole('button',{name:'Legado',exact:true}).tap();
 const book=page.getByRole('region',{name:'Capítulos do Livro do Reino',exact:true});
 await book.getByText('4 · Êxodo',{exact:true}).waitFor();
 await page.setViewportSize({width:320,height:844});
 const legacyTabs=page.getByRole('tablist',{name:'Conquistas',exact:true});
 assert(await legacyTabs.getByRole('tab').evaluateAll(tabs=>new Set(tabs.map(tab=>tab.getBoundingClientRect().top)).size===1));
 assert(await book.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
 await book.locator('li').filter({hasText:'Explore cinco pontos do mapa'}).getByText('+15',{exact:true}).waitFor();
 await book.locator('li[data-complete]').getByText('Dê uma festa numa cidade',{exact:true}).waitFor();
 await page.setViewportSize({width:390,height:844});
 await book.getByRole('button',{name:'Receber prêmio da meta: Dê uma festa numa cidade',exact:true}).scrollIntoViewIfNeeded();
 await page.screenshot({path:path.join(root,'reports/cozy/legado-livro-recompensas-390.png')});
 await book.getByRole('button',{name:'Receber prêmio da meta: Dê uma festa numa cidade',exact:true}).tap();
 await book.locator('li').filter({hasText:'Dê uma festa numa cidade'}).getByText('Recebido',{exact:true}).waitFor();
 await book.getByText('3 · Glória',{exact:true}).tap();
 await book.getByText('Erga um Monumento',{exact:true}).waitFor();
 await page.getByRole('tab',{name:'Vitória',exact:true}).tap();
 await page.getByText('O Portal Central abre no dia 23 da temporada (dia 91 de jogo).',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Ascender agora',exact:true}).count(),0);
 const latePayload=await (await page.request.get(buildingEndpoint)).json();
 const late=latePayload.state;
 const lowLoyalty=structuredClone(late);
 const concernedCity=lowLoyalty.cities[0];
 concernedCity.life.loyalty=40;
 concernedCity.life.lastDecisionDay=latePayload.computed.day;
 delete lowLoyalty.decisionInbox.cities[concernedCity.id];
 await db.query('update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2',
   [JSON.stringify(lowLoyalty),lowLoyalty.playerId]);
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Infra',exact:true}).tap();
 const cityAttention=page.getByRole('button',{name:'Ver cidade Capital',exact:true});
 assert.match(await cityAttention.getAttribute('aria-description'), /Lealdade baixa/);
 await cityAttention.tap();
 assert.equal(await page.getByRole('tab',{name:'Edifícios',exact:true}).getAttribute('aria-selected'),'true');
 await page.getByRole('tab',{name:'Decisões',exact:true}).tap();
 await page.locator('[aria-label="Acontecimentos da cidade"]').getByText('Petição dos moradores',{exact:true}).waitFor();
 await page.getByRole('heading',{name:'Decisão registrada',exact:true}).waitFor();
 console.log('PASS Infrastructure opens a city with low loyalty even when no decision is pending.');
 const riskState=structuredClone(late);
 riskState.resources.supplies=500;
 const riskCity=riskState.cities[0];
 const {day,dayMs}=latePayload.computed;
 const offset=[...riskCity.id].reduce((sum,char)=>sum+char.charCodeAt(0),0);
 const caravanDay=day+(3-(day+offset)%5+5)%5;
 riskCity.life={...riskCity.life,loyalty:70,royalOrders:{},lastDecisionDay:null};
 const caravanStart=new Date(latePayload.serverNow-(caravanDay-0.9)*dayMs).toISOString();
 await db.query("update worlds set starts_at=$1,runtime_anchor_started_at=$1 where id=$2",[caravanStart,latePayload.world.id]);
 await db.query('update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2',
   [JSON.stringify(riskState),riskState.playerId]);
 const riskPayload=await (await page.request.get(buildingEndpoint)).json();
 const caravan=riskPayload.computed.cityLife[riskCity.id].decision;
 assert.match(caravan?.id??'',/:caravan$/);
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Infra',exact:true}).tap();
 await page.getByRole('button',{name:'Ver cidade Capital',exact:true}).tap();
 await page.getByRole('tab',{name:'Decisões',exact:true}).tap();
 const riskCard=page.getByRole('article',{name:'Decisão local da cidade',exact:true});
 await riskCard.getByText('Peso médio',{exact:true}).waitFor();
 await riskCard.getByText('65% de sucesso',{exact:true}).waitFor();
 await riskCard.getByText('Custo em qualquer resultado',{exact:true}).waitFor();
 await riskCard.getByRole('button',{name:'Ouro: +20',exact:true}).waitFor();
 await riskCard.getByRole('button',{name:'Satisfação nesta cidade: -3',exact:true}).waitFor();
 await page.setViewportSize({width:320,height:844});
 assert(await riskCard.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
 const venture=riskCard.getByRole('button',{name:'Escolher: Arriscar a rota longa',exact:true});
 await venture.tap();
 assert.equal(await venture.getAttribute('aria-pressed'),'true');
 const riskResponse=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='city_decision');
 await riskCard.getByRole('button',{name:'Confirmar decisão',exact:true}).tap();
 const riskReply=await riskResponse;
 assert.equal(riskReply.status(),200,await riskReply.text());
 const riskResult=await riskReply.json();
 const resolution=riskResult.state.reports.find(report=>report.cityDecision?.id===caravan.id);
 assert.equal(resolution.cityDecision.optionId,'venture');
 const resultMessage=riskCard.getByRole('status',{name:'Resultado da decisão local',exact:true});
 await resultMessage.getByText(resolution.cityDecision.succeeded?'O plano deu certo':'O plano falhou',{exact:true}).waitFor();
 assert.equal(riskResult.state.resources.gold,riskState.resources.gold+(resolution.cityDecision.succeeded?20:0));
 await page.setViewportSize({width:390,height:844});
 console.log('PASS local risk shows weight, cost, both outcomes and the immediate server result on mobile.');
 late.cities=Array.from({length:10},(_,index)=>({...late.cities[0],id:`rite-city-${index}`,q:index+1,r:20,capital:index===0,
   sectors:{administration:3,economy:3,society:3,recruitment:3,defense:3}}));
 late.heroes=Array.from({length:10},(_,index)=>({id:`rite-hero-${index}`,name:`Herói ${index+1}`,role:'administrator',
   cityId:index===0?late.cities[0].id:null}));
 late.cities[0].heroId=late.heroes[0].id;
 late.research={economy:3,military:3,exploration:3,fortification:0};
 late.progression.council.merit=450;
 late.army.machinery=5000;
 late.orders=[];
 late.kingdomBook.completed={...late.kingdomBook.completed,missions:true,loyalty:true};
 await db.query("update worlds set starts_at=now()-interval '23 days',runtime_anchor_started_at=now()-interval '23 days',ends_at=now()+interval '7 days' where id=$1",[latePayload.world.id]);
 const saveRiteFixture=state=>db.query('update kw_cozy_player_states set state_json=$1::jsonb,revision=revision+1 where world_player_id=$2',[JSON.stringify(state),state.playerId]);
 await saveRiteFixture(late);
 const eligible=await (await page.request.get(buildingEndpoint)).json();
 assert(eligible.computed.canEnterPortal,JSON.stringify({
   day:eligible.computed.day,portalOpen:eligible.computed.portalOpen,
   influence:eligible.computed.influence.total,crossed:eligible.state.portalCrossedAt,
 }));
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Legado',exact:true}).tap();
 await book.getByText('2 · Crescimento',{exact:true}).tap();
 await book.getByRole('button',{name:'Receber prêmio de Crescimento',exact:true}).tap();
 await book.getByText('Prêmio recebido',{exact:true}).waitFor();
 await page.getByRole('tab',{name:'Vitória',exact:true}).tap();
 const routes=page.getByRole('region',{name:'Escolher rito da Travessia',exact:true});
 await routes.waitFor();
 assert.equal(await routes.getByRole('button').count(),3);
 await routes.getByRole('button',{name:/Rei próspero/}).tap();
 const riteCard=page.getByRole('region',{name:'Etapa do rito da Travessia',exact:true});
 await riteCard.getByRole('heading',{name:'A lista da caravana',exact:true}).waitFor();
 await riteCard.getByText(/% de sucesso/).first().waitFor();
 assert(await riteCard.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
 const commitChoice=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='portal_rite_choose');
 await riteCard.getByRole('button',{name:/Conferir o estoque/}).tap();
 const chosen=await commitChoice;
 assert.equal(chosen.status(),200,await chosen.text());
 await riteCard.getByText(/^Relato em /).waitFor();
 const staged=(await chosen.json()).state;
 staged.portalRite.readyAt=Date.now()-150;
 staged.settledAt=staged.portalRite.readyAt-100;
 await saveRiteFixture(staged);
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 await riteCard.getByText('Herói 1',{exact:true}).waitFor();
 const ready=(await (await page.request.get(buildingEndpoint)).json()).state;
 ready.portalRite={...ready.portalRite,status:'complete',step:3};
 await saveRiteFixture(ready);
 await page.reload({waitUntil:'networkidle'});
 await nav().getByRole('button',{name:'Sociedade',exact:true}).tap();
 await riteCard.getByRole('button',{name:'Ver Portal',exact:true}).tap();
 const confirmCrossing=page.waitForResponse(reply=>reply.url()===buildingEndpoint&&reply.request().postDataJSON()?.action?.type==='portal');
 await page.getByRole('button',{name:'Atravessar como O Próspero',exact:true}).tap();
 const crossing=await confirmCrossing;
 assert.equal(crossing.status(),200,await crossing.text());
 assert.equal((await crossing.json()).state.portalPath,'prosperous');
 await page.getByText('O Selo de Vitória é seu.',{exact:true}).waitFor();
 console.log('PASS mobile smart decisions: real v3 SQL/API, local/council resource exchanges, gold/material/supply PNGs, tap-to-explain, selection without spending, explicit confirmation, risk cost/failure inspection and 320/390/430 layout.');
 console.log('PASS new city buildings through real SQL/API: protected old worlds, five buildings, separate satisfaction and loyalty, preview and confirmed factory work.');
 console.log('PASS royal order preview, a single confirmation, persistent effects and accessible Kingdom Book chapters.');
 const collection=await page.request.get(base+'/api/me/collection');
 assert.equal(collection.status(),200,await collection.text());
 const inventory=(await collection.json()).inventory;
 for(const id of ['crest-book-harvest','crest-rite-prosperous'])assert.equal(inventory.filter(item=>item.id===id).length,1);
 await db.exec(crestMigration);
 const inventoryReplay=(await (await page.request.get(base+'/api/me/collection')).json()).inventory;
 for(const id of ['crest-book-harvest','crest-rite-prosperous'])assert.equal(inventoryReplay.filter(item=>item.id===id).length,1);
 console.log('PASS Book claims and Portal cosmetics: mission payout, chapter claim and two permanent crests, with idempotent SQL backfill.');

 for(const mode of ['normal','express']){
   await context.addCookies([{name:'kw_dev_auth',value:`${mode}-calendar-ui`,url:base}]);
   const created=await page.request.post(base+'/api/worlds/create',{data:{name:`Calendário ${mode}`,mode}});
   assert.equal(created.status(),200,await created.text());
   const {world:calendarWorld}=await created.json();
   const calendarEndpoint=base+`/api/worlds/${calendarWorld.slug}/cozy`;
   let calendar;
   for(const action of [{type:'start_world'},{type:'king_choose',profileId:'builder',nickname:'Builder'}]){
     const response=await page.request.post(calendarEndpoint,{data:{requestId:crypto.randomUUID(),action}});
     assert.equal(response.status(),200,await response.text());
     calendar=await response.json();
   }
   await context.addInitScript(id=>{
     for(const screen of ['crown','map','achievements'])localStorage.setItem(`kw-screen-help:v1:${screen}:${id}`,'seen');
   },calendar.state.playerId);
   await page.setViewportSize({width:320,height:844});
   await page.goto(base+`/world/${calendarWorld.slug}/intelligence`,{waitUntil:'networkidle'});
   const realmMenu=page.getByRole('button',{name:'Menu do reino',exact:true});
   const express=mode==='express';
   assert.equal(await realmMenu.textContent(),"Mundo");
   const today=page.getByRole('region',{name:'Hoje no reino',exact:true});
   await today.waitFor();
   assert(await today.getByRole('button').count()<=3);
   await realmMenu.tap();
   const menu=page.getByRole('region',{name:'Seu mundo',exact:true});
   if (express) await menu.getByText('Expresso · 30 dias',{exact:true}).waitFor();
   await menu.getByText(`Dia 1 de ${express?30:120} · Primavera · Consolidação`,{exact:true}).waitFor();
   await menu.getByRole('button',{name:'Voltar',exact:true}).tap();
   if(express){
     await nav().getByRole('button',{name:'Legado',exact:true}).tap();
     await page.getByRole('tab',{name:'Vitória',exact:true}).tap();
     await page.getByText('O Portal Central abre no dia 23 da temporada (dia 91 de jogo).',{exact:true}).waitFor();
     await nav().getByRole('button',{name:'Reino',exact:true}).tap();
   }
   await shortcuts.getByRole('button',{name:'Mapa',exact:true}).tap();
   await map.getByText('Primavera · Consolidação',{exact:true}).waitFor();
   const mapToolbar=map.locator('header').first();
   assert(await mapToolbar.evaluate(element=>element.scrollWidth<=element.clientWidth+1));
   const {dayMs,durationDays}=calendar.computed;
   const starts=Date.now()-90*dayMs-60*60*1000;
   await db.query('update worlds set starts_at=$1,runtime_anchor_started_at=$1,phase_2_starts_at=$2,ends_at=$3 where id=$4',
     [starts,starts+20*dayMs,starts+durationDays*dayMs].map(time=>new Date(time).toISOString()).concat(calendar.world.id));
   await page.reload({waitUntil:'networkidle'});
   await realmMenu.tap();
   await menu.getByText(`Dia ${express?'23 de 30':'91 de 120'} · Inverno · Êxodo`,{exact:true}).waitFor();
   await menu.getByRole('button',{name:'Voltar',exact:true}).tap();
   await shortcuts.getByRole('button',{name:'Mapa',exact:true}).tap();
   await map.getByText('Inverno · Êxodo',{exact:true}).waitFor();
   console.log(`PASS ${mode} calendar shows the same opening season and Exodus in the world menu and map at 320 px.`);
 }
}catch(error){console.error(log);throw error;}finally{if(browser)await browser.close();server.kill();await rest.close();await db.close();}
