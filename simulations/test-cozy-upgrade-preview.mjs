import assert from 'node:assert/strict';
import {loadCozyEngine} from './lib/load-cozy-engine.mjs';
const E=loadCozyEngine(),{cityUpgradePreview,cityUpgradeReadout}=loadCozyEngine('upgrade-preview'),now=1800000000000;
let checks=0;
for(const cityBuildings of [false,true])for(const mode of ['classic','express'])for(const integrity of [0,55,100])for(const rank of [false,true]){
 const world={id:'preview-'+mode,mode,economyVersion:cityBuildings?3:2,influenceVersion:2,status:'running',startsAt:now,...(cityBuildings?{cityBuildings}: {})};
 const state=E.createCozyState(world,'player','Player',now),shared=E.createCozyShared(world);
 state.research={economy:3,military:2,exploration:1,fortification:4};state.army.militia=200;
 const level=cityBuildings?1:3;
 const city=state.cities[0];city.sectors={administration:level,economy:level,society:level,recruitment:level,defense:level};city.integrity=integrity;
 city.life={contentment:70,lastDecisionDay:null,productionEffect:{bonus:5,endsAt:now+1000}};
 const second={...structuredClone(city),id:'colony',capital:false,cityClass:'bastiao',sectors:{...city.sectors,economy:rank?level-1:level+1}};state.cities.push(second);
 for(const [target,role] of [[city,rank?'engineer':'administrator'],[second,'general']]){
  target.heroId=`hero-${role}`;
  state.heroes.push({id:target.heroId,name:role,role,cityId:target.id});
 }
 for(const target of state.cities)for(const sector of Object.keys(target.sectors)){
  const computed=E.getCozyComputed(state,shared,world,now),input=structuredClone(state),preview=cityUpgradePreview({state,computed},target.id,sector);
  assert(preview);assert.deepEqual(state,input,'A preview cannot mutate game state');
  const next=structuredClone(state);next.cities.find(c=>c.id===target.id).sectors[sector]++;
  const expected=E.getCozyComputed(next,shared,world,now);
  assert.equal(preview.influenceAfter,expected.influence.total,`${mode} ${integrity} ${rank} ${target.id} ${sector}`);
  for(const metric of preview.metrics){
   const actual=metric.key==='materials'?expected.cityLife[target.id].production.materials:metric.key==='supplies'?expected.cityLife[target.id].production.supplies:metric.key==='capacity'?expected.armyCapacity:metric.key==='walls'?expected.fortificationPower:null;
   if(actual!==null)assert(Math.abs(actual-metric.after)<1e-7);
  }
  checks++;
 }
 const current={state,computed:E.getCozyComputed(state,shared,world,now)};
 const visible=cityUpgradeReadout(current,city.id,"economy",level+1);
 const queued=cityUpgradePreview(current,city.id,"economy",level+1);
 assert.equal(visible.metrics[0].before,current.computed.cityLife[city.id].production.materials);
 assert.equal(visible.metrics[0].after,queued.metrics[0].after);
 assert.equal(visible.influenceBefore,current.computed.influence.total);
 city.sectors.defense=cityBuildings?3:10;
 const capped={state,computed:E.getCozyComputed(state,shared,world,now)};
 assert.equal(cityUpgradePreview(capped,city.id,'defense'),null);
 const cappedReadout=cityUpgradeReadout(capped,city.id,'defense',city.sectors.defense);
 assert(Number.isFinite(cappedReadout.metrics[0].before));
 assert.equal(cappedReadout.metrics[0].after,undefined);
}
{
 const world={id:'buildings',mode:'classic',economyVersion:3,influenceVersion:2,status:'running',startsAt:now,cityBuildings:true,persistent:true};
 const state=E.createCozyState(world,'builder','Builder',now),shared=E.createCozyShared(world);
 const city=state.cities[0],upgrade={type:'upgrade',cityId:city.id,sector:'economy'};
 city.sectors={administration:3,economy:2,society:3,recruitment:3,defense:3};
 state.resources.materials=20000;
 assert.throws(()=>E.applyCozyAction(state,shared,world,{type:'wonder',cityId:city.id},now),/cinco prédios/);
 assert.throws(()=>E.applyCozyAction(state,shared,world,{...upgrade,type:'plan_upgrade',steps:2},now),/nível máximo/);
 assert.throws(()=>E.applyCozyAction(state,shared,world,{type:'plan_city_works',cityId:city.id,works:[{sector:'defense',level:3}]},now),/fila mudou/);
 const queued=E.applyCozyAction(state,shared,world,upgrade,now);
 const arrival=queued.state.orders.find(o=>o.kind==='upgrade').arrivesAt;
 const settled=E.settleCozyState(queued.state,queued.shared,world,arrival);
 assert.equal(settled.state.cities[0].sectors.economy,3);
 assert.throws(()=>E.applyCozyAction(settled.state,settled.shared,world,upgrade,arrival),/nível 3/);
 const monument=E.applyCozyAction(settled.state,settled.shared,world,{type:'wonder',cityId:city.id},arrival);
 assert.equal(monument.state.cities[0].wonder,true);
 assert.throws(()=>E.applyCozyAction(monument.state,monument.shared,world,{type:'wonder',cityId:city.id},arrival),/só pode/);
}
const world={id:'first-session',mode:'express',economyVersion:2,influenceVersion:2,status:'running',startsAt:now};
let state=E.createCozyState(world,'first','First',now),shared=E.createCozyShared(world);
for(const action of [{type:'upgrade',cityId:state.cities[0].id,sector:'administration'},{type:'hire',role:'engineer'},{type:'research',research:'economy'},{type:'recruit',troop:'militia',amount:5}])({state,shared}=E.applyCozyAction(state,shared,world,action,now));
const decision=E.getCozyComputed(state,shared,world,now).decree;
({state,shared}=E.applyCozyAction(state,shared,world,{type:'decree',decreeId:decision.id,optionId:'care'},now));
const tile=E.getCozyTiles(state,shared,world,now).find(t=>t.ownerId!==state.playerId&&t.exploreCost>0&&t.exploreCost<=state.resources.supplies);
assert(tile);({state,shared}=E.applyCozyAction(state,shared,world,{type:'explore',q:tile.q,r:tile.r},now));
assert(state.orders.some(o=>o.kind==='explore'));assert(state.orders.some(o=>o.kind==='upgrade'));assert(state.orders.some(o=>o.kind==='research'));assert.equal(state.heroes.length,1);assert.equal(state.decreesSigned.length,1);
console.log(`PASS ${checks} upgrade previews match actual engine results across both economies, hero assignments, damaged cities, level caps and infrastructure reordering; a first Express session affords building, hero, research, troops, decree and exploration.`);
