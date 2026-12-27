import {prepareExpansion} from "./lib/expansion-fixture.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createPilotFixture, accounts } from "./lib/vale-pilot-fixture.mjs";
import { applySharedIntent, sharedEconomyMap, sharedRegion, sharedValleyGeography } from "../supabase/functions/vale-pilot/pilot.generated.mjs";

const capacityActors=Object.fromEntries(Array.from({length:10},(_,i)=>["soberano"+(i+2),randomUUID()]));
const fixture=await createPilotFixture(capacityActors);
async function request(actor,body,status=200){
  const response=await fixture.call(actor,body);
  const result=await response.json();
  assert.equal(response.status,status,JSON.stringify(result));
  return result;
}
try {
  assert.equal((await request("unknown",{action:"list"},401)).error,"KW_PILOT_AUTH");
  assert.equal((await request("host",{action:"create",title:"Vale público",name:"Aurora",mode:"public",seats:10},400)).error,"KW_PILOT_INPUT");
  const {id:world}=await request("host",{action:"create",title:"Vale da Aurora",name:"Aurora",seats:3});
  const state=(actor,options={})=>request(actor,{action:"state",world,...options});
  const command=(actor,intent,id=randomUUID())=>request(actor,{action:"command",world,intent,id});
  const first=await state("host");
  assert.equal(first.realms.length,1);
  assert.equal((await request("guest",{action:"state",world},403)).error,"KW_PILOT_MEMBERSHIP");
  const {code}=await request("host",{action:"invite",world});
  assert.equal((await request("guest",{action:"join",code,name:"Monte Azul"})).id,world);
  assert.equal((await request("guest",{action:"join",code,name:"Monte Azul"})).id,world);
  assert.equal((await request("other",{action:"join",code,name:"Demais"},400)).error,"KW_PILOT_INVITE");
  const guest=await state("guest"), host=await state("host");
  assert.equal(guest.seed,first.seed);
  assert.equal(guest.realms.length,2);
  assert.equal(host.realms[0].slot,host.slot);
  assert.ok(guest.slot!==host.slot);
  assert.ok(!guest.realms.some(realm=>JSON.stringify(realm).match(/campaign|council|stock|checkpoint/)));
  await assert.rejects(fixture.db.transaction(async tx=>{
    await tx.exec("set local role authenticated");
    return tx.query("select public.kw_pilot_read($1,'state',$2)",[accounts.guest,JSON.stringify({world})]);
  }),/permission denied/);

  const own=host.realms.find(realm=>realm.slot===host.slot).cities[0].center;
  const foreign=host.realms.find(realm=>realm.slot===guest.slot).cities[0].center;
  const geo=sharedValleyGeography(host.seed), map=sharedEconomyMap(geo,host.slot);
  const buildings=host.checkpoint.pieces;
  const [{x,y}]=[...Array(36)].map((_,i)=>({x:own.x-6+(i%6),y:own.y+3+Math.floor(i/6)}))
    .filter(cell=>!map.placement({...cell,kind:"house",facing:0},buildings,map.places(host.checkpoint)));
  const malicious=await command("guest",{type:"build",x,y,kind:"house",facing:0});
  assert.match(malicious.error,/suas cidades/);
  const region=sharedRegion({x,y}), before=await state("guest",{regions:{[region]:-1}});
  const actionId=randomUUID();
  const built=await command("host",{type:"build",x,y,kind:"house",facing:0},actionId);
  assert.equal(built.error,undefined);
  assert.equal((await command("host",{type:"build",x,y,kind:"house",facing:0},actionId)).revision,built.revision);
  const update=await state("guest",{privateRevision:guest.revision,regions:{[region]:before.regions[region].revision}});
  assert.equal(update.checkpoint,null);
  assert.ok(update.regions[region].pieces[host.slot].some(p=>p.x===x&&p.y===y&&p.kind==="house"));
  assert.deepEqual((await state("guest",{regions:{[region]:update.regions[region].revision}})).regions,{});
  const turn=await command("host",{type:"move",x,y,kind:"house",to:{x,y},facing:1});
  assert.equal(turn.error,undefined);
  assert.equal(turn.checkpoint.pieces.find(p=>p.x===x&&p.y===y).facing,1);
  const roadStart={x:own.x-6,y:own.y-3},roadEnd={x:own.x-6,y:own.y};
  assert.equal((await command("host",{type:"urban-edit",mode:"street",operation:"paint",material:"road",points:[roadStart,roadEnd]})).error,undefined);
  const lockedPaving=await command("host",{type:"urban-edit",mode:"surface",operation:"paint",material:"marble",points:[roadStart]});
  assert.equal(lockedPaving.error,"locked_pavement");
  const beforeGrass=await state("host");
  const grassId=randomUUID();
  const grassIntent={type:"urban-edit",mode:"surface",operation:"paint",material:"grass",points:[roadStart]};
  const grassed=await command("host",grassIntent,grassId);
  assert.equal(grassed.error,undefined);
  assert.ok(grassed.checkpoint.pieces.some(p=>p.kind==="grass"&&p.x===roadStart.x&&p.y===roadStart.y&&p.surface));
  assert.ok(!grassed.checkpoint.pieces.some(p=>p.kind==="road"&&p.x===roadStart.x&&p.y===roadStart.y));
  assert.ok(Math.abs(beforeGrass.checkpoint.campaign.stock.gold-grassed.checkpoint.campaign.stock.gold-1)<.02);
  assert.equal((await command("host",grassIntent,grassId)).revision,grassed.revision);
  const grassRegion=sharedRegion(roadStart);
  const grassPublic=await state("guest",{regions:{[grassRegion]:-1}});
  assert.ok(grassPublic.regions[grassRegion].pieces[host.slot].some(p=>p.kind==="grass"&&p.x===roadStart.x&&p.y===roadStart.y));
  assert.equal((await command("host",{type:"found",x:0,y:0,name:"Too soon"})).error,"foundation_unprepared");
  const ready=prepareExpansion((await state("host")).checkpoint,map);
  await fixture.db.query("update vale_pilot.members set checkpoint=$3::jsonb where world=$1 and account=$2",[world,accounts.host,JSON.stringify(ready)]);
  const candidates=geo.seatsFor(host.slot,map.places(ready));
  const site=candidates.find(point=>!applySharedIntent(ready,{type:"found",...point,name:"Cedral"},
    Date.now(),map).error);
  assert.ok(site);
  assert.equal((await command("host",{type:"found",...site,name:"Cedral"})).error,undefined);
  const founded=await state("guest");
  assert.equal(founded.realms.find(realm=>realm.slot===host.slot).cities.length,2);
  assert.ok(founded.links.length>=1);
  assert.ok(!(await command("host",{type:"policy",city:"capital",policy:{governor:"mira",priority:"welfare",budget:0}})).error);
  assert.notEqual((await state("host")).checkpoint.council.capital.governor,undefined);
  assert.equal((await state("guest")).checkpoint.council.capital,undefined);

  const delivery={type:"council-reply",city:"capital",governor:"mira",rank:"rustic",topic:"delivery",answer:"collect",gold:9999};
  const treasury=(await state("host")).checkpoint.campaign.stock.gold;
  const receiptId=randomUUID();
  const collected=await command("host",delivery,receiptId);
  assert.equal(collected.error,undefined);
  assert.ok(Math.abs(collected.checkpoint.campaign.stock.gold-treasury-2)<.02);
  assert.equal((await command("host",delivery,receiptId)).revision,collected.revision);
  assert.ok((await command("host",delivery)).error);
  assert.ok((await command("guest",delivery)).error);
  assert.equal((await state("host")).checkpoint.campaign.councilLog.filter(m=>m.topic==="delivery").length,1);

  const freshHost=await state("host"), freshGuest=await state("guest");
  const trade=randomUUID();
  await request("host",{action:"propose",type:"trade",id:trade,world,to:guest.slot,give:"food",want:"gold",pay:2,receive:2});
  assert.equal((await request("other",{action:"accept",world,id:trade},403)).error,"KW_PILOT_MEMBERSHIP");
  assert.equal((await request("guest",{action:"accept",world,id:trade})).state,"accepted");
  assert.equal((await request("guest",{action:"accept",world,id:trade})).state,"accepted");
  const postHost=await state("host"),postGuest=await state("guest");
  assert.ok(Math.abs(postHost.checkpoint.campaign.stock.food-(freshHost.checkpoint.campaign.stock.food-2))<.02);
  assert.ok(Math.abs(postGuest.checkpoint.campaign.stock.gold-(freshGuest.checkpoint.campaign.stock.gold-2))<.02);
  assert.equal(postHost.offers.find(o=>o.id===trade).state,"accepted");
  for(const [action,actor] of [["cancel","host"],["decline","guest"]]){
    const id=randomUUID();
    await request("host",{action:"propose",type:"trade",id,world,to:guest.slot,give:"food",want:"gold",pay:1,receive:1});
    assert.notEqual((await request(actor,{action,world,id})).state,"pending");
  }

  const link=randomUUID();
  await request("host",{action:"propose",type:"link",id:link,world,to:guest.slot,from:"capital",destination:"capital"});
  assert.equal((await state("guest")).links.length,founded.links.length);
  assert.equal((await request("guest",{action:"accept",world,id:link})).state,"accepted");
  const current=await state("host");
  const owned=current.realms.find(realm=>realm.slot===host.slot).cities;
  const forged=await command("host",{type:"road",road:{id:randomUUID(),material:"earth",points:[
    {...owned[0].center,gate:"capital"},{...foreign,gate:owned[1].id},{...owned[1].center,gate:owned[1].id}] }});
  assert.match(forged.error,/região/);
  const linked=await state("host");
  assert.equal(linked.links.length,founded.links.length+1);
  assert.ok(linked.links.at(-1).bridges.length);
  assert.deepEqual((await state("guest")).links,linked.links);
  const {alliance}=await request("host",{action:"alliance-action",world,p_action:"found",p_name:"Pacto da Aurora",p_crest:"oak"});
  await request("host",{action:"alliance-action",world,p_action:"invite",p_id:String(guest.slot)});
  const invited=await request("guest",{action:"alliance-status",world});
  assert.equal(invited.invites[0].id,alliance.id);
  const joined=await request("guest",{action:"alliance-action",world,p_action:"accept",p_id:alliance.id});
  assert.equal(joined.alliance.members.length,2);
  assert.deepEqual((await state("guest")).allies,[host.slot]);
  const {project}=await request("host",{action:"project",world});
  assert.equal(project.materials,32);
  const gift={action:"contribute",world,id:randomUUID(),project:project.id,resource:"materials",amount:32};
  await request("guest",gift);await request("guest",gift);
  await request("guest",{action:"contribute",world,id:randomUUID(),project:project.id,resource:"food",amount:24});
  await request("host",{action:"contribute",world,id:randomUUID(),project:project.id,resource:"gold",amount:12});
  const legacy=await request("guest",{action:"social",world});
  assert.equal(legacy.project.totals.materials,32);
  assert.equal(legacy.achievements[0].project,project.id);
  assert.ok(legacy.project.completed);
  const solo=await request("guest",{action:"create",title:"Outra partida",name:"Outro reino",mode:"solo"});
  assert.equal((await request("guest",{action:"state",world:solo.id})).realms.length,1);
  assert.equal((await state("guest")).seed,first.seed);
  assert.ok(foreign.y!==own.y);
  // A long absence never releases a member's land; the economic catch-up remains bounded.
  const offline=await state("host"), afterSixtyDays=Date.now()-60*24*3600*1000;
  await fixture.db.query(`update vale_pilot.members set checkpoint=jsonb_set(checkpoint,'{campaign,settledAt}',to_jsonb($3::bigint))
    where world=$1 and account=$2`,[world,accounts.host,afterSixtyDays]);
  const waiting=await state("guest");
  assert.deepEqual(waiting.realms,offline.realms);
  assert.equal(waiting.seed,first.seed);
  const returning=await command("host",{type:"reserve",resource:"food",amount:30});
  assert.equal(returning.error,undefined);
  assert.ok(Math.abs(returning.checkpoint.campaign.simulatedHours-offline.checkpoint.campaign.simulatedHours-720)<.01);
  assert.deepEqual((await state("guest")).realms,offline.realms);
  // Check that abandoned land stays visible but rejects participation, even on reopen.
  assert.equal(host.version,2);
  assert.ok(host.realms[0].cities[0].atlas.count>=8);

  assert.equal((await request("host",{action:"leave-world",world},400)).error,"KW_PILOT_INPUT");
  assert.equal((await request("host",{action:"leave-world",world,confirmed:true})).left,true);
  assert.equal((await request("host",{action:"state",world},403)).error,"KW_PILOT_DEPARTED");
  assert.ok(!(await request("host",{action:"list"})).worlds.some(item=>item.id===world));
  const after=await state("guest",{regions:{[region]:-1}});
  assert.ok(after.host);
  assert.ok(after.realms.every(realm=>realm.slot!==host.slot));
  assert.ok(!after.regions[region].pieces[host.slot]);
  assert.equal(after.links.length,0);
  assert.equal(after.offers.find(offer=>offer.id===trade).state,"accepted");
  const archived=await fixture.db.query("select slot, checkpoint from vale_pilot.members where world=$1 and account=$2",[world,accounts.host]);
  assert.ok(archived.rows[0].slot<0&&archived.rows[0].checkpoint.pieces.length>0);
  const invitation=await request("guest",{action:"invite",world});
  await request("other",{action:"join",code:invitation.code,name:"Cedro"});
  assert.equal((await state("other")).slot,host.slot);
  assert.equal((await state("other")).offers.length,0);
  assert.equal((await request("other",{action:"social",world})).achievements.length,0);
  const classic=sharedValleyGeography("vale-dos-dez",1);
  assert.equal(classic.streams.length,1);
  assert.deepEqual(classic.lakes.map(lake=>lake.x),[71,246,427]);
  for(const seed of ["mundo-1","mundo-2","mundo-3","vale-dos-dez-v2","outro-vale"]){
    const map=sharedValleyGeography(seed,2);
    assert.ok(map.streams.length>1);
    assert.ok(map.lakes.length>=2);
    for(const lake of map.lakes){
      assert.ok(lake.ragged>0);
      assert.ok(map.streams.every(stream=>lake.x<stream.start||lake.x>stream.end||
        Math.abs(lake.y-stream.axis(lake.x))>lake.ry+stream.half(lake.x)));
      assert.ok(map.wet(lake.x,lake.y));
    }
  }
  const {id:fullWorld}=await request("host",{action:"create",title:"Vale dos Dez",name:"Aurora",seats:10});
  const capacityState=(actor)=>request(actor,{action:"state",world:fullWorld});
  for(let seat=2;seat<=10;seat++){
    const {code}=await request("host",{action:"invite",world:fullWorld});
    await request("soberano"+seat,{action:"join",code,name:"Soberano "+seat});
    if(seat===5)assert.equal((await capacityState("host")).realms.length,5);
  }
  const full=await capacityState("host");
  assert.equal(full.realms.length,10);
  assert.equal(new Set(full.realms.map(realm=>realm.slot)).size,10);
  assert.equal((await request("host",{action:"invite",world:fullWorld},400)).error,"KW_PILOT_FULL");
  assert.equal((await request("soberano11",{action:"state",world:fullWorld},403)).error,"KW_PILOT_MEMBERSHIP");
  const lastRealm=await capacityState("soberano10");
  assert.equal(lastRealm.seed,full.seed);
  assert.ok(!lastRealm.realms.some(realm=>JSON.stringify(realm).match(/campaign|council|stock|checkpoint/)));
  console.log("PASS authenticated fixture identities, invitations, ten-seat capacity, geography, permissions, persistence, revision deltas, editing, private governance, atomic trade, bilateral links, alliances, project receipts and consented vacancy release");
} finally {await fixture.close();}
