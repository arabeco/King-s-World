import assert from 'node:assert/strict';
import {loadCozyEngine} from './lib/load-cozy-engine.mjs';
const E=loadCozyEngine(),at=1800000000000,world={id:'recruit-quantity',name:'Recruitment',mode:'express',economyVersion:2,influenceVersion:2,status:'running',startsAt:at};
const initial=E.settleCozyState(E.createCozyState(world,'p','King',at),E.createCozyShared(world),world,at);
const computed=E.getCozyComputed(initial.state,initial.shared,world,at),cost=computed.troopCosts.militia;
const recruit=amount=>E.applyCozyAction(initial.state,initial.shared,world,{type:'recruit',troop:'militia',amount},at);
for(const amount of [1,2,3,5,7]){
 const result=recruit(amount);assert.equal(result.state.army.militia-initial.state.army.militia,amount);assert.equal(initial.state.resources.materials-result.state.resources.materials,amount*cost);
}
for(const amount of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'2',null,{},1000000])assert.throws(()=>recruit(amount));
assert.equal(initial.state.army.militia,25,'Rejected requests never mutate caller state');
const full=recruit('max'),expected=Math.min(computed.armyCapacity-initial.state.army.militia,Math.floor(initial.state.resources.materials/cost));assert.equal(full.state.army.militia,initial.state.army.militia+expected);assert.equal(initial.state.resources.materials-full.state.resources.materials,expected*cost);
const poor=structuredClone(initial);poor.state.resources.materials=cost*2;assert.throws(()=>E.applyCozyAction(poor.state,poor.shared,world,{type:'recruit',troop:'militia',amount:3},at));assert.equal(poor.state.resources.materials,cost*2);
console.log('PASS recruitment: exact quantities 1/2/3/5/7, exact costs, integer validation, resource/capacity bounds, max and immutable failure');

const grouped={...world,economyVersion:3,cityBuildings:true};
const saved=E.settleCozyState(E.createCozyState(grouped,'p','King',at),E.createCozyShared(grouped),grouped,at);
const figures=E.getCozyComputed(saved.state,saved.shared,grouped,at);
const unitCost=figures.troopCosts.militia;
const buy=(state,amount)=>E.applyCozyAction(state,saved.shared,grouped,{type:'recruit',troop:'militia',amount},at);
const {projectRecruitment,hordeRecruitment,recruitPreview}=loadCozyEngine('recruit-preview');
for(const size of [5,10]){
 const paid=buy(saved.state,size);
 assert.equal(paid.state.army.militia,25+size);
 assert.equal(paid.state.resources.materials,saved.state.resources.materials-size*unitCost);
}
for(const size of [1,4,6,9])assert.throws(()=>buy(saved.state,size),/grupos de 5/);
for(const [militia,materials] of [[25,13],[188,80],[197,80],[25,4]]){
 const state={...saved.state,army:{...saved.state.army,militia},resources:{...saved.state.resources,materials:materials*unitCost}};
 const data={state,shared:saved.shared,computed:E.getCozyComputed(state,saved.shared,grouped,at),world:grouped,serverNow:at};
 const available=Math.min(200-militia,materials),units=available-available%5;
 const estimate=projectRecruitment(data,'militia','max');
 assert.equal(estimate.state.army.militia,militia+units);
 assert.equal(projectRecruitment(data,'militia',1),data);
 if(units){
  const paid=buy(state,'max');
  assert.deepEqual(estimate.state.army,paid.state.army);
  assert.equal(estimate.state.resources.materials,paid.state.resources.materials);
  const target=recruitPreview(data,'militia',6,at).defense;
  const withThreat={...data,computed:{...data.computed,nextHorde:{power:target,supportPower:0}}};
  assert.equal(hordeRecruitment(withThreat,'militia',units,at),10);
 }else assert.throws(()=>buy(state,'max'));
}
console.log('PASS company recruitment: five soldiers, exact cost, whole-group maximum and matching preview');
