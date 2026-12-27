import {prepareExpansion} from "./lib/expansion-fixture.mjs";
import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {outputFiles:[out]}=await build({stdin:{contents:['campaign','cities','foundation','valley','valeEconomy','cityType','progression','quickConstruction','sharedValleyReign','sharedValleyGeography','army'].map(n=>'export * from "./native-app/prototype/'+n+'";').join('\n'),resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const g=await import('data:text/javascript;base64,'+Buffer.from(out.text).toString('base64'));

const now=Date.UTC(2026,11,28),initial=g.openEconomy(now,{version:2,seed:'trilha-vocacoes'}),fresh=g.foundationQuote(initial.campaign,g.realmEconomy({...initial,places:g.campaignPlaces([])}));
assert.equal(fresh.available,false);assert.deepEqual(fresh.cost,{food:80,materials:120,gold:60});assert.equal(g.progressionTrail(initial.campaign,g.realmEconomy({...initial,places:g.campaignPlaces([])}))[0].goals[0].id,'council');
assert.equal(g.applyEconomyIntent(initial,{type:'found',x:17,y:42,name:'Aurora'},now).error,'foundation_unprepared');
const cp=prepareExpansion(initial),economy=g.realmEconomy({...cp,places:g.campaignPlaces([])}),quote=g.foundationQuote(cp.campaign,economy);
assert.equal(cp.campaign.rank,'rustic');assert.equal(quote.available,true,JSON.stringify(quote.checks));
for(const check of quote.checks)assert.equal(check.ready,true,check.id);
const poor=structuredClone(cp);poor.campaign.stock.gold=quote.cost.gold;assert.equal(g.foundationQuote(poor.campaign,economy).available,false,'keep reserve in addition to caravan cost');
assert.deepEqual(g.foundationCostFor(4),{food:140,materials:225,gold:120});
const transferred=g.foundationResidents(cp.campaign,'cidade-1-1');assert.equal(transferred.capital.population,9);assert.equal(transferred['cidade-1-1'].population,3);assert.equal(transferred.capital.population+transferred['cidade-1-1'].population,12);
const capital=g.campaignPlaces([])[0],city={...capital,id:'cidade-1-1',specialty:'celeiro'};
assert.equal(g.districtLimit(city,g.districtFor('crop')),12);assert.equal(g.districtLimit({...city,specialty:'metropole'},g.districtFor('crop')),4);
assert.equal(g.districtLimit({...city,specialty:'metropole'},g.districtFor('house')),16);
const homes=Array.from({length:8},(_,i)=>({x:capital.center.x+i%2,y:capital.center.y,kind:i%2?'house':'townhouse',facing:0}));
assert.ok(g.cityBuildingError({...city,specialty:'celeiro'},'noblehouse',homes));assert.equal(g.cityBuildingError({...city,specialty:'metropole'},'noblehouse',homes),'');
assert.equal(g.cityBuildingError(city,'well',[]),'');
const geo=g.sharedValleyGeography('progression-test'),map=g.sharedEconomyMap(geo,1),shared=g.openSharedReign(geo,1,now);
assert.equal(g.applySharedIntent(shared,{type:'found',x:0,y:0,name:'Too soon'},now,map).error,'foundation_unprepared');
const ready=prepareExpansion(shared,map),sites=geo.seatsFor(1,map.places(ready));let found;
for(const site of sites){const r=g.applySharedIntent(ready,{type:'found',...site,name:'Cedral',specialty:'celeiro'},now,map);if(!r.error){found=r.checkpoint;break}}
assert.ok(found,'prepared rustic realm can found shared city');assert.equal(found.campaign.residents.capital.population,9);assert.equal(found.campaign.stock.materials,ready.campaign.stock.materials-120);assert.equal(found.campaign.foundations[0].specialty,'celeiro');
assert.equal(g.foundationQuote(found.campaign,g.realmEconomy({...found,places:map.places(found),mapRules:map.rules})).available,false,'care for new colony before next expansion');
const farm=map.places(found).at(-1),over=structuredClone(found);
for(let i=0;i<12;i++)over.pieces.push({x:farm.center.x,y:farm.center.y,kind:'crop',facing:0});
const blocked=g.applySharedIntent(over,{type:'build',x:farm.center.x+3,y:farm.center.y,kind:'crop',facing:0},now,map);
assert.match(blocked.error,/limite de 12/);assert.deepEqual(blocked.checkpoint.campaign.stock,over.campaign.stock);
assert.equal(g.armyCapacity(30,true,'posto_avancado'),12);assert.equal(g.armyCapacity(30,true,'celeiro'),8);assert.equal(g.armyCapacity(12,true,'posto_avancado'),4);
const starterEconomy=g.realmEconomy({...initial,places:g.campaignPlaces([])}),starterGoals=g.progressionTrail(initial.campaign,starterEconomy)[0].goals;
const openingSuggestions=g.trailSuggestions(initial.campaign,starterEconomy,starterGoals);
assert.equal(openingSuggestions[0].id,'story-river');assert.equal(openingSuggestions.filter(g=>g.action==='council').length,1);
const hungryEconomy=starterEconomy.map(t=>({...t,food:0}));assert.equal(g.trailSuggestions(initial.campaign,hungryEconomy,starterGoals)[0].id,'care-food');
assert.equal(g.trailSuggestions(initial.campaign,starterEconomy.map(t=>({...t,connected:false})),starterGoals)[0].id,'care-route');
const crowdedEconomy=starterEconomy.map(t=>({...t,housing:8}));assert.ok(g.trailSuggestions(initial.campaign,crowdedEconomy,starterGoals).some(g=>g.id==='care-homes'));
const bigReserve=structuredClone(cp.campaign);bigReserve.reserve.food=100;
const storage=g.foundationQuote(bigReserve,economy).checks.find(c=>c.id==='storage');assert.equal(storage.ready,false);assert.equal(storage.building,'granary');
// A saved city may predate the quotas: it keeps its works, upgrades and layout freedom.
const oldTown=structuredClone(found),oldCity=map.places(oldTown).at(-1),homesDistrict=g.districtFor('house');
while(g.districtUsage(oldCity,homesDistrict,oldTown.pieces)<9){
 const home=g.findQuickConstruction({city:oldCity,kind:'house',pieces:oldTown.pieces,places:map.places(oldTown),roads:oldTown.roads,create:(x,y,turn)=>({x,y,kind:'house',facing:turn%2,stage:'rustic'}),validate:p=>!map.placement(p,oldTown.pieces,map.places(oldTown))});assert.ok(home);oldTown.pieces.push(home);
}
const oldHome=oldTown.pieces.filter(p=>g.districtUsage(oldCity,homesDistrict,[p])>0).at(-1),others=oldTown.pieces.filter(p=>p!==oldHome);
const target=g.findQuickConstruction({city:oldCity,kind:'house',pieces:others,places:map.places(oldTown),roads:oldTown.roads,create:(x,y,turn)=>({...oldHome,x,y,facing:turn%2}),validate:p=>(p.x!==oldHome.x||p.y!==oldHome.y)&&!map.placement(p,others,map.places(oldTown))});assert.ok(target);
const moved=g.applySharedIntent(oldTown,{type:'move',kind:'house',x:oldHome.x,y:oldHome.y,to:target,facing:target.facing},now,map);assert.equal(moved.error,undefined);assert.equal(moved.checkpoint.pieces.length,oldTown.pieces.length);
const added=g.applySharedIntent(oldTown,{type:'build',kind:'house',x:target.x,y:target.y,facing:0},now,map);assert.match(added.error,/limite de 8/);
const upgraded=g.applySharedIntent(oldTown,{type:'stage',kind:'house',x:oldHome.x,y:oldHome.y,stage:'developed'},now,map);assert.equal(upgraded.error,undefined);assert.equal(upgraded.checkpoint.pieces.length,oldTown.pieces.length);
const outpost=structuredClone(found);outpost.campaign.foundations[0].specialty='posto_avancado';outpost.campaign.rank='noble';const postCity=map.places(outpost).at(-1);outpost.campaign.residents[postCity.id].population=30;
const barrack=g.findQuickConstruction({city:postCity,kind:'barracks',pieces:outpost.pieces,places:map.places(outpost),roads:outpost.roads,create:(x,y,turn)=>({x,y,kind:'barracks',facing:turn%2}),validate:p=>!map.placement(p,outpost.pieces,map.places(outpost))});assert.ok(barrack);outpost.pieces.push(barrack);
const firstEight=g.applySharedIntent(outpost,{type:'army',city:postCity.id,order:'recruit',count:8},now,map);assert.equal(firstEight.error,undefined);
const twelve=g.applySharedIntent(firstEight.checkpoint,{type:'army',city:postCity.id,order:'recruit',count:4},now,map);assert.equal(twelve.error,undefined);assert.equal(twelve.checkpoint.campaign.army[postCity.id].soldiers,12);
assert.equal(g.readArmy(JSON.parse(JSON.stringify(twelve.checkpoint.campaign.army)),map.places(twelve.checkpoint).map(c=>c.id))[postCity.id].soldiers,12,'12 soldiers survive save normalization');
assert.deepEqual(g.readArmy({capital:{soldiers:13,trained:0}},['capital']),{});
const result={pass:true,checks:['no instant expansion','rustic expansion without prosperity gate','growing resource cost and reserve','population moves rather than spawns','shared foundation same rules','family quotas and basic services','goal cards derive from game state','food and broken roads outrank expansion','story shown once with current context','capacity bottleneck explains storage building','old over-quota cities keep works, movement and upgrades','12 soldiers recruited in outpost survive save reload']};await mkdir('reports/kw-trilha',{recursive:true});await writeFile('reports/kw-trilha/rules.json',JSON.stringify(result,null,2));console.log(result);
