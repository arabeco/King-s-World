import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const modules=["valeEconomy","campaign","cities","foundation","expeditions","governance","valley","reignHistory"];
const {outputFiles:[bundle]}=await build({
  stdin:{contents:modules.map(name=>'export * from "./native-app/prototype/'+name+'";').join("\n"),
    resolveDir:fileURLToPath(new URL("../",import.meta.url))},
  bundle:true,write:false,platform:"node",format:"esm",
});
globalThis.window={location:{search:"?jogar=1"}};
const rules=await import("data:text/javascript;base64,"+Buffer.from(bundle.text).toString("base64"));
delete globalThis.window;

const dayMs=86_400_000,start=Date.UTC(2026,0,1);
const marks=[1,7,30,90,365];
const names=["Aurora","Ponte Nova","Colina das Pedras","Bosque do Norte","Porto do Sol"];
const locations=[[17,42],[43,16],[58,30],[38,48],[52,48]];
const plans={
  construtor:{interval:25,building:["house","orchard","garden","plaza","monument"],priority:"balanced"},
  economista:{interval:26,building:["crop","mill","granary","forge","market","garden"],priority:"supply"},
  expansionista:{interval:1,building:["house","crop","garden"],priority:"balanced"},
  decorador:{interval:32,building:["garden","formal-garden","plaza","fountain","monument","cypress","flowers"],priority:"welfare"},
  explorador:{interval:26,building:["barracks","monument","garden","house"],priority:"balanced"},
  cooperativo:{interval:26,building:["market","stall","warehouse","house","garden"],priority:"trade"},
};

const variants=["current","foundation","combined"];
function simulate(style,frequency,{foundationReserve=false,variant="current"}={}) {
  const plan=plans[style], policy=style==="expansionista"?"sprint":"network";
  let world=rules.openEconomy(start,{version:1,seed:"auditoria"});
  let now=start, operations=0, firstImperial, lastFoundation=-100;
  let partner=style==="cooperativo"?rules.openEconomy(start,{version:1,seed:"vizinho"}):null;
  let trades=0, completedProject, meetings=0, lastMeeting=0;
  let foundationDeferred=0, investmentsDeferred=0, tradeWindows=0;
  const found=[], history=[], investments={};
  const realm=()=>({...world,places:rules.campaignPlaces(world.campaign.foundations)});
  function act(intent) {
    const before=world.campaign.stock;
    const next=rules.applyEconomyIntent(world,intent,now);
    if(next.error)return false;
    world=next.checkpoint;
    operations++;
    const costs=investments[intent.type]??={food:0,materials:0,gold:0};
    for(const resource of Object.keys(costs))costs[resource]+=Math.max(0,before[resource]-world.campaign.stock[resource]);
    return true;
  }
  function buildIn(city,kind,number=1) {
    if(!rules.buildingUnlocked(kind,world.campaign.rank))return false;
    if(world.pieces.filter(piece=>piece.kind===kind&&rules.contains(city.bounds,piece)).length>=number)return true;
    const price=rules.buildingCosts[kind];
    if(price&&!rules.canPay(world.campaign.stock,price))return false;
    for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++)for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
      const piece={kind,x,y,facing:0};
      if(rules.territoryError(piece,rules.clearNaturalGrowth(piece,world.pieces,realm().places),realm().places))continue;
      if(act({...piece,type:"build"}))return true;
    }
    return false;
  }
  function foundCity(day) {
    const index=world.campaign.foundations.length;
    if(index>=names.length||day-lastFoundation<plan.interval||!rules.canPay(world.campaign.stock,rules.foundationCost))return;
    const surcharge={food:variant==="current"?0:12*index,materials:variant==="current"?0:36*index,gold:0};
    const required=Object.fromEntries(Object.keys(surcharge).map(key=>[key,rules.foundationCost[key]+surcharge[key]]));
    if(!rules.canPay(world.campaign.stock,required)){foundationDeferred++;return;}
    if(foundationReserve&&index>0){
      const stock=world.campaign.stock;
      const territory=realm();
      const latest=territory.places.at(-1);
      const profiles=rules.realmEconomy(territory).map(row=>({id:row.city.id,...rules.cityStatus(world.campaign,row)}));
      const home=profiles.find(row=>row.id===latest.id);
      const provisioned=profiles.filter(row=>row.connected).reduce((sum,row)=>sum+row.food-row.demand,0)>=0;
      if(!home?.connected||home.population<6||!provisioned||stock.food-rules.foundationCost.food<world.campaign.reserve.food||
          stock.materials-rules.foundationCost.materials<world.campaign.reserve.materials)return;
    }
    for(const [x,y] of [...locations,...Array.from({length:25},(_,i)=>[8+i%5*11,8+Math.floor(i/5)*11])]){
      if(act({type:"found",x,y,name:names[index]})){
        world.campaign=rules.spend(world.campaign,surcharge);
        investments.found.food+=surcharge.food;
        investments.found.materials+=surcharge.materials;
        found.push(day);lastFoundation=day;return;
      }
    }
  }
  function session(day) {
    foundCity(day);
    const {places}=realm();
    for(const [i,city] of places.entries()){
      if(!world.council[city.id]?.governor){
        for(const hero of (i===0?["maelis","mira","victor","tomas","talia"]:["mira","victor","tomas","talia","maelis"])){
          if(act({type:"policy",city:city.id,policy:{governor:hero,priority:plan.priority,budget:8}}))break;
        }
      }
      buildIn(city,"house",2);
      buildIn(city,"crop",1);
      buildIn(city,"garden",policy==="sprint"?3:2);
      if(policy==="network"&&day>=5){
        buildIn(city,i%3===0?"forge":i%3===1?"mill":"market");
        buildIn(city,i%3===1?"orchard":"fountain");
        if(day>=18){buildIn(city,"formal-garden");buildIn(city,"monument");}
      }
    }
    if(act({type:"ascend"})&&world.campaign.rank==="imperial")firstImperial=day;
    const castle=world.pieces.find(piece=>piece.kind==="citadel");
    if(castle.luxury!==world.campaign.rank)act({...castle,type:"luxury",luxury:world.campaign.rank});
    if(policy==="sprint"||day<7)return;
    const city=places[Math.floor(day/frequency)%places.length];
    const cycle=Math.floor(day/Math.max(frequency,1));
    const kind=plan.building[cycle%plan.building.length];
    const count=world.pieces.filter(piece=>piece.kind===kind&&rules.contains(city.bounds,piece)).length;
    const improved=world.pieces.find(piece=>rules.contains(city.bounds,piece)&&rules.hasDevelopment(piece.kind)&&
      (piece.stage??"rustic")!=="prosperous");
    const refined=world.pieces.find(piece=>piece.kind!=="citadel"&&rules.contains(city.bounds,piece)&&rules.supportsLuxury(piece.kind)&&
      rules.luxuryOrder.indexOf(piece.luxury??"rustic")<rules.luxuryOrder.indexOf(world.campaign.rank));
    const actions=[];
    if(style==="economista"&&improved) actions.push(()=>act({...improved,type:"stage",stage:rules.stageOrder[rules.stageOrder.indexOf(improved.stage??"rustic")+1]}));
    if((style==="decorador"||style==="construtor")&&refined)actions.push(()=>act({...refined,type:"luxury",luxury:world.campaign.rank}));
    if(style==="cooperativo"||style==="economista"){
      const road=world.roads.find(route=>route.material!=="imperial");
      if(road){
        const material=world.campaign.rank==="imperial"?"imperial":
          world.campaign.rank==="royal"||world.campaign.rank==="noble"?"stone":"gravel";
        if(road.material!==material)actions.push(()=>act({type:"road",road:{...road,material}}));
      }
    }
    actions.push(()=>buildIn(city,kind,Math.min(count+1,style==="decorador"?9:5)));
    if(world.campaign.rank==="imperial")actions.push(()=>act({type:"legacy",city:city.id}));
    if(variant==="combined"&&actions.length>1){
      const ordered=cycle%2===0?actions:[...actions].reverse();
      const selected=ordered.findIndex(action=>action());
      if(selected>=0)investmentsDeferred+=ordered.length-selected-1;
    }else for(const action of actions)action();
    if(partner&&day-lastMeeting>=30)meetPartner(day);
    if(style==="explorador"){
      const adventure=world.campaign.adventure;
      if(adventure.discoveries.bridge){act({type:"exhibit",city:city.id});return;}
      if(adventure.order){act({type:"field",choice:"document"});return;}
      if(!adventure.crews.includes("scouts"))act({type:"crew",crew:"scouts"});
      const current=realm();
      const [garrison]=rules.garrisons(current);
      if(garrison){
        for(const candidate of ["victor","talia","tomas","mira"]) {
          if(!Object.values(world.council).some(policy=>policy.governor===candidate))act({type:"hire",hero:candidate});
        }
        const [hero]=rules.freeHeroes(world.campaign,current);
        if(hero)act({type:"launch",city:garrison.id,objective:"survey",hero,crew:"scouts"});
      }
    }
  }
  // Exchange arithmetic mirrors the ledger rules. The browser suite covers the actual transactions.
  function meetPartner(day) {
    meetings++;
    lastMeeting=day;
    partner=rules.settleEconomy(partner,now);
    const smith=partner.pieces.find(piece=>piece.kind==="forge");
    if(smith&&(smith.stage??"rustic")!=="prosperous"){
      const stage=rules.stageOrder[rules.stageOrder.indexOf(smith.stage??"rustic")+1];
      const upgrade=rules.applyEconomyIntent(partner,{...smith,type:"stage",stage},now);
      if(!upgrade.error)partner=upgrade.checkpoint;
    }
    const mine=world.campaign.stock, theirs=partner.campaign.stock;
    const myCap=rules.economyCapacity(world), theirCap=rules.economyCapacity(partner);
    const offers=[{give:"gold",want:"materials",pay:4,receive:8}];
    if(variant==="combined")offers.push(
      {give:"food",want:"materials",pay:8,receive:8},
      {give:"gold",want:"food",pay:4,receive:8},
      {give:"materials",want:"gold",pay:8,receive:4},
      {give:"materials",want:"food",pay:8,receive:8});
    const offer=offers.find(({give,want,pay,receive})=>mine[give]>=pay&&theirs[want]>=receive&&
      mine[want]+receive<=myCap[want]&&theirs[give]+pay<=theirCap[give]);
    if(offer){
      const {give,want,pay,receive}=offer;
      tradeWindows++;
      world.campaign={...world.campaign,stock:{...mine,[give]:mine[give]-pay,[want]:mine[want]+receive}};
      partner.campaign={...partner.campaign,stock:{...theirs,[give]:theirs[give]+pay,[want]:theirs[want]-receive}};
      trades++;
    }
    if(day>=90&&!completedProject){
      const contribution={food:12,materials:16,gold:6};
      const local=rules.spend(world.campaign,contribution), neighbor=rules.spend(partner.campaign,contribution);
      if(local&&neighbor){world.campaign=local;partner.campaign=neighbor;completedProject=day;}
    }
  }
  function report(day) {
    const {campaign,pieces,roads}=world;
    const economy=rules.realmEconomy(realm());
    const stats=economy.map(row=>rules.cityStatus(campaign,row));
    const capacity=rules.economyCapacity(world);
    const round=n=>Math.round(n*100)/100;
    return {day,rank:campaign.rank,firstImperial,operations,cities:economy.length,connected:stats.filter(row=>row.connected).length,
      creditedDays:round(campaign.simulatedHours/24),population:round(stats.reduce((sum,row)=>sum+row.population,0)),
      stock:Object.fromEntries(Object.entries(campaign.stock).map(([k,v])=>[k,round(v)])),capacity,
      foodPerHour:round(stats.reduce((sum,row)=>sum+row.food-row.demand,0)),
      materialsPerHour:round(stats.reduce((sum,row)=>sum+row.materials,0)),goldPerHour:round(stats.reduce((sum,row)=>sum+row.gold,0)),
      builtPieces:pieces.filter(piece=>!piece.natural&&economy.some(row=>rules.contains(row.city.bounds,piece))).length,
      upgraded:pieces.filter(piece=>piece.stage&&piece.stage!=="rustic").length,
      luxury:pieces.filter(piece=>piece.luxury&&piece.luxury!=="rustic").length,
      paved:roads.filter(route=>route.material!=="earth").length,
      artworks:pieces.filter(piece=>["garden","formal-garden","plaza","fountain","monument","flowers","cypress"].includes(piece.kind)).length,
      legacy:campaign.legacyCities.length, discovery:campaign.adventure.discoveries.bridge?.object,
      exhibit:Boolean(campaign.adventure.discoveries.bridge?.showcase),
      mandates:campaign.decisions.filter(action=>action.delegated).length,
      matureMandateComparison:day===365?compareMandates():undefined,
      foundationDeferred,investmentsDeferred,
      cooperation:partner?{meetings,trades,tradeWindows,completedProject}:undefined,
      investments:structuredClone(investments)};
  }
  function compareMandates() {
    const at=now+3*dayMs;
    const results=[world,{...world,council:{}}].map(checkpoint=>{
      const settled=rules.settleEconomy(checkpoint,at);
      const places=rules.campaignPlaces(settled.campaign.foundations);
      const stats=rules.realmEconomy({...settled,places}).map(row=>rules.cityStatus(settled.campaign,row));
      return {stock:settled.campaign.stock,
        meanSatisfaction:stats.reduce((sum,row)=>sum+row.satisfaction,0)/stats.length,
        netFood:stats.reduce((sum,row)=>sum+row.food-row.demand,0),
        mandates:settled.campaign.decisions.filter(d=>d.delegated&&d.at>world.campaign.simulatedHours).length};
    });
    return {withGovernors:results[0],withoutGovernors:results[1]};
  }
  for(let day=0;day<=365;day++){
    now=start+day*dayMs;
    if(day%frequency===0||day===365){
      world=rules.settleEconomy(world,now);
      session(day);
    }
    if(marks.includes(day))history.push(report(day));
  }
  return {style,frequency,variant,found,history};
}
const results=variants.flatMap(variant=>Object.keys(plans).flatMap(style=>[1,7,30].map(frequency=>simulate(style,frequency,{variant}))));
const initial=rules.openEconomy(start);
const gap=rules.settleEconomy(initial,start+45*dayMs).campaign.simulatedHours/24;
const foundationTest=[1,7].map(frequency=>{
  const current=results.find(run=>run.variant==="current"&&run.style==="expansionista"&&run.frequency===frequency);
  const trial=simulate("expansionista",frequency,{foundationReserve:true});
  return {frequency,current:current.found,trial:trial.found};
});
console.log(JSON.stringify({results,foundationTest,daysCreditedAfter45:gap,checkpoints:marks},null,2));
