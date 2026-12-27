import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { compareSovereigns } from "./soberanos-25d.mjs";

const modules=["campaign","foundation","cities","governance","territorialRoads","valley","reignHistory","expeditions","urbanInvestment"];
const {outputFiles}=await build({
  stdin:{
    contents:modules.map(name=>`export * from "./native-app/prototype/${name}";`).join("\n"),
    resolveDir:fileURLToPath(new URL("../",import.meta.url)),
  },
  bundle:true,write:false,platform:"node",format:"esm",
});
const game=await import("data:text/javascript;base64,"+
  Buffer.from(outputFiles[0].text+"\n//# sourceURL=vale-jornada-motor.js").toString("base64"));
const input=process.argv.find(arg=>arg.startsWith("--reinado="))?.slice(10);
const output=process.argv.find(arg=>arg.startsWith("--salvar="))?.slice(9);
assert.equal(Boolean(input),Boolean(output),"Informe o save da primeira obra e o destino do reinado consolidado.");
const startingSave=input?JSON.parse(await readFile(input,"utf8")):undefined;
const start=startingSave?.campaign.settledAt??Date.UTC(2026,0,1);
const dayMs=86_400_000;
const seed=startingSave?.valleySeed??{version:3,seed:"vale-dos-freixos"};
const sites=[
  {x:72,y:18,name:"Ponte dos Freixos",territory:"full"},
  {x:16,y:58,name:"Campos do Oeste",territory:"full"},
  {x:76,y:84,name:"Figueira",territory:"full"},
  {x:109,y:104,name:"Vila dos Lagos",territory:"full"},
];
const profiles=[
  ["mira","welfare"],["victor","trade"],["maelis","supply"],["tomas","balanced"],["elara","welfare"],
];
const checkpoints=[1,7,30,90,180,365];
const resources=["food","materials","gold"];
const round=n=>Number(n.toFixed(2));

function found(run,day){
  let record=sites[run.foundations.length];
  if(!record||!game.canPay(run.state.stock,game.foundationCost))return;
  const realm=run.realm;
  const planAt=site=>game.planFoundation(site,realm.places,realm.pieces,realm.roads);
  let plan=planAt(record);
  if(startingSave&&"error" in plan){
    // The opening save can have any seed. Try nearby land first.
    const nearby=Array.from({length:81},(_,i)=>({...record,x:record.x+(i%9-4)*3,y:record.y+(Math.floor(i/9)-4)*3}))
      .sort((a,b)=>Math.hypot(a.x-record.x,a.y-record.y)-Math.hypot(b.x-record.x,b.y-record.y));
    for(const candidate of nearby){
      if(candidate.x<12||candidate.y<12||candidate.x>115||candidate.y>115)continue;
      plan=planAt(candidate);
      if(!("error" in plan)){record=candidate;break;}
    }
  }
  assert.ok(!("error" in plan),`${record.name}: ${plan.error}`);
  const city=plan.city;
  const paid=game.spend(run.state,game.foundationCost);
  run.state=game.registerCity({...paid,foundations:[...paid.foundations,record],
    residents:{...paid.residents,[city.id]:{population:3,satisfaction:72}}},city.id,3);
  realm.pieces=plan.pieces;
  realm.places.push(city);
  realm.roads.push(plan.road);
  run.foundations.push({day,city:city.name});
}

function buildTo(run,city,kind,target,day){
  const {realm}=run;
  let count=realm.pieces.filter(piece=>piece.kind===kind&&game.contains(city.bounds,piece)).length;
  const cost=game.buildingCosts[kind]??{food:0,materials:0,gold:0};
  if(count>=target||!game.buildingUnlocked(kind,run.state.rank))return;
  const {min,max}=city.bounds;
  for(let y=min.y;y<=max.y&&count<target;y++)for(let x=min.x;x<=max.x&&count<target;x++){
    if(!game.canPay(run.state.stock,cost))return;
    const piece={kind,x,y,facing:0};
    const land=game.clearNaturalGrowth(piece,realm.pieces,realm.places);
    if(game.territoryError(piece,land,realm.places)||game.constructionSiteError(piece,land))continue;
    const pieces=[...land,piece];
    const anchors=game.roadAnchors(pieces,realm.places);
    if(realm.roads.some(road=>game.roadError(road,pieces,anchors,realm.places)))continue;
    run.state=game.registerWork(game.spend(run.state,cost),city.id,kind,realm.council[city.id]?.governor);
    realm.pieces=pieces;
    run.works.push({day,city:city.name,kind});
    count++;
  }
}

function appoint(run,withGovernors){
  for(const [index,city] of run.realm.places.entries()){
    const [hero,priority]=profiles[index];
    const invited=withGovernors?game.inviteHero(run.state,hero):run.state;
    const governor=withGovernors&&invited.history.court[hero]?.invitedAt!==undefined?hero:null;
    if(governor&&run.realm.council[city.id]?.governor!==governor)
      run.state=game.registerAppointment(invited,city.id,governor);
    run.realm.council=game.updatePolicy(run.realm.council,city.id,{governor,priority,budget:0},run.realm.places);
  }
}

function refine(run,city,kind,day){
  const index=run.realm.pieces.findIndex(piece=>piece.kind===kind&&game.contains(city.bounds,piece));
  if(index<0||(run.realm.pieces[index].luxury??"rustic")===run.state.rank)return;
  const paid=game.spend(run.state,game.luxuryCost(run.state.rank));
  if(!paid)return;
  run.state=paid;
  run.realm.pieces[index]={...run.realm.pieces[index],luxury:run.state.rank};
  run.finishes.push({day,city:city.name,kind,rank:run.state.rank});
}

function cityWork(run,day,strategy){
  for(const [index,city] of run.realm.places.entries()){
    buildTo(run,city,"house",3,day);
    buildTo(run,city,"crop",index===2?4:1,day);
    buildTo(run,city,"garden",strategy==="repeticao"?3:1,day);
    if(strategy==="repeticao")continue;
    buildTo(run,city,"fountain",1,day);
    const specialty=[
      [["library",1],["monument",1],["formal-garden",1]],
      [["market",1],["stall",2]],
      [["mill",2],["granary",1],["orchard",2]],
      [["forge",2],["guildhall",1]],
      [["infirmary",1],["orchard",1]],
    ][index];
    for(const [kind,amount] of specialty)buildTo(run,city,kind,amount,day);
    if(strategy==="civico")buildTo(run,city,"library",1,day);
    if(strategy==="bairro"&&run.state.rank==="royal"){
      const stats=game.realmEconomy(run.realm).find(entry=>entry.city.id===city.id);
      if(game.cityStatus(run.state,stats).structuralSatisfaction<82)buildTo(run,city,"infirmary",1,day);
    }
  }
  if(strategy==="bairro"&&run.state.rank!=="rustic"){
    const route=run.realm.roads.find(road=>road.id===run.realm.places[1]?.id&&road.material==="earth");
    const paid=route&&game.spend(run.state,game.pavementCost("earth","gravel"));
    if(paid){
      run.state=paid;
      run.realm.roads=run.realm.roads.map(road=>road===route?{...road,material:"gravel"}:road);
      run.caravans.push({day,city:run.realm.places[1].name});
    }
  }
}

function reviewMandates(run,day){
  const proposals=game.mandateProposals(run.state,run.realm);
  for(const proposal of proposals)run.proposals[proposal.kind]=(run.proposals[proposal.kind]??0)+1;
  const preferred=proposals.find(proposal=>proposal.kind==="provisions"||proposal.kind==="works");
  if(!preferred)return;
  const next=game.approveMandate(run.state,run.realm,preferred.cityId,preferred.kind);
  if(next!==run.state)run.approvals.push({day,kind:preferred.kind,cost:preferred.cost,reward:preferred.reward});
  run.state=next;
}

function afterImperial(run,day){
  const {realm}=run;
  // One elective project per eligible city in each monthly window, without a calendar rule in the game.
  const elapsed=day-run.ascensions.find(entry=>entry.rank==="imperial").day;
  const cycle=Math.floor(elapsed/30);
  if(run.lateCycle!==cycle){
    run.lateCycle=cycle;
    for(const city of realm.places){
      if(cycle===0)buildTo(run,city,"formal-garden",1,day);
      if(cycle===1)buildTo(run,city,"monument",1,day);
      if(cycle===2)buildTo(run,city,"palace",1,day);
      if(cycle>=3&&cycle<=5)buildTo(run,city,"flowers",cycle-1,day);
      if(cycle<=5)refine(run,city,"house",day);
      const legacy=game.dedicateLegacy(run.state,game.realmEconomy(realm),city.id);
      if(legacy!==run.state)run.legacies.push({day,city:city.name});
      run.state=legacy;
    }
  }
  const capital=realm.places[0];
  if(!run.state.adventure.discoveries.bridge){
    buildTo(run,capital,"barracks",1,day);
    run.state=game.inviteHero(run.state,"talia");
    run.state=game.recruitCrew(run.state,realm,"guard");
    run.state=game.launchJourney(run.state,realm,"bridge",capital.id,"talia","guard","survey");
    run.state=game.chooseInField(run.state,"cross");
  }else{
    run.state=game.exhibitDiscovery(run.state,realm,"bridge",capital.id);
  }
}

const portfolioOrder=["civic","trade","gardens"];
function considerPortfolio(run,day){
  const {state,realm}=run;
  const options=realm.places.flatMap(city=>portfolioOrder.map(id=>({city,id,quote:game.quoteUrbanInvestment(state,realm.pieces,city,id)})))
    .filter(option=>option.quote.targets.length>=2);
  if(!options.length)return;
  run.portfolioChecks++;
  const total={food:0,materials:0,gold:0};
  const seen=new Set();
  for(const {quote} of options)for(const piece of quote.targets){
    if(seen.has(piece))continue;
    seen.add(piece);
    const cost=game.luxuryCost("imperial");
    total.materials+=cost.materials;
    total.gold+=cost.gold;
  }
  if(options.length>1&&!game.canPay(state.stock,total))run.competingReturns++;
  const choice=options.find(option=>option.quote.reachable);
  if(!choice){
    run.unfundedReturns++;
    return;
  }
  const finished=game.completeUrbanInvestment(state,realm.pieces,choice.city,choice.id);
  assert.ok(finished);
  run.state=finished.state;
  realm.pieces=finished.pieces;
  run.investments.push({day,city:choice.city.name,project:choice.id,count:finished.quote.targets.length,cost:finished.quote.cost});
}

function prepareImperialPortfolio(run,day){
  const [capital,trade,,craft]=run.realm.places;
  if(!capital||!trade||!craft)return;
  buildTo(run,capital,"palace",1,day);
  buildTo(run,trade,"plaza",1,day);
  buildTo(run,trade,"theater",1,day);
  buildTo(run,craft,"library",1,day);
  buildTo(run,craft,"formal-garden",1,day);
}

function sample(run,day){
  const {state,realm}=run;
  const economy=game.realmEconomy(realm);
  const capacity=game.capacities(economy);
  const capped=resources.filter(key=>state.stock[key]>=capacity[key]-.01);
  const quote=game.ascensionQuote(state,economy);
  const cities=economy.map(stats=>{
    const status=game.cityStatus(state,stats);
    return {city:stats.city.name,residents:Math.floor(status.population+.0001),satisfaction:round(status.structuralSatisfaction),
      food:round(status.food-status.demand),materials:round(status.materials),gold:round(status.gold),
      governor:realm.council[stats.city.id]?.governor??null,services:stats.serviceTypes,landmarks:stats.landmarkTypes};
  });
  return {day,rank:state.rank,creditedDays:round(state.simulatedHours/24),
    stock:Object.fromEntries(resources.map(key=>[key,round(state.stock[key])])),capacity,capped,cities,
    next:quote&&{rank:quote.target,eligible:quote.qualified,required:quote.cities,
      ready:(quote.paths??[]).filter(path=>path.ready).map(path=>path.id)},
  };
}

function play({cadence,strategy,withGovernors=true,pause=false,portfolio=false,readinessTrial=false}){
  return game.withValleyGeography(seed,()=>{
    const initial=startingSave?structuredClone(startingSave):null;
    const realm=initial?{pieces:initial.pieces,roads:initial.roads,places:game.campaignPlaces(initial.campaign.foundations),council:initial.council,valleySeed:seed}:
      {...game.campaignOpening(seed),places:game.campaignPlaces([]),council:{},valleySeed:seed};
    const run={realm,state:initial?.campaign??game.newCampaign(start),foundations:[],ascensions:[],works:[],finishes:[],legacies:[],
      samples:[],returns:0,saturatedReturns:0,saturatedAfterImperial:0,returnsAfterImperial:0,firstSaturation:null,firstIdleAfterImperial:null,
      proposals:{},approvals:[],caravans:[],investments:[],portfolioChecks:0,competingReturns:0,unfundedReturns:0};
    let lastVisit=0;
    for(let day=0;day<=365;day++){
      const returning=day%cadence===0&&(!pause||day<=7||day>=98);
      if(!returning&&!checkpoints.includes(day))continue;
      if(returning){
        lastVisit=day;
        run.state=game.settleCampaign(run.state,realm,start+day*dayMs,true);
        const before=sample(run,day);
        if(day){
          run.returns++;
          if(before.capped.length===3){
            run.firstSaturation??=day;
            run.saturatedReturns++;
          }
          if(before.rank==="imperial"){
            run.returnsAfterImperial++;
            if(before.capped.length===3)run.saturatedAfterImperial++;
          }
        }
        const previous={works:run.works.length,finishes:run.finishes.length,legacies:run.legacies.length,
          adventures:run.state.adventure,investments:run.investments.length};
        if(run.state.rank!=="imperial"){
          if(strategy!=="civico"||day>=run.foundations.length*12)found(run,day);
          appoint(run,withGovernors);
          cityWork(run,day,strategy);
          if(readinessTrial&&run.state.rank==="royal")prepareImperialPortfolio(run,day);
          reviewMandates(run,day);
          const economy=game.realmEconomy(realm);
          const quote=game.ascensionQuote(run.state,economy);
          const trialsMet=!readinessTrial||quote?.target!=="imperial"||
            (economy.filter(city=>city.connected&&city.landmarkTypes>=2).length>=2&&
              economy.some(city=>city.city.id!=="capital"&&city.connected&&city.market&&city.routeQuality>=2));
          const promoted=trialsMet?game.celebrateAscension(run.state,economy):run.state;
          if(promoted!==run.state){
            run.ascensions.push({day,rank:promoted.rank,paths:(quote.paths??[]).filter(path=>path.ready).map(path=>path.id)});
            run.state=promoted;
          }
          refine(run,realm.places[0],"citadel",day);
        }else{
          refine(run,realm.places[0],"citadel",day);
          if(portfolio)considerPortfolio(run,day);
          afterImperial(run,day);
        }
        if(before.rank==="imperial"&&run.works.length===previous.works&&run.finishes.length===previous.finishes&&
          run.legacies.length===previous.legacies&&run.state.adventure===previous.adventures&&
          run.investments.length===previous.investments)run.firstIdleAfterImperial??=day;
      }
      if(checkpoints.includes(day))run.samples.push({...sample(run,day),visit: returning});
    }
    const end=sample(run,365);
    const actualEconomy=game.realmEconomy(realm);
    const comparison=game.realmEconomy({...realm,council:Object.fromEntries(Object.entries(realm.council)
      .map(([id,policy])=>[id,{...policy,governor:null}]))}).map(stats=>{
      const actual=end.cities.find(city=>city.city===stats.city.name);
      const baseline=game.cityStatus(run.state,stats);
      return {city:stats.city.name,governor:actual.governor,bonusFood:round(actual.food-(baseline.food-baseline.demand)),
        bonusMaterials:round(actual.materials-baseline.materials),bonusGold:round(actual.gold-baseline.gold),
        bonusCare:round(actualEconomy.find(city=>city.city.id===stats.city.id).care-stats.care)};
    });
    const discovery=run.state.adventure.discoveries.bridge??null;
    const publicWorks=run.state.history.archive.filter(event=>event.kind==="work"&&event.hero)
      .map(({city,building,hero,at})=>({city,building,hero,day:Math.floor(at/24)}));
    const runFinal=run.state;
    delete run.realm;
    delete run.state;
    const layout=initial&&{
      valleySeed:seed,pieces:realm.pieces,roads:realm.roads,council:realm.council,urbanStreets:initial.urbanStreets,
      architecture:initial.architecture,identity:initial.identity,campaign:runFinal,
    };
    return {...run,end,lastVisit,comparison,discovery,publicWorks,placedWorks:run.works.length,layout};
  });
}

if(process.argv.includes("--soberanos")){
  const option=(name,fallback)=>Number(process.argv.find(arg=>arg.startsWith(name+"="))?.split("=")[1]??fallback);
  const cadence=option("--cadencia",3), adaptationDay=option("--ajuste",45);
  assert.ok(Number.isInteger(cadence)&&cadence>0&&Number.isInteger(adaptationDay)&&adaptationDay>=0);
  console.log(JSON.stringify(compareSovereigns({game,seed,start,dayMs,found,buildTo,adapt:process.argv.includes("--adaptar"),
    cadence,adaptationDay,afterImperialExploration:process.argv.includes("--explorar-pos"),
    paveOnRoyal:process.argv.includes("--pavimentar-no-real")}),null,2));
  process.exit(0);
}

if(startingSave){
  assert.equal(startingSave.campaign.rank,"rustic");
  assert.equal(startingSave.campaign.foundations.length,0);
  assert.ok(startingSave.pieces.some(piece=>piece.kind==="house"));
  const {layout,...journey}=play({cadence:7,strategy:"bairro",portfolio:true});
  assert.ok(layout);
  assert.deepEqual(journey.ascensions.map(record=>record.rank),game.luxuryOrder.slice(1),JSON.stringify(journey.end));
  assert.equal(journey.end.cities.length,5);
  assert.ok(journey.end.cities.every(city=>city.governor));
  assert.ok(journey.discovery?.showcase);
  assert.ok(journey.investments.length);
  await writeFile(output,JSON.stringify(layout));
  console.log(JSON.stringify({seed,journey},null,2));
  process.exit(0);
}

const scenarios={
  daily:play({cadence:1,strategy:"rede"}),
  weekly:play({cadence:7,strategy:"rede"}),
  civic:play({cadence:7,strategy:"civico"}),
  neighborhoods:play({cadence:1,strategy:"bairro"}),
  neighborhoodsWeekly:play({cadence:7,strategy:"bairro"}),
  neighborhoodsAfterPause:play({cadence:7,strategy:"bairro",pause:true}),
  portfolioDaily:play({cadence:1,strategy:"bairro",portfolio:true}),
  portfolioWeekly:play({cadence:7,strategy:"civico",portfolio:true}),
  portfolioAfterPause:play({cadence:7,strategy:"bairro",pause:true,portfolio:true}),
  readinessDaily:play({cadence:1,strategy:"bairro",portfolio:true,readinessTrial:true}),
  readinessWeekly:play({cadence:7,strategy:"bairro",portfolio:true,readinessTrial:true}),
  pause:play({cadence:7,strategy:"rede",pause:true}),
  repetition:play({cadence:1,strategy:"repeticao"}),
  withoutGovernors:play({cadence:7,strategy:"rede",withGovernors:false}),
};
assert.ok(scenarios.daily.returns>scenarios.weekly.returns);
assert.ok(scenarios.pause.end.creditedDays<scenarios.weekly.end.creditedDays);
assert.ok(Object.values(scenarios).every(run=>run.foundations.length<=4));
for(const run of [scenarios.civic,scenarios.neighborhoods,scenarios.neighborhoodsAfterPause]){
  assert.deepEqual(run.ascensions.map(event=>event.rank),game.luxuryOrder.slice(1));
  assert.ok(run.legacies.length>0&&run.returnsAfterImperial>0);
  assert.ok(run.discovery?.showcase);
}
for(const run of [scenarios.portfolioDaily,scenarios.portfolioWeekly,scenarios.portfolioAfterPause]){
  assert.equal(run.end.rank,"imperial");
  assert.ok(run.investments.length>0);
  assert.ok(run.competingReturns>0);
  assert.ok(run.publicWorks.length>0);
}
console.log(JSON.stringify({seed,scenarios},null,2));
