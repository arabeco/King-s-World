import assert from 'node:assert/strict';
import {loadCozyEngine} from './lib/load-cozy-engine.mjs';
const E=loadCozyEngine(),START=1800000000000,DAY=86400000;
const base={id:'calendar',name:'Calendar',mode:'express',status:'running',startsAt:START,influenceVersion:2};
const setup=w=>E.settleCozyState(E.createCozyState(w,'p','p',START),E.createCozyShared(w),w,START);
const modern={...base,economyVersion:2,speedMultiplier:1},old=setup(base),x=setup(modern),c=E.getCozyComputed(x.state,x.shared,modern,START),o=E.getCozyComputed(old.state,old.shared,base,START);
assert.equal(c.dayMs,DAY);assert.equal(c.durationDays,30);assert.equal(c.realDurationDays,30);assert.equal(o.dayMs,DAY/4);assert.equal(o.durationDays,120);assert.equal(o.realDurationDays,30);
assert.equal(c.productionPerDay.materials,o.productionPerDay.materials*4);assert.equal(c.researchCosts.economy,o.researchCosts.economy/4);assert.equal(c.heroCost,150);assert.equal(o.heroCost,200);
assert.equal(c.nextHorde.day,5);const arrived=E.settleCozyState(x.state,x.shared,modern,START+DAY);assert.equal(E.getCozyComputed(arrived.state,arrived.shared,modern,START+DAY).day,2);
const endpoint=E.settleCozyState(x.state,x.shared,modern,START+30*DAY);assert.deepEqual(endpoint.state.hordesResolved,[5,10,15,20,25,28]);assert.equal(endpoint.state.finalizedAt,START+30*DAY);
assert.equal(E.nextCityDayAt(endpoint.state,modern),null);assert.deepEqual(E.settleCozyState(endpoint.state,endpoint.shared,modern,START+31*DAY),endpoint);
console.log('PASS economic Express: 30 real days, real clock, prices/production, six waves and exact ending; legacy unchanged');

for(const [day,phase] of [[5,'Consolidação'],[6,'Expansão'],[16,'Fortificação'],[23,'Apogeu']])assert.equal(E.getCozyComputed(x.state,x.shared,modern,START+(day-1)*DAY).phase,phase);
console.log('PASS: narrative phases span all 30 days without altering legacy thresholds');

const classic={...base,mode:'classic',economyVersion:3,cityBuildings:true};
const realm=setup(classic);
const {portalOpeningLabel,seasonDisplay,seasonPhaseLabel}=loadCozyEngine('season-display');
for(const [day,label,open] of [
 [1,'Primavera · Consolidação',false],[20,'Primavera · Consolidação',false],
 [21,'Verão · Expansão',false],[60,'Verão · Expansão',false],
 [61,'Outono · Fortificação',false],[90,'Outono · Fortificação',false],
 [91,'Inverno · Êxodo',true],[120,'Inverno · Êxodo',true],
]){
 const computed=E.getCozyComputed(realm.state,realm.shared,classic,START+(day-1)*DAY);
 assert.equal(computed.day,day);
 assert.equal(computed.dayMs,DAY);
 assert.equal(computed.endsAt,START+120*DAY);
 assert.equal(seasonPhaseLabel(classic,computed),label);
 assert.equal(computed.portalOpen,open);
 assert.equal(computed.canEnterPortal,false);
}
for(const at of [START-1,START+120*DAY]){
 const computed=E.getCozyComputed(realm.state,realm.shared,classic,at);
 assert.equal(seasonPhaseLabel(classic,computed),null);
 assert.equal(computed.portalOpen,false);
}
assert.equal(seasonPhaseLabel({...classic,persistent:true},{phase:'Consolidação'}),null);
assert.equal(seasonPhaseLabel({...classic,cityBuildings:false},{phase:'Consolidação'}),null);
console.log('PASS classic seasons: all boundaries, shared labels, 24-hour days and Portal window independently of eligibility.');

const express={...classic,mode:'express'};
const expedited=setup(express);
const at=time=>E.getCozyComputed(expedited.state,expedited.shared,express,time);
const opening=START+90*DAY/4;
const end=START+30*DAY;
assert.equal(at(START).dayMs,DAY/4);
assert.equal(at(START).endsAt,end);
assert.equal(at(opening-1).day,90);
assert.equal(at(opening-1).portalOpen,false);
assert.equal(seasonPhaseLabel(express,at(opening-1)),'Outono · Fortificação');
assert.equal(at(opening).day,91);
assert.equal(at(opening).portalOpen,true);
assert.equal(seasonPhaseLabel(express,at(opening)),'Inverno · Êxodo');
assert.deepEqual(seasonDisplay(91,at(opening).durationDays,at(opening).realDurationDays),{day:23,duration:30});
assert.equal(portalOpeningLabel(express,at(opening-1)),'O Portal Central abre no dia 23 da temporada (dia 91 de jogo).');
assert.equal(end-opening,7.5*DAY);
assert.equal(at(end-1).portalOpen,true);
assert.equal(at(end).readOnly,true);
assert.equal(at(end).portalOpen,false);
console.log('PASS new Express season: six-hour game days, 30 real days and the exact Exodus window.');
