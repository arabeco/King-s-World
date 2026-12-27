import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const modules = ["campaign", "foundation", "cities", "governance", "territorialRoads", "valley"];
const contents = modules.map(module => 'export * from "./native-app/prototype/' + module + '";').join("\n");
const { outputFiles } = await build({
  stdin:{ contents, resolveDir:fileURLToPath(new URL("../",import.meta.url)) },
  bundle:true, write:false, platform:"node", format:"esm",
});
globalThis.window = { location:{search:"?jogar=1"} };
const game = await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
delete globalThis.window;

const start = Date.UTC(2026,0,1);
const dayMs = 24*3_600_000;
const milestones = [1,7,30,90,365];
const names = ["Aurora","Ponte Nova","Colina das Pedras","Bosque do Norte"];
const governors = [
  { governor:"maelis", priority:"supply", budget:8 },
  { governor:"mira", priority:"welfare", budget:8 },
  { governor:"victor", priority:"trade", budget:8 },
];

function opening() {
  return { state:game.newCampaign(start), realm:{...game.campaignOpening({version:1,seed:"auditoria"}), places:game.campaignPlaces([]), council:{}},
    foundations:[], ascensions:[], works:[], milestones:[] };
}

const candidateSites = [{x:17,y:42},{x:43,y:16}];
for(let y=8;y<=58;y+=2) for(let x=8;x<=58;x+=2) candidateSites.push({x,y});

function assign(run, city, policy) {
  run.realm.council = game.updatePolicy(run.realm.council,city.id,policy,run.realm.places);
}

function found(run, day) {
  if(!game.canPay(run.state.stock,game.foundationCost)) return false;
  const {realm} = run;
  const name = names[run.foundations.length];
  for(const point of candidateSites) {
    const record = {...point,name};
    const plan = game.planFoundation(record,realm.places,realm.pieces,realm.roads);
    if("error" in plan) continue;
    const {city} = plan;
    const paid = game.spend(run.state,game.foundationCost);
    run.state={...paid,foundations:[...paid.foundations,record],
      residents:{...paid.residents,[city.id]:{population:3,satisfaction:72}}};
    realm.pieces=plan.pieces;
    realm.places.push(city);
    realm.roads.push(plan.road);
    run.foundations.push({day,...record});
    const policy=governors[realm.places.length-1];
    if(policy) assign(run,city,policy);
    return true;
  }
  throw new Error("Sem local válido para "+name);
}

function construct(run, city, kind) {
  const {realm} = run;
  const cost = game.buildingCosts[kind];
  assert.ok(cost,"Obra sem preço: "+kind);
  if(!game.buildingUnlocked(kind,run.state.rank)||!game.canPay(run.state.stock,cost)) return false;
  const {min,max}=city.bounds;
  for(let y=min.y;y<=max.y;y++) for(let x=min.x;x<=max.x;x++) {
    const piece={kind,x,y,facing:0};
    const cleared=game.clearNaturalGrowth(piece,realm.pieces,realm.places);
    if(game.territoryError(piece,cleared,realm.places)||game.constructionSiteError(piece,cleared)) continue;
    const pieces=[...cleared,piece];
    const anchors=game.roadAnchors(pieces,realm.places);
    if(realm.roads.some(road=>game.roadError(road,pieces,anchors,realm.places))) continue;
    realm.pieces=pieces;
    run.state=game.spend(run.state,cost);
    return true;
  }
  throw new Error("Sem lote para "+kind+" em "+city.name);
}

function count(run, city, kind) {
  return run.realm.pieces.filter(piece=>piece.kind===kind&&game.contains(city.bounds,piece)).length;
}

function ensure(run,city,kind,quantity,day) {
  for(let i=count(run,city,kind);i<quantity;i++) {
    if(!construct(run,city,kind)) break;
    run.works.push({day,city:city.name,kind});
  }
}

function demonstratedWorks(run,target) {
  // Design experiment: apply only to these runs, with current buildings and prices.
  const connected=game.realmEconomy(run.realm).filter(stats=>stats.connected);
  if(target==="prosperous") return connected.reduce((sum,stats)=>{
    const status=game.cityStatus(run.state,stats);
    return sum+status.food-status.demand;
  },0)>=0;
  const cityWith=(...kinds)=>connected.filter(({city})=>kinds.every(kind=>count(run,city,kind)>0))
    .map(({city})=>city.id);
  const specialties=[cityWith("crop","mill","granary"),cityWith("forge","guildhall"),cityWith("market","stall")];
  const distinctSpecialties = new Set();
  for(const [index,first] of specialties.entries()) {
    for(const city of first) for(const [otherIndex,next] of specialties.entries()) {
      if(index!==otherIndex&&next.some(other=>other!==city)) distinctSpecialties.add(index);
    }
  }
  const civic=cityWith("garden","fountain").length>0;
  if(target==="noble") return civic&&specialties.some(cities=>cities.length>0);
  if(target==="royal") return civic&&distinctSpecialties.size>=2&&
    (cityWith("formal-garden","fountain").length>0||cityWith("infirmary","fountain").length>0);
  const three=specialties[0].some(a=>specialties[1].some(b=>b!==a&&specialties[2].some(c=>c!==a&&c!==b)));
  return three&&(cityWith("palace","monument").length>0||cityWith("cathedral","marble-fountain").length>0);
}

function ascend(run,day,experiment) {
  const quote=game.ascensionQuote(run.state,game.realmEconomy(run.realm));
  if(!quote?.available) return;
  if(experiment&&!demonstratedWorks(run,quote.target)) return;
  run.state={...game.spend(run.state,quote.cost),rank:quote.target};
  run.ascensions.push({day,rank:quote.target});
}

function adorn(run,day) {
  const castle=run.realm.pieces.find(piece=>piece.kind==="citadel");
  if(castle.luxury===run.state.rank) return;
  const paid=game.spend(run.state,game.luxuryCost(run.state.rank));
  if(!paid) return;
  run.state=paid;
  run.realm.pieces=run.realm.pieces.map(piece=>piece===castle?{...castle,luxury:run.state.rank}:piece);
  run.works.push({day,city:"Capital",kind:"castle-luxury",luxury:run.state.rank});
}

const round=value=>Number(value.toFixed(2));
function snapshot(run,day) {
  const {state,realm}=run;
  const cities=game.realmEconomy(realm).map(stats=>{
    const status=game.cityStatus(state,stats);
    return { name:stats.city.name, linked:stats.connected, residents:round(status.population),
      capacity:stats.housing, satisfaction:round(status.satisfaction),
      foodPerHour:round(status.food-status.demand) };
  });
  assert.ok(cities.every(city=>city.linked));
  const caps=game.capacities(game.realmEconomy(realm));
  return {day, creditedDays:round(state.simulatedHours/24), rank:state.rank,
    castle:realm.pieces.find(piece=>piece.kind==="citadel").luxury,
    stock:Object.fromEntries(Object.entries(state.stock).map(([key,value])=>[key,round(value)])), caps,
    population:round(cities.reduce((sum,city)=>sum+city.residents,0)), cities,
    netFoodPerHour:round(cities.reduce((sum,city)=>sum+city.foodPerHour,0)),
    decisions:state.decisions.length,
    governors:realm.places.filter(city=>realm.council[city.id]?.governor).length };
}

function startFirstCity(run) {
  assign(run,run.realm.places[0],governors[0]);
  assert.ok(found(run,0));
  const city=run.realm.places[1];
  ensure(run,city,"house",2,0);
  ensure(run,city,"crop",1,0);
}

function sprint(experiment=false) {
  const run=opening();
  startFirstCity(run);
  for(let day=1;day<=365;day++) {
    run.state=game.settleCampaign(run.state,run.realm,start+day*dayMs,true);
    if(run.state.rank!=="imperial"||run.realm.pieces.find(piece=>piece.kind==="citadel").luxury!=="imperial") {
      if(run.foundations.length<4) found(run,day);
      const existing=run.realm.places.length;
      const gardens=existing<4?2:3;
      for(const city of run.realm.places) {
        ensure(run,city,"house",2,day);
        ensure(run,city,"crop",1,day);
        ensure(run,city,"garden",gardens,day);
      }
      ascend(run,day,experiment);
      adorn(run,day);
    }
    if(milestones.includes(day)) run.milestones.push(snapshot(run,day));
  }
  return run;
}

function deliberate(experiment=false) {
  const run=opening();
  startFirstCity(run);
  const visits=[1,4,7,14,20,24,30,50,55,65,84,90,105,120,150,180,210,240,270,300,330,360,365];
  for(const day of visits) {
    run.state=game.settleCampaign(run.state,run.realm,start+day*dayMs,true);
    if([4,20,55].includes(day)) assert.ok(found(run,day));
    if(day===7||day===14) {
      const aurora=run.realm.places[1];
      ensure(run,aurora,"garden",2,day);
      ensure(run,aurora,"orchard",2,day);
      ensure(run,aurora,"mill",1,day);
      ensure(run,aurora,"granary",1,day);
      if(day===14) ensure(run,aurora,"fountain",1,day);
      const ponteNova=run.realm.places[2];
      ensure(run,ponteNova,"house",2,day);
      ensure(run,ponteNova,"market",1,day);
      ensure(run,ponteNova,"garden",3,day);
    }
    if(day===20||day===24||day===30) {
      const colina=run.realm.places[3];
      ensure(run,colina,"house",2,day);
      ensure(run,colina,"forge",1,day);
      ensure(run,colina,"guildhall",1,day);
      ensure(run,colina,"garden",3,day);
      ensure(run,run.realm.places[0],"formal-garden",2,day);
      if(day===30) ensure(run,run.realm.places[0],"fountain",1,day);
    }
    if(day>=55) {
      const bosque=run.realm.places[4];
      ensure(run,bosque,"house",2,day);
      ensure(run,bosque,"garden",1,day);
      ensure(run,bosque,"infirmary",1,day);
      if(day===65||day===84) ensure(run,run.realm.places[0],"monument",1,day);
      if(day===84) {
        ensure(run,run.realm.places[0],"palace",1,day);
        ensure(run,run.realm.places[2],"stall",1,day);
      }
    }
    ascend(run,day,experiment);
    adorn(run,day);
    if(milestones.includes(day)) run.milestones.push(snapshot(run,day));
  }
  return run;
}

const quiet=milestones.map(day=>{
  const run=opening();
  startFirstCity(run);
  run.state=game.settleCampaign(run.state,run.realm,start+day*dayMs,true);
  return snapshot(run,day);
});
const fast=sprint();
const paced=deliberate();
const experimentalSprint=sprint(true);
const experimentalPaced=deliberate(true);
assert.equal(fast.foundations.length,4);
assert.equal(paced.foundations.length,4);
assert.equal(fast.milestones.at(-1).rank,"prosperous");
assert.deepEqual(quiet.map(snapshot=>snapshot.creditedDays),[1,7,30,30,30]);
assert.ok(fast.milestones.every(snapshot=>snapshot.creditedDays===snapshot.day));
assert.ok(paced.milestones.every(snapshot=>snapshot.creditedDays===snapshot.day));
assert.equal(experimentalSprint.milestones.at(-1).rank,"prosperous");
assert.ok(experimentalPaced.ascensions.length>0);
const lateEconomy=game.realmEconomy(paced.realm);
const capitalId=paced.realm.places[0].id;
const legacy=game.dedicateLegacy({...paced.state,rank:"imperial"},lateEconomy,capitalId);
assert.ok(legacy.legacyCities.includes(capitalId));
assert.equal(legacy.stock.gold,paced.state.stock.gold-game.legacyCost.gold);
assert.equal(legacy.stock.materials,paced.state.stock.materials-game.legacyCost.materials);
assert.equal(game.dedicateLegacy(legacy,lateEconomy,capitalId),legacy);
assert.deepEqual(game.readCampaign(JSON.parse(JSON.stringify(legacy)),start).legacyCities,[capitalId]);
const royal={...paced.state,rank:"royal"};
assert.equal(game.dedicateLegacy(royal,lateEconomy,capitalId),royal);
assert.ok(game.ascensionQuote({...royal,rank:"noble"},lateEconomy).paths.some(path=>path.id==="regional-services"&&path.ready));
assert.ok(game.ascensionQuote(royal,lateEconomy).paths.some(path=>path.id==="civic-example"&&path.ready));
const summarize=({foundations,ascensions,works,milestones})=>({foundations,ascensions,
  castleInvestments:works.filter(work=>work.kind==="castle-luxury"),
  works:works.filter(work=>work.kind!=="castle-luxury").length,milestones});
const untouched=milestones.map(day=>{
  const run=opening();
  run.state=game.settleCampaign(run.state,run.realm,start+day*dayMs,true);
  return snapshot(run,day);
});
console.log(JSON.stringify({untouched,quiet,sprint:summarize(fast),deliberate:summarize(paced),
  experiment:{sprint:summarize(experimentalSprint),deliberate:summarize(experimentalPaced)}},null,2));
