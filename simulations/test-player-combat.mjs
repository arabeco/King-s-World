import assert from 'node:assert/strict';import {loadCozyEngine} from './lib/load-cozy-engine.mjs';
const E=loadCozyEngine(),S=loadCozyEngine('settlement'),P=loadCozyEngine('player-combat');const START=1800000000000,world={id:'pvp-arrival',name:'Arrival',mode:'express',economyVersion:2,influenceVersion:2,status:'running',startsAt:START,combatMode:'competitive'};
function setup(){const a=E.createCozyState(world,'a','Attacker',START),b=E.createCozyState(world,'b','Defender',START),shared=E.createCozyShared(world);for(const [state,q] of [[a,-30],[b,-25]]){state.cities[0].q=q;state.cities[0].r=10;state.cities[0].life={contentment:70,lastDecisionDay:null,lastSocialDay:1,unrestDays:0};state.army={militia:state===a?500:10,shooters:0,scouts:0,machinery:0};state.resources={gold:100000,materials:100000,supplies:100000};state.createdAt=START;state.king={profileId:'builder',nickname:state.playerName,alive:true,generation:1,history:[]};}
 a.heroes=[{id:'occupier',name:'Hero',cityId:null,role:'general'}];b.cities[0].sectors.economy=5;a.explored.push('-25,10');const colony={...structuredClone(b.cities[0]),id:'b-colony',q:-23,r:10,capital:false,name:'Replacement',integrity:100};b.cities.push(colony);for(const state of [a,b])for(const c of state.cities)shared.claims[`${c.q},${c.r}`]={playerId:state.playerId,cityId:c.id,name:c.name};return {players:[{playerId:'a',state:a,influence:0},{playerId:'b',state:b,influence:0}],shared,now:START};}
function send(f,conquest=true){const a=f.players.find(p=>p.playerId==='a');const before=structuredClone(a.state);const sent=E.applyCozyAction(a.state,f.shared,world,{type:'attack_player',q:-25,r:10,conquest,heroId:conquest?'occupier':undefined},f.now);a.state=sent.state;f.shared=sent.shared;const order=a.state.orders.find(o=>o.targetPlayerId);assert(order);assert(order.arrivesAt>f.now);assert(a.state.resources.supplies<before.resources.supplies);assert.equal(f.players[1].state.cities[0].integrity??100,100);return order;}
{
 const f=setup(),copy=structuredClone(f);assert.throws(()=>E.applyCozyAction(f.players[0].state,f.shared,{...world,combatMode:'cozy'},{type:'attack_player',q:-25,r:10},START),/Cozy/);assert.deepEqual(f,copy);
 const order=send(f);assert.equal(P.incomingPlayerAttacks(f.players,f.players[1].state,START).length,1);assert.equal(P.incomingPlayerAttacks(f.players,f.players[0].state,START).length,0);const defenderBefore=structuredClone(f.players[1].state);const prepared=structuredClone(f);f.shared=S.settleWorld(f.players,f.shared,world,order.arrivesAt-1);assert.equal(f.players[1].state.cities[0].integrity??100,100);f.shared=S.settleWorld(f.players,f.shared,world,order.arrivesAt);assert.equal(f.players[1].state.cities[0].integrity,75,JSON.stringify({orders:f.players[0].state.orders,reports:f.players[0].state.reports,cities:f.players[1].state.cities,claim:f.shared.claims['-25,10']}));assert.equal(f.players[1].state.cities.length,2);assert(f.players[1].state.cities[0].sectors.economy<defenderBefore.cities[0].sectors.economy);assert(f.players[0].state.army.militia<500);assert(f.players[1].state.army.militia<10);
 const after=structuredClone(f);f.shared=S.settleWorld(f.players,f.shared,world,order.arrivesAt);assert.deepEqual(f,after,'Re-read never repeats losses');
 const reversed=structuredClone(prepared);reversed.players.reverse();reversed.shared=S.settleWorld(reversed.players,reversed.shared,world,order.arrivesAt);assert.deepEqual(reversed.players.sort((a,b)=>a.playerId.localeCompare(b.playerId)),f.players);assert.deepEqual(reversed.shared,f.shared);
}
{
 const f=setup();for(let hit=0;hit<4;hit++){const a=f.players.find(p=>p.playerId==='a'),sent=E.applyCozyAction(a.state,f.shared,world,{type:'attack_player',q:-25,r:10,conquest:true,heroId:'occupier'},f.now);a.state=sent.state;f.shared=sent.shared;const at=a.state.orders.find(o=>o.targetPlayerId).arrivesAt;f.shared=S.settleWorld(f.players,f.shared,world,at);f.now=at;const back=a.state.orders.find(o=>o.returning);assert(back);f.shared=S.settleWorld(f.players,f.shared,world,back.arrivesAt);f.now=back.arrivesAt;}
 const a=f.players[0],b=f.players[1];assert.equal(a.state.cities.length,2);assert.equal(b.state.cities.length,1);assert.equal(b.state.capitalSelectionPending,true);assert.equal(b.state.cities[0].capital,true);assert(!b.state.defeat);
 const chosen=E.applyCozyAction(b.state,f.shared,world,{type:'capital_choose',cityId:'b-colony'},f.now);b.state=chosen.state;f.shared=chosen.shared;assert.equal(b.state.capitalSelectionPending,false);assert.throws(()=>E.applyCozyAction(b.state,f.shared,world,{type:'capital_choose',cityId:'b-colony'},f.now),/aguardando/);
 a.state.heroes.push({id:'second',role:'general',name:'Second',cityId:null});a.state.explored.push('-23,10');b.state.cities[0].integrity=25;b.state.orders.push({id:'old-journey',kind:'explore',createdAt:f.now,q:-21,r:10,arrivesAt:f.now+100000000});
 const sent=E.applyCozyAction(a.state,f.shared,world,{type:'attack_player',q:-23,r:10,conquest:true,heroId:'second'},f.now);a.state=sent.state;f.shared=S.settleWorld(f.players,sent.shared,world,a.state.orders.find(o=>o.targetPlayerId).arrivesAt);assert(b.state.defeat);assert.equal(b.state.cities.length,0);assert.equal(b.state.orders.length,0);assert.equal(b.state.finalizedAt,null);const computed=E.getCozyComputed(b.state,f.shared,world,b.state.settledAt);assert.equal(computed.readOnly,true);assert.equal(computed.influence.total,0);assert.equal(computed.nextHorde,null);
 assert.throws(()=>E.applyCozyAction(b.state,f.shared,world,{type:'king_choose',profileId:'builder',nickname:'Revive'},b.state.settledAt),/derrotado|terminou/);const before=structuredClone(b.state);f.shared=S.settleWorld(f.players,f.shared,world,START+2*86400000);assert.equal(b.state.cities.length,0);assert.equal(b.state.orders.length,0);assert.equal(b.state.resources.materials,before.resources.materials);assert.equal(b.state.explored.includes('-21,10'),false);assert.equal(b.state.finalizedAt,null);const read=E.applyCozyAction(b.state,f.shared,world,{type:'read_reports'},START+2*86400000);assert.equal(read.state.readAt,START+2*86400000);
 f.shared=S.settleWorld(f.players,f.shared,world,START+31*86400000);assert.equal(b.state.finalizedAt,START+30*86400000);assert.equal(b.state.finalScore,0);
}
{
 const f=setup(),order=send(f);f.shared.alliances=[{id:'new-alliance',members:['a','b']}];const before=f.players.map(p=>p.state.army.militia);f.shared=S.settleWorld(f.players,f.shared,world,order.arrivesAt);assert.deepEqual(f.players.map(p=>p.state.army.militia),before);assert(f.players[0].state.reports.some(r=>r.title==='Investida encerrada sem combate'));
}
{
 const f=setup();f.players[0].state.explored=f.players[0].state.explored.filter(id=>id!=='-25,10');f.players[0].state.explored.push('-26,10');const gold=f.players[0].state.resources.gold;
 const sent=E.applyCozyAction(f.players[0].state,f.shared,world,{type:'explore',q:-25,r:10},START);const p={playerId:'a',state:sent.state,influence:0};const players=[p,f.players[1]];const shared=S.settleWorld(players,sent.shared,world,p.state.orders[0].arrivesAt);assert(p.state.explored.includes('-25,10'));assert.equal(p.state.resources.gold,gold);assert.equal(shared.claims['-25,10'].playerId,'b');assert(p.state.reports.some(r=>r.title==='Cidade de outro reino reconhecida'));
}
{
 const f=setup(),order=send(f);f.players[0].state.army.militia=0;f.players[1].state.army.militia=0;f.shared=S.settleWorld(f.players,f.shared,world,order.arrivesAt);assert.equal(f.players[1].state.cities[0].integrity??100,100,'A zero-power army cannot damage a zero-defense city');assert(f.players[0].state.reports.some(r=>r.title==='Investida encerrada sem combate'));
}
{
 const f=setup(),order=send(f);f.shared.claims['-25,10'].playerId='third';const before=f.players.map(p=>p.state.army.militia);f.shared=S.settleWorld(f.players,f.shared,world,order.arrivesAt);assert.equal(f.players[1].state.cities[0].integrity??100,100);assert.deepEqual(f.players.map(p=>p.state.army.militia),before);assert(f.players[0].state.reports.some(r=>r.title==='Investida encerrada sem combate'));
}
console.log('PASS competitive arrivals: server dispatch, supply/time, damage before occupation, order-independent settlement, no replay, four-hit capital transfer, capital confirmation, last-city defeat/no resurrection, read-only reports, natural season end, Cozy denial and alliance formed in transit');

{
 const {conquerPlayerCity}=loadCozyEngine('city-conquest');
 const f=setup();
 const perpetual={...world,mode:'classic',persistent:true,economyVersion:3,cityBuildings:true};
 const [attacker,defender]=f.players;
 const [capital,colony]=defender.state.cities;
 const reserveCell='-26,10';
 const reserveId='gold:test';
 f.shared.territories={[reserveCell]:defender.playerId};
 f.shared.territoryCities={[reserveCell]:{playerId:defender.playerId,cityId:capital.id}};
 f.shared.areas={[reserveId]:{id:reserveId,resource:'gold',exclusive:true,cells:[reserveCell],
  owners:[defender.playerId],ownerCities:{[defender.playerId]:capital.id},
  reserve:{id:reserveId,resource:'gold',capacity:400,remaining:240,surveys:3,contributors:[]},annexedAt:START}};
 for(const player of f.players)for(const city of player.state.cities)city.cityBuildings=true;
 f.now=START+365*86400000;
 f.shared=S.settleWorld(f.players,f.shared,perpetual,f.now);

 function attackCity(city,heroId){
  const sent=E.applyCozyAction(attacker.state,f.shared,perpetual,
   {type:'attack_player',q:city.q,r:city.r,conquest:true,heroId},f.now);
  attacker.state=sent.state;
  const arrival=attacker.state.orders.find(order=>order.targetPlayerId).arrivesAt;
  assert.equal(P.incomingPlayerAttacks(f.players,defender.state,f.now)[0].arrivesAt,arrival);
  f.shared=S.settleWorld(f.players,sent.shared,perpetual,arrival);
  const home=attacker.state.orders.find(order=>order.returning).arrivesAt;
  f.shared=S.settleWorld(f.players,f.shared,perpetual,home);
  f.now=home;
 }

 defender.state.cities.find(city=>city.id===capital.id).integrity=25;
 attackCity(capital,'occupier');
 const occupied=attacker.state.cities.find(city=>city.id===capital.id);
 assert.equal(occupied.life.contentment,35);
 assert.equal(occupied.life.loyalty,40);
 assert.equal(f.shared.claims['-25,10'].playerId,attacker.playerId);
 assert.equal(f.shared.territories[reserveCell],attacker.playerId);
 assert.deepEqual(f.shared.areas[reserveId].owners,[attacker.playerId]);
 assert.equal(f.shared.areas[reserveId].reserve.remaining,240);
 assert.deepEqual(defender.state.cities.map(city=>city.id),[colony.id]);
 assert(defender.state.capitalSelectionPending);
 const selection=E.applyCozyAction(defender.state,f.shared,perpetual,{type:'capital_choose',cityId:colony.id},f.now);
 defender.state=selection.state;
 f.shared=selection.shared;
 assert.equal(defender.state.capitalSelectionPending,false);

 attacker.state.heroes.push({id:'second',role:'general',name:'Second',cityId:null});
 attacker.state.explored.push('-23,10');
 defender.state.cities[0].integrity=25;
 assert.throws(()=>conquerPlayerCity({attacker:attacker.state,defender:defender.state,shared:f.shared,
  world:perpetual,cityId:colony.id,heroId:'second',at:f.now,attackPower:500,defensePower:10}),
 /CONQUEST_LAST_CITY_PROTECTED/);
 attackCity(colony,'second');
 assert.equal(defender.state.cities[0].integrity,0);
 assert.equal(defender.state.cities[0].id,colony.id);
 assert.equal(f.shared.claims['-23,10'].playerId,defender.playerId);
 assert.equal(defender.state.defeat,undefined);
 assert.equal(defender.state.finalizedAt,null);
 assert.equal(attacker.state.heroes.find(hero=>hero.id==='second').cityId,null);
 const raid=attacker.state.reports.find(report=>report.battle?.city.q===colony.q);
 assert.equal(raid.battle.conquered,false);
 assert(raid.battle.resourceDelta.gold>0);
 assert.match(raid.body,/A última cidade fica com o defensor/);
 assert.equal(E.getCozyComputed(defender.state,f.shared,perpetual,f.now).readOnly,false);
 console.log('PASS PvP perpétuo após um ano: capital e reserva transferidas, nova sede escolhida e última cidade saqueada sem perda de posse.');
}

{
 const f=setup();
 const perpetual={...world,mode:'classic',persistent:true,economyVersion:3,cityBuildings:true};
 const [veteran,newcomer]=f.players;
 const [capital]=newcomer.state.cities;
 const hour=3_600_000;
 newcomer.state.cities=[capital];
 delete f.shared.claims['-23,10'];
 newcomer.state.army.militia=25;
 newcomer.state.resources={gold:350,materials:1800,supplies:500};
 capital.sectors={administration:0,economy:1,society:0,recruitment:1,defense:0};
 const partner={playerId:'c',state:E.createCozyState(perpetual,'c','Alliance partner',START),influence:0};
 const allyCapital=partner.state.cities[0];
 Object.assign(allyCapital,{q:-20,r:10});
 partner.state.king=structuredClone(veteran.state.king);
 partner.state.army.militia=500;
 partner.state.explored.push('-25,10');
 f.shared.claims['-20,10']={playerId:'c',cityId:allyCapital.id,name:allyCapital.name};
 f.shared.alliances=[{id:'alliance',name:'Alliance',founderId:'a',members:['a','c'],createdAt:START}];
 veteran.state.allianceId=partner.state.allianceId='alliance';
 f.players.push(partner);
 for(const player of f.players)for(const city of player.state.cities)city.cityBuildings=true;

 function advance(now){
  f.shared=S.settleWorld(f.players,f.shared,perpetual,now);
  f.now=now;
 }
 function action(player,command){
  const result=E.applyCozyAction(player.state,f.shared,perpetual,command,f.now);
  player.state=result.state;
  f.shared=result.shared;
 }
 const send=player=>{
  action(player,{type:'attack_player',q:capital.q,r:capital.r});
  return player.state.orders.find(order=>order.targetPlayerId);
 };
 const city=()=>newcomer.state.cities[0];
 const view=()=>E.getCozyComputed(newcomer.state,f.shared,perpetual,f.now);
 advance(START+hour);
 const first=send(veteran);
 const second=send(partner);
 assert.equal(first.arrivesAt,second.arrivesAt);
 assert(first.arrivesAt-f.now>=12*hour);
 const before={army:newcomer.state.army.militia,gold:newcomer.state.resources.gold};
 const alternative=structuredClone(f);
 advance(first.arrivesAt);
 const replay=S.settleWorld(alternative.players.reverse(),alternative.shared,perpetual,f.now);
 assert.deepEqual(alternative.players.reverse(),f.players);
 assert.deepEqual(replay,f.shared);
 assert.equal(city().integrity,75);
 assert.equal(city().life.contentment,62);
 assert.equal(city().sectors.economy,0);
 assert.equal(city().sectors.recruitment,0);
 assert.equal(city().pvpTruceUntil,first.arrivesAt+24*hour);
 assert.equal(newcomer.state.army.militia,22);
 assert.equal(before.army-newcomer.state.army.militia,3);
 assert.equal(newcomer.state.resources.gold,before.gold-14);
 assert.equal(partner.state.army.militia,500);
 assert.equal(partner.state.reports[0].title,'Investida encerrada durante a trégua');
 assert.deepEqual(partner.state.orders[0].cargo,{});
 assert.equal(newcomer.state.reports.filter(report=>report.battle).length,1);

 // Honor the existing city letter, then use the repair notice when the next day starts.
 const pending=view().cityLife[capital.id].decision;
 assert(pending);
 if(!pending.options.some(option=>option.integrityRestore)){
  action(newcomer,{type:'city_decision',cityId:capital.id,decisionId:pending.id,
   optionId:pending.options.find(option=>!option.chance).id});
  advance(START+24*hour);
 }
 const repair=view().cityLife[capital.id].decision;
 assert(repair);
 const restoration=repair.options.find(option=>option.integrityRestore>=25);
 assert(restoration);
 const repairHours=(f.now-first.arrivesAt)/hour;
 assert(f.now<city().pvpTruceUntil);
 action(newcomer,{type:'city_decision',cityId:capital.id,decisionId:repair.id,optionId:restoration.id});
 assert.equal(city().integrity,100);
 assert.equal(newcomer.state.defeat,undefined);
 action(newcomer,{type:'upgrade',cityId:capital.id,sector:'economy'});
 const factoryReady=newcomer.state.orders.find(order=>order.sector==='economy').arrivesAt;
 assert(factoryReady<city().pvpTruceUntil);
 advance(factoryReady);
 assert.equal(city().sectors.economy,1);
 action(newcomer,{type:'recruit',troop:'militia',amount:5});
 assert.equal(newcomer.state.army.militia,27);

 // An arrival exactly at the end of the 24-hour window starts a new combat.
 const expires=city().pvpTruceUntil;
 const travel=loadCozyEngine('player-campaign').playerCampaign(veteran.state,perpetual,capital).arrivalMs;
 const secondDeparture=expires-travel;
 assert(f.now<=secondDeparture);
 advance(secondDeparture);
 assert.equal(send(veteran).arrivesAt,expires);
 advance(expires);
 assert.equal(city().integrity,75);
 assert.equal(city().pvpTruceUntil,expires+24*hour);
 assert.equal(newcomer.state.reports.filter(report=>report.battle).length,2);
 console.log(`PASS recuperação PvP: 14 ouro e 3 tropas perdidos, ataque aliado barrado, integridade restaurada em ${repairHours.toFixed(1)} h e Fábrica e tropas recuperadas antes da próxima investida.`);

 // Keep attacking at the earliest eligible arrival. Play one defensive visit on each intervening day.
 const campaign=loadCozyEngine('player-campaign').playerCampaign;
 const knownCapitalId=city().id;
 const week=[];
 for(let raid=2;raid<=7;raid++){
  const nextStrike=city().pvpTruceUntil;
  const nextSend=nextStrike-campaign(veteran.state,perpetual,capital).arrivalMs;
  const nextDay=START+(Math.floor((f.now-START)/(24*hour))+1)*24*hour;
  const visits=raid<7?[nextSend,nextDay].sort((a,b)=>a-b):[nextDay];
  for(const time of visits){
   advance(time);
   if(time===nextSend)assert.equal(send(veteran).arrivesAt,nextStrike);
   if(time===nextDay){
    const letter=view().cityLife[capital.id].decision;
    if(letter){
     const choice=letter.options.find(option=>option.integrityRestore)
      ??letter.options.find(option=>option.contentment>0&&!option.chance)
      ??letter.options.find(option=>!option.chance);
     if(choice)action(newcomer,{type:'city_decision',cityId:capital.id,decisionId:letter.id,optionId:choice.id});
    }
    const route=view().tradeRoute;
    if(route.arrivesAt===null&&route.nextAt<=f.now&&newcomer.state.resources.supplies>=route.supplies)
     action(newcomer,{type:'trade_route'});
   }
  }
  week.push({raid,integrity:city().integrity,satisfaction:city().life.contentment,
   gold:newcomer.state.resources.gold,materials:Math.floor(newcomer.state.resources.materials)});
  if(raid<7)advance(nextStrike);
 }
 assert.equal(city().id,knownCapitalId);
 assert.equal(newcomer.state.reports.filter(report=>report.battle).length,7);
 assert(week.every(day=>day.integrity>0&&day.satisfaction>=35));
 assert(newcomer.state.resources.gold>=200);
 assert(newcomer.state.resources.materials>=1500);
 assert(newcomer.state.reports.some(report=>report.title==='Caravana comercial voltou'));
 console.log('PASS PvP: sete saques diários, uma visita defensiva por dia, capital ativa e saldo para herói e materiais da próxima colônia.',JSON.stringify(week));
}
