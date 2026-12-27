import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdir} from "node:fs/promises";
const dir="reports/kw-reinado-guia";
await mkdir(dir,{recursive:true});
await build({stdin:{contents:`
  export * from "./native-app/prototype/campaign";
  export * from "./native-app/prototype/morale";
  export {changeBond,opinion} from "./native-app/prototype/riverStory";
  export * from "./native-app/prototype/councilDesk";
  export * from "./native-app/prototype/cityAffinity";
  export {travelHours,launchJourney,rationFor} from "./native-app/prototype/expeditions";
  export * from "./native-app/prototype/reignGuide";
  export {openEconomy,applyEconomyIntent} from "./native-app/prototype/valeEconomy";
  export {campaignPlaces} from "./native-app/prototype/foundation";
`,resolveDir:process.cwd()},bundle:true,platform:"node",format:"esm",outfile:dir+"/storylib.mjs",define:{"import.meta.env":"{}"}});
const g=await import("../"+dir+"/storylib.mjs");
const time=1797800000000;
const base=g.openEconomy(time);
const policy={governor:"maelis",priority:"balanced",budget:16};
const realm={...base,council:{capital:policy},places:g.campaignPlaces(base.campaign.foundations)};
const [capital]=g.realmEconomy(realm);
const withFort={...base,campaign:{...base.campaign,rank:"noble"},
  pieces:[...base.pieces,{x:21,y:12,kind:"barracks",facing:0,stage:"rustic",luxury:"noble"}]};
const recruit=(before,crew)=>g.applyEconomyIntent(before,{type:"crew",crew},time);
assert.ok(recruit(withFort,"riders").error);
const royal={...withFort,campaign:{...withFort.campaign,rank:"royal"}};
assert.ok(recruit({...royal,pieces:base.pieces},"riders").error);
const hired=g.applyEconomyIntent(royal,{type:"hire",hero:"mira"},time);
assert.equal(hired.error,undefined);
for(const [crew,hours] of [["riders",3],["scouts",4],["guard",6]]){
  const trained=recruit(hired.checkpoint,crew);
  assert.equal(trained.error,undefined);
  assert.ok(recruit(trained.checkpoint,crew).error);
  if(crew==="riders"){
    assert.equal(trained.checkpoint.campaign.stock.gold,base.campaign.stock.gold-12);
    assert.equal(trained.checkpoint.campaign.stock.food,base.campaign.stock.food-16);
  }
  const trip=g.applyEconomyIntent(trained.checkpoint,{type:"launch",crew,city:"capital",mission:"bridge",hero:"mira",objective:"survey"},time);
  assert.equal(trip.error,undefined);
  assert.equal(trip.checkpoint.campaign.adventure.order.arrives,hours);
}
console.log("PASS Cavaleiros, Batedores e Guardas, custos, requisitos e tempos da expedição");
const stock={food:55,materials:70,gold:40};
const state={...base.campaign,cast:undefined,stock};
const {city}=capital;
const field={...capital,craft:false};
const extra={...field,city:{...city,id:"river",name:"Ribeira"}};
const stories=(stats,resources={},overrides={})=>g.mandateProposals(
  {...state,stock:{...stock,...resources},...overrides},{...realm,council:{[stats.city.id]:policy}},[stats]
).filter(p=>g.storyReason(p.kind)).map(p=>p.kind);
assert.deepEqual(stories(field),[]);
assert.deepEqual(stories({...field,food:0},{food:10}),["convoy"]);
assert.deepEqual(stories({...field,housing:8},{materials:20}),["lumber"]);
assert.deepEqual(stories({...field,mills:1},{food:130}),["flour","timber"]);
assert.deepEqual(stories({...field,mills:1},{food:130,gold:123}),["timber"]);
assert.deepEqual(stories({...field,mills:1,granaries:0},{food:105}),[]);
assert.deepEqual(stories({...extra,tower:true}),["patrol"]);
assert.deepEqual(stories({...extra,tower:true,routeQuality:1}),[]);
assert.deepEqual(stories({...extra,tower:true,connected:false}),[]);
assert.deepEqual(stories(capital,{materials:155}),["tools"]);
assert.deepEqual(stories({...field,library:true}),["books"]);
assert.deepEqual(stories({...field,ports:1}),["quay"]);
assert.deepEqual(stories({...field,hospital:1}),["clinic"]);
assert.deepEqual(stories({...field,barracks:true},{food:110}),["training"]);
assert.deepEqual(stories({...field,barracks:true},{food:110},{adventure:{...state.adventure,order:{}}}),[]);
const mill={x:21,y:12,kind:"mill",facing:0,stage:"rustic",luxury:"rustic"};
const cp={...realm,pieces:[...base.pieces,mill],campaign:{...state,stock:{...stock,food:130}}};
assert.deepEqual(g.mandateProposals(cp.campaign,cp).map(p=>p.kind),["flour","timber"]);
assert.deepEqual(g.mandateProposals(cp.campaign,{...cp,council:{}}),[]);
assert.equal(g.settleCampaign(cp.campaign,cp,time+8*3600000).decisions.length,0);
const choose=(before,kind)=>g.applyEconomyIntent(before,{type:"mandate",city:"capital",kind,reward:{gold:999}},time);
const protectedFood={...cp,campaign:{...cp.campaign,reserve:{...state.reserve,food:110}}};
assert.ok(choose(protectedFood,"timber").error);
assert.ok(choose({...cp,pieces:base.pieces},"timber").error);
assert.ok(choose(cp,"bogus").error);
for(const kind of ["timber","flour"]){
  const {checkpoint,error}=choose(cp,kind);
  assert.equal(error,undefined);
  const after=g.readCampaign(JSON.parse(JSON.stringify(checkpoint.campaign)),time);
  assert.deepEqual(after.stock,{food:106,materials:kind==="timber"?86:70,gold:kind==="flour"?47:40});
  assert.equal(after.decisions.at(-1).kind,kind);
  for(const again of ["timber","flour"])assert.ok(choose({...cp,campaign:after},again).error);
  assert.deepEqual(stories({...field,mills:1},{food:130},{decisions:after.decisions,simulatedHours:47}),[]);
}
// A harvest is one message with two mutually exclusive choices.
const send=(before,topic,answer,params={})=>g.applyEconomyIntent(before,{
  type:"council-reply",city:"capital",rank:"rustic",governor:"maelis",topic,answer,...params
},time);
const messages=before=>g.councilSeats(before.campaign,before)[0];
const passHours=(before,h)=>({...before,campaign:{...before.campaign,simulatedHours:before.campaign.simulatedHours+h}});
assert.equal(g.notices(messages(cp)),3);
assert.deepEqual(messages(cp).mail[0].proposals.map(p=>p.kind),["flour","timber"]);
assert.ok(send(protectedFood,"timber","accept").error);
assert.ok(send(cp,"delivery","accept").error);
assert.ok(send(cp,"delivery","collect",{governor:"mira"}).error);
assert.ok(send(cp,"delivery","collect",{rank:"royal"}).error);
assert.ok(send({...cp,campaign:{...cp.campaign,stock:{...stock,food:150}}},"delivery","collect").error);
const later=send(cp,"timber","later").checkpoint;
assert.equal(g.notices(messages(later)),2);
assert.ok(messages(later).mail.at(-1).saved);
assert.equal(g.notices(messages(passHours(later,1))),3);
assert.ok(send(later,"flour","later").error);
assert.ok(choose(later,"flour").error);
const accept=send(later,"flour","accept").checkpoint;
assert.equal(accept.campaign.stock.gold,stock.gold+7);
assert.equal(accept.campaign.stock.food,106);
assert.ok(send(accept,"timber","accept").error);
const declined=send(later,"flour","decline").checkpoint;
assert.equal(messages(declined).mail.length,2);
assert.equal(g.bondOf(later.campaign,"maelis"),50);
assert.equal(accept.campaign.bonds.maelis,60);
assert.equal(declined.campaign.bonds.maelis,40);
const trusted=send({...cp,campaign:{...cp.campaign,bonds:{maelis:1}}},"flour","accept").checkpoint;
const afterTrust=g.readCampaign(JSON.parse(JSON.stringify(trusted.campaign)),time);
assert.equal(afterTrust.bonds.maelis,70);
const trustedCity=g.realmEconomy(cp)[0];
assert.equal(g.cityStatus(afterTrust,trustedCity).gold,g.cityStatus(accept.campaign,trustedCity).gold+0.5);
assert.equal(g.cityStatus(afterTrust,{...trustedCity,governor:"mira"}).gold,g.cityStatus(accept.campaign,trustedCity).gold);
console.log("PASS confiança de Maelis, recusa, adiamento, produção e troca de titular");
assert.ok(send(declined,"timber","accept").error);
assert.equal(g.notices(messages(passHours(declined,23.9))),2);
assert.equal(g.notices(messages(passHours(declined,24))),3);
const ok=send(declined,"report","ok").checkpoint;
assert.equal(g.notices(messages(ok)),1);
assert.ok(send(ok,"report","ok").error);
assert.ok(send(ok,"delivery","collect").error);
const space={...ok,campaign:{...ok.campaign,stock:{...ok.campaign.stock,food:118}}};
const paid=send(space,"delivery","collect",{gift:{food:1000}}).checkpoint;
assert.equal(paid.campaign.stock.food,126);
const restored={...paid,campaign:g.readCampaign(JSON.parse(JSON.stringify(paid.campaign)),time)};
assert.equal(g.notices(messages(restored)),0);
assert.ok(send(restored,"delivery","collect").error);
const swap={...restored,council:{capital:{...policy,governor:"mira"}}};
assert.ok(send(swap,"delivery","collect",{governor:"mira"}).error);
const promoted={...restored,campaign:{...restored.campaign,rank:"prosperous"}};
assert.equal(send(promoted,"delivery","collect",{rank:"prosperous"}).error,undefined);
console.log("PASS Conselho, adiamento, recusa, tributo único, troca de herói e persistência");
const town=stats=>({stats,status:{connected:stats.connected},balance:0});
const network={cities:[town(capital),town(extra)],supply:1,demand:3};
const opts={state,network,quickPrice:c=>({...stock,materials:c.id==="capital"?16:10})};
const step=g.nextObjective(opts);
assert.equal(step.building,"crop");
assert.equal(step.city.id,"river");
network.supply=6;
assert.equal(g.nextObjective(opts),undefined);
network.cities[1].status.connected=false;
assert.equal(g.nextObjective(opts).label,"Ver ligação");
console.log("PASS 10 propostas, condições, reservas, recarga, delegação, custo e prioridade de rotas");

const townWithType=specialty=>({...realm.places[0],id:"cidade-1-1",specialty});
const typedStats=specialty=>g.realmEconomy({...realm,council:{},places:[townWithType(specialty)]})[0];
const normalTown=typedStats(undefined);
assert.ok(normalTown.food>0);
assert.equal(typedStats("metropole").housing,normalTown.housing+4);
assert.equal(typedStats("celeiro").food,normalTown.food*1.2);
const storage=(specialty,connected)=>g.capacities([{...typedStats(specialty),connected}]).materials;
assert.equal(storage("bastiao",true)-storage(undefined,true),45);
assert.equal(storage("bastiao",false),storage(undefined,false));
const post=townWithType("posto_avancado");
const withScouts=recruit(hired.checkpoint,"scouts").checkpoint;
const fast=g.launchJourney(withScouts.campaign,{...withScouts,places:[post]},"bridge",post.id,"mira","scouts","survey");
assert.equal(fast.adventure.order.arrives,3);
assert.equal(g.travelHours("bridge","riders","talia",post),1);
console.log("PASS quatro especializações e limite de duração da marcha");

for(const [score,title] of [[0,"Incompatível com a mesa"],[50,"Confiança inicial"],[70,"Confiável"],[90,"Lealdade comprovada"],[100,"Confiança excepcional"]]){
  assert.equal(g.trust(score),title);
  const result=g.changeBond(base.campaign,"mira",score-50);
  assert.equal(g.bondOf(g.readCampaign(result,time),"mira"),score);
}
for(let old=-3;old<=3;old++){
  const saved=g.readCampaign({...base.campaign,bonds:{mira:old}},time);
  assert.equal(g.bondOf(g.readCampaign(saved,time),"mira"),50+old*10);
}
assert.equal(g.bondOf(g.changeBond(base.campaign,"mira",-80),"mira"),0);
assert.equal(g.opinion("HHHH","helena"),100);
assert.equal(g.opinion("HH","helena"),90);
assert.equal(g.opinion("H","helena"),70);
assert.equal(g.opinion("H","bento"),40);
console.log("PASS moral 0–100, marcos, conversão e limites");

const govern=(specialty,governor)=>g.realmEconomy({...realm,places:[townWithType(specialty)],
  council:{[post.id]:{governor,priority:"welfare"}}})[0];
for(const [hero,mult] of [["victor",1.2],["mira",1.25],["maelis",1.3]]){
  assert.equal(govern("celeiro",hero).food,normalTown.food*mult);
}
for(const [type,key,hero] of [["metropole","gold","victor"],["bastiao","materials","tomas"]]){
  assert.equal(govern(type,hero)[key],normalTown[key]*1.1);
}
for(const [governor,food] of [[null,12],["elara",10],["talia",8]]){
  const local={...withScouts,places:[post],council:{[post.id]:{governor,priority:"trade"}}};
  assert.equal(g.rationFor(local,post).food,food);
  const next=g.launchJourney(local.campaign,local,"bridge",post.id,"mira","scouts","survey");
  assert.equal(local.campaign.stock.food-next.stock.food,food);
}
const offered=(specialty,governor,food=55,onMission=false,manual=true,seed)=>{
  const stats={...field,city:townWithType(specialty),governor,food:24,housing:16};
  const residents={[post.id]:{...state.residents.capital,population:8}};
  const game={...state,cast:seed===undefined?undefined:{...g.newCampaign(seed).cast,seed},residents,stock:{...stock,food},adventure:{...state.adventure,order:onMission?{}:undefined}};
  return g.mandateProposals(game,{...realm,council:{[post.id]:{governor,priority:"balanced"}}},[stats],manual)
    .filter(p=>g.taleFor(p.kind)).map(p=>p.kind);
};
assert.deepEqual(offered("celeiro","maelis"),["firstSacks"]);
assert.deepEqual(offered("celeiro","maelis",35),["seedBank"]);
assert.deepEqual(offered("celeiro","mira",35),["orchardGraft"]);
assert.deepEqual(offered("celeiro","victor"),[]);
assert.deepEqual(offered("celeiro","maelis",55,false,false),[]);
assert.deepEqual(offered("metropole","victor"),["lanterns"]);
assert.deepEqual(offered("bastiao","tomas"),["hinges"]);
assert.deepEqual(offered("posto_avancado","elara"),["waystones"]);
assert.deepEqual(offered("posto_avancado","elara",55,true),["watchRations"]);
assert.deepEqual(offered("posto_avancado","talia",55,true),["nightWatch"]);
console.log("PASS competências, bônus locais, rações, seis histórias e seleção manual");

const seen=new Set();
for(let seed=0;seed<120;seed++)
  for(const [type,hero] of [["celeiro","maelis"],["metropole","victor"],["metropole","mira"],["bastiao","tomas"],["bastiao","talia"],["posto_avancado","talia"],["posto_avancado","victor"]])
    for(const food of [35,55])for(const mission of [false,true])
      offered(type,hero,food,mission,true,seed).forEach(id=>seen.add(id));
assert.deepEqual([...seen].sort(),g.storyIds.slice().sort());
console.log("PASS todas as "+seen.size+" histórias alcançáveis com nomeações, estoques e expedições diferentes");
