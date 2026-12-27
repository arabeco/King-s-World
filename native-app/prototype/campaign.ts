import {armyAt,armyUpkeep,readArmy,advanceArmy,type Army} from "./army";
import { urbanUnlocked, type UrbanMaterial } from "./urbanEditor";
import {requestContact} from "./requestPeople";
import {isPerson,type Person} from "./villagers";
import {governorsFor} from "./governance";
import {newCast,readCast,meetEarly,encounterRoll,type Cast} from "./encounters";
import {affinity,cityStories,competency,storyIds,storyText} from "./cityAffinity";
import {bondOf,reliable} from "./morale";
import {readPeople,type People} from "./villagers";
import {changeBond,readBonds,riverBenefits} from "./riverStory";
import { isSpecialty,townBonus } from "./cityType";
import type { ValleySeed } from "./valleyGeography";
import { contains, foundedCity, type City, type Foundation } from "./cities";
import { foundationPieces } from "./foundation";
import { defaultPolicy, governors, priorities, type Council, type Policy } from "./governance";
import { resolveRoadPoints, roadAnchors, roadError, type RoadMaterial, type RoadPoint, type TerritoryRoad } from "./territorialRoads";
import { cellsOf, footprint, constructionSiteError, isBridgeKind, withValleyGeography, luxuryLevels, type Kind, type Luxury, type Piece, type Stage } from "./valley";
import { buildingRule, buildingRules } from "./buildingCatalog";
import { chronicleFact, openingHistory, progressHistory, readHistory, recordDeed, type ReignHistory } from "./reignHistory";
import { journeyReturn, readAdventure, type Adventure, type Discovery, type Journey } from "./expeditions";

export const resources = {food:"Alimentos",materials:"Materiais",gold:"Ouro"} as const;
export type Resource = keyof typeof resources;
export type Stock = Record<Resource,number>;
const productionFormat=new Intl.NumberFormat("pt-BR",{maximumFractionDigits:1});
export const formatProduction=(rate:number)=>productionFormat.format(rate);
export const defaultReserve: Stock = {food:24,materials:18,gold:15};
export const offlineLimitHours = 30*24;
const mandateInterval = 8;
const decisionHistoryLimit = 300;
const keys = Object.keys(resources) as Resource[];
const hour = 3600000;
const zero: Stock = {food:0,materials:0,gold:0};
export const foundationCostFor=(cities:number):Stock=>({food:60+20*Math.max(1,cities),materials:85+35*Math.max(1,cities),gold:40+20*Math.max(1,cities)});
export const foundationCost:Stock=foundationCostFor(1);
export type FoundationCheck={id:"housing"|"people"|"governor"|"water"|"council"|"supply"|"routes"|"colony"|"storage";building?:"granary"|"warehouse"|"bank";label:string;why:string;ready:boolean;city?:City["id"];current?:number;target?:number};
export function foundationQuote(state:Campaign,economy:ReturnType<typeof realmEconomy>){
 const capital=economy.find(t=>t.city.id==="capital");
 const count=economy.length,cost=foundationCostFor(count);
 const population=capital?cityStatus(state,capital).population:0;
 const civilians=population-armyAt(state,"capital").soldiers;
 const linked=economy.filter(t=>t.connected);
 const surplus=linked.reduce((sum,t)=>{const p=cityStatus(state,t);return sum+p.food-p.demand},0);
 const answered=!!state.riverPath?.length||state.decisions.some(d=>!d.delegated)||
   !!state.councilLog?.some(d=>d.answer!=="later");
 const colony=economy.find(t=>t.city.id!=="capital"&&(!t.governor||!t.waterService||cityStatus(state,t).population<6));
 const checks:FoundationCheck[]=[
  {id:"housing",label:"16 vagas na Capital",why:"Acolher famílias antes de enviar colonos.",ready:(capital?.housing??0)>=16,city:"capital",current:capital?.housing??0,target:16},
  {id:"people",label:"12 moradores e 3 civis para partir",why:"Três moradores mudam para a nova cidade; ao menos quatro civis ficam.",ready:population>=12&&civilians>=7,city:"capital",current:Math.floor(population),target:12},
  {id:"governor",label:"Um governador na Capital",why:"A Capital precisa continuar governada enquanto o reino cresce.",ready:!!capital?.governor,city:"capital"},
  {id:"water",label:"Água para a Capital",why:"Serviços permanentes sustentam a satisfação e a chegada de moradores.",ready:!!capital?.waterService,city:"capital"},
  {id:"council",label:"Uma decisão atendida",why:"Conheça a Mesa e escolha o rumo do reino antes de expandir.",ready:answered,city:"capital"},
  {id:"supply",label:"Excedente de 2 alimentos por hora",why:"A rede precisa alimentar a nova cidade sem esvaziar a despensa.",ready:surplus>=2-1e-7,current:Math.round(surplus*10)/10,target:2},
  {id:"routes",label:"Todas as cidades conectadas",why:"Uma cidade isolada não recebe as reservas do reino.",ready:linked.length===count},
 ];
 if(count>1)checks.push({id:"colony",label:colony?"Consolidar "+colony.city.name:"Cidades com governo, água e seis moradores",
   why:"Cuide dos povoados já fundados antes de abrir outra frente.",ready:!colony,city:colony?.city.id});
 const budget={food:cost.food+state.reserve.food,materials:cost.materials+state.reserve.materials,gold:cost.gold+state.reserve.gold};
 const capacity=capacities(economy),missingStorage=keys.find(key=>capacity[key]+1e-7<budget[key]);
 checks.push({id:"storage",label:missingStorage?"Ampliar reserva de "+resources[missingStorage].toLocaleLowerCase("pt-BR"):"Espaço para as provisões",why:missingStorage?"A reserva comporta "+capacity[missingStorage]+", mas a partida precisa de "+budget[missingStorage]+" incluindo segurança. Amplie o estoque para não esperar por um valor impossível.":"A caravana e a reserva de segurança cabem nos estoques atuais.",ready:!missingStorage,city:"capital",building:missingStorage==="materials"?"warehouse":missingStorage==="gold"?"bank":"granary"});
 const prepared=checks.every(c=>c.ready),affordable=canPay(state.stock,budget);
 return {count,cost,budget,checks,prepared,affordable,available:count<5&&prepared&&affordable,surplus,settlers:3};
}
export function foundationResidents(state:Campaign,id:City["id"]):Campaign["residents"]{
 const home=state.residents.capital;
 return {...state.residents,...(home?{capital:{...home,population:Math.max(0,home.population-3)}}:{}),[id]:startingResidents()};
}
export const startingResidents=()=>({population:3,satisfaction:72});
export const legacyCost: Stock = {food:0,materials:60,gold:40};
export const buildingCosts: Partial<Record<Kind,Stock>> = {
  ...Object.fromEntries(Object.entries(buildingRules).map(([kind,{materials,gold}])=>[kind,{food:0,materials,gold}])),
};
export const luxuryOrder = Object.keys(luxuryLevels) as Luxury[];
export const buildingUnlocked = (kind:Kind,rank:Luxury) => (kind==="road"||kind==="stone"||kind==="marble"||kind==="inlaid-stone")
  ?urbanUnlocked(kind as UrbanMaterial,rank):luxuryOrder.indexOf(rank)>=luxuryOrder.indexOf(buildingRule(kind)?.unlock??"rustic");
export const roadGrades:Record<RoadMaterial,number> = {earth:1,gravel:2,stone:3,imperial:4};
export const roadUnlock:Record<RoadMaterial,Luxury> = {earth:"rustic",gravel:"prosperous",stone:"noble",imperial:"imperial"};
export function pavementCost(from:RoadMaterial,to:RoadMaterial):Stock {
  const step=Math.max(0,roadGrades[to]-roadGrades[from]);
  return {food:0,materials:step*14,gold:step*3};
}
export const stageOrder: Stage[] = ["rustic","developed","prosperous"];
export function housingCapacity({kind,stage}:Pick<Piece,"kind"|"stage">) {
  const base=kind==="house"?4:kind==="townhouse"||kind==="noblehouse"?6:0;
  return base?base+Math.max(0,stageOrder.indexOf(stage??"rustic")):0;
}
export const workCost = (stage: Stage): Stock => ({food:0,materials:12*stageOrder.indexOf(stage),gold:4*stageOrder.indexOf(stage)});
export const luxuryCost = (level: Luxury): Stock => ({food:0,materials:9*luxuryOrder.indexOf(level),gold:7*luxuryOrder.indexOf(level)});
export const canPay = (stock: Stock,cost: Stock) => keys.every(key=>stock[key]+1e-7>=cost[key]);
export const costLabel = (cost: Stock) => keys.filter(k=>cost[k]>0).map(k=>cost[k]+" "+resources[k].toLowerCase()).join(" · ") || "Sem custo";
const limit = (n: number,max: number) => Math.max(0,Math.min(n,max));
const change = (a: Stock,b: Stock,factor: number): Stock => ({food:a.food+b.food*factor,materials:a.materials+b.materials*factor,gold:a.gold+b.gold*factor});

type Citizens = { population:number; satisfaction:number; festival?:number; heldFair?:boolean };
type LocalVisit = {name:string; priority:string; governor:string|null; grown:number; satisfaction:number};
const localStories={
  ...storyText,
  convoy:["Carroças de socorro","Os lavradores da serra trazem trigo se a cidade fornecer madeira para as carroças."],
  lumber:["Mutirão de moradias","As casas estão lotadas. Os carpinteiros aceitam comida para preparar madeira para a próxima obra."],
  flour:["Farinha para a feira","O moinho tem grãos de sobra. Um padeiro quer comprar a próxima remessa de farinha."],
  timber:["Grãos por madeira","O celeiro está quase cheio. Os serradores oferecem madeira por uma remessa de grãos."],
  patrol:["Escolta da caravana","A torre avistou mercadores na estrada. Eles pagam pela escolta se o reino fornecer as rações."],
  tools:["Ferramentas da forja","Os pedreiros vizinhos querem comprar ferramentas. A forja pode usar parte dos materiais em estoque."],
  books:["Oficina de copistas","Uma escola encomendou cópias dos livros da cidade. Os escribas precisam de material para as capas."],
  quay:["Cais em reparo","Um navio chegou com uma carga de pedra. O capitão aceita ouro para consertar o cais em troca da carga."],
  clinic:["Posto de atendimento","O hospital pode abrir um plantão. Alimentos para a equipe dão alívio temporário aos moradores."],
  training:["Treino da guarnição","A guarnição recebeu um pelotão de outra cidade. A Coroa pode fornecer rações em troca de materiais de campo."],
} as const;
type StoryKind=keyof typeof localStories;
const decisionTitles = {provisions:"Encomenda de mantimentos",fair:"Feira comunitária",barter:"Venda de excedentes",
  works:"Encomenda de materiais",celebration:"Festa da cidade",market:"Mercado de colheita",
  ...Object.fromEntries(Object.entries(localStories).map(([id,[title]])=>[id,title])) as Record<StoryKind,string>};
export type DecisionKind = keyof typeof decisionTitles;
export const decisionKinds=Object.keys(decisionTitles) as DecisionKind[];
export const harvestChoice=(kind:DecisionKind)=>kind==="flour"||kind==="timber";
export const storyReason=(kind:DecisionKind)=>Object.hasOwn(localStories,kind)?localStories[kind as StoryKind][1]:undefined;
type Decision = {
  kind:DecisionKind; cityId:City["id"]; governor:keyof typeof governors; at:number;
  cost:Stock; reward:Stock; satisfaction:number; delegated:boolean; contact?:Person;
};
export type Visit = {hours:number; delta:Stock; grown:number; cities?:LocalVisit[]; since?:number};
export type CouncilTopic=DecisionKind|"report"|"delivery";
export type CouncilReply={city:City["id"];governor:keyof typeof governors;rank:Luxury;topic:CouncilTopic;
  answer:"accept"|"decline"|"later"|"ok"|"collect"};
type CouncilMark=CouncilReply & {at:number;contact?:Person};
export const councilSubject=(topic:CouncilTopic)=>topic==="timber"?"flour":topic;
export function proposalStatus(state:Campaign,proposal:Decision){
  const mark=state.councilLog?.find(item=>item.city===proposal.cityId&&
    councilSubject(item.topic)===councilSubject(proposal.kind));
  if(!mark)return;
  if(mark.answer==="decline"&&state.simulatedHours<mark.at+24)return "declined";
  if(mark.answer==="later"&&state.simulatedHours<mark.at+1)return "deferred";
}
export type Campaign = {
  army?:Army;
  cast?:Cast;
  people?:People;
  riverPath?:string;
  bondScale?:100;
  bonds?:Partial<Record<keyof typeof governors,number>>;
  councilLog?:CouncilMark[];
  startedAt?:number;
  turnBased?:boolean;
  stock:Stock; settledAt:number; simulatedHours:number; rank:Luxury; councilUsedAt:number;
  foundations:Foundation[]; residents:Partial<Record<City["id"],Citizens>>; visit?:Visit;
  reserve:Stock; decisions:Decision[]; legacyCities:City["id"][]; history:ReignHistory; adventure:Adventure;
};
export type Realm = { places:City[]; pieces:Piece[]; roads:TerritoryRoad[]; council:Council; valleySeed?:ValleySeed; mapRules?: {roadValid:(road:TerritoryRoad)=>boolean; siteError:(piece:Piece,pieces:Piece[])=>string} };
export const newCampaign = (now: number,slot=0): Campaign => ({
  startedAt:now,
  cast:newCast(now,slot),
  stock:{food:48,materials:90,gold:28}, settledAt:now, simulatedHours:0,rank:"rustic",councilUsedAt:-8,
  foundations:[],residents:{capital:{population:8,satisfaction:72}},
  reserve:{...defaultReserve},decisions:[],legacyCities:[],history:openingHistory(),adventure:readAdventure(undefined),
});

function validStockRecord(value: Stock|undefined) {
  return !!value&&keys.every(key=>Number.isFinite(value[key])&&value[key]>=0&&value[key]<100000);
}

export function readCampaign(value: unknown,now: number): Campaign {
  const initial = newCampaign(now);
  if (!value || typeof value!=="object") return initial;
  const s = value as Partial<Campaign>;
  const stock = s.stock;
  const simulatedHours=typeof s.simulatedHours==="number"&&Number.isFinite(s.simulatedHours)&&s.simulatedHours>=0 ? s.simulatedHours : 0;
  const councilLog=Array.isArray(s.councilLog)?s.councilLog.filter(m=>m&&typeof m.city==="string"&&
    Object.hasOwn(governors,m.governor)&&luxuryOrder.includes(m.rank)&&Number.isFinite(m.at)&&m.at>=0&&m.at<=simulatedHours+1e-7&&
    (m.topic==="report"?m.answer==="ok":m.topic==="delivery"?m.answer==="collect":
      decisionKinds.includes(m.topic)&&(m.answer==="later"||m.answer==="decline"))).slice(-160):[];
  const decisions=Array.isArray(s.decisions) ? s.decisions.filter(item=>item&&
    Object.hasOwn(decisionTitles,item.kind)&&Object.hasOwn(governors,item.governor)&&
    typeof item.cityId==="string"&&Number.isFinite(item.at)&&item.at>=0&&item.at<=simulatedHours+1e-7&&
    validStockRecord(item.cost)&&validStockRecord(item.reward)&&Number.isFinite(item.satisfaction)&&
    item.satisfaction>=0&&item.satisfaction<=100&&typeof item.delegated==="boolean").slice(-decisionHistoryLimit) : [];
  const lastFairs=new Map(decisions.filter(event=>event.kind==="fair").map(event=>[event.cityId as string,event]));
  const residents: Campaign["residents"] = {};
  for (const [id,item] of Object.entries(s.residents ?? {})) if (item &&
    Number.isFinite(item.population) && item.population>=0 && item.population<=5000 &&
    Number.isFinite(item.satisfaction) && item.satisfaction>=0 && item.satisfaction<=100) {
    const lastFair=lastFairs.get(id);
    const legacyBoost=item.heldFair===undefined&&lastFair
      ? Math.min(item.satisfaction,lastFair.satisfaction*Math.exp(-(simulatedHours-lastFair.at)/4)) : 0;
    const festival=legacyBoost>=.05?legacyBoost:item.festival;
    const heldFair=item.heldFair===true||!!lastFair;
    residents[id as City["id"]]={population:item.population,satisfaction:item.satisfaction-(legacyBoost>=.05?legacyBoost:0),
      festival:typeof festival==="number"&&festival>0&&festival<=10?festival:undefined,heldFair};
  }
  const foundations = Array.isArray(s.foundations) ? s.foundations.slice(0,5).filter(item=>item &&
    Number.isInteger(item.x) && Number.isInteger(item.y) && typeof item.name==="string" && item.name.length>=2 && item.name.length<=32)
    .map(({x,y,name,territory,specialty})=>({x,y,name,...(territory==="full"?{territory}:{}),
      ...(isSpecialty(specialty)?{specialty}:{})})) : [];
  const visits = s.visit;
  const visit = visits && visits.delta && keys.every(k=>Number.isFinite(visits.delta[k])) &&
    Number.isFinite(visits.hours)&&Number.isFinite(visits.grown) ? visits : undefined;
  const localVisits=Array.isArray(visit?.cities) ? visit.cities.filter(item=>item&&typeof item.name==="string"&&
    typeof item.priority==="string"&&(item.governor===null||typeof item.governor==="string")&&
    Number.isFinite(item.grown)&&Number.isFinite(item.satisfaction)).slice(0,6) : undefined;
  const history=s.history?readHistory(s.history):openingHistory();
  if(!s.history) {
    history.cities.capital={founded:0,peak:8,governors:[],works:[],vocations:[],bestRoute:0};
    for(const [rawId,people] of Object.entries(residents)) {
      const id=rawId as City["id"];
      history.cities[id]={...history.cities[id],peak:Math.floor(people.population),governors:[],works:[],vocations:[],bestRoute:0};
    }
    for(const decision of decisions) {
      const prior=history.court[decision.governor];
      history.court[decision.governor]={hours:0,deeds:(prior?.deeds??0)+1};
    }
  }
  return {
    stock:stock&&validStockRecord(stock) ? stock : initial.stock,
    settledAt:typeof s.settledAt==="number"&&Number.isFinite(s.settledAt)&&s.settledAt>=0 ? s.settledAt : now,
    simulatedHours,
    startedAt:typeof s.startedAt==="number"&&Number.isFinite(s.startedAt)&&s.startedAt>=0?s.startedAt:Math.max(0,(typeof s.settledAt==="number"?s.settledAt:now)-simulatedHours*3600000),
    ...(s.turnBased===true?{turnBased:true}:{}),
    ...(typeof s.riverPath==="string"&&/^[HB]{1,4}$/.test(s.riverPath)?{riverPath:s.riverPath}:{}),
    cast:readCast(s.cast,Object.keys(residents)),
    ...(s.people?{people:readPeople(s.people,Object.keys(residents))}:{}),
    ...(s.bonds?{bondScale:100 as const,bonds:readBonds(s.bonds,s.bondScale)}:{}),
    ...(councilLog.length?{councilLog}:{}),
    rank:s.rank&&luxuryOrder.includes(s.rank) ? s.rank : "rustic",
    councilUsedAt:typeof s.councilUsedAt==="number"&&Number.isFinite(s.councilUsedAt) ? s.councilUsedAt : -8,
    army:readArmy(s.army,Object.keys(residents)),
    residents,foundations,visit:visit ? {...visit,cities:localVisits} : undefined,
    reserve:s.reserve&&validStockRecord(s.reserve)?s.reserve:initial.reserve,decisions,
    legacyCities:Array.isArray(s.legacyCities)?[...new Set(s.legacyCities.filter(id=>typeof id==="string"))].slice(0,6):[],
    history,adventure:readAdventure(s.adventure),
  };
}

function links({places,pieces,roads,mapRules}: Realm) {
  const anchors=roadAnchors(pieces,places);
  const node=(point:RoadPoint)=>point.gate??point.x+","+point.y;
  const routes=roads.filter(road=>mapRules?mapRules.roadValid(road):!roadError(road,pieces,anchors,places)).map(road=>({
    nodes:(mapRules?road.points:resolveRoadPoints(road.points,anchors)).map(node),quality:roadGrades[road.material],
  }));
  for(const bridge of pieces.filter(piece=>isBridgeKind(piece.kind))) {
    routes.push({nodes:[node({x:bridge.x+.32,y:bridge.y+.5}),node({x:bridge.x+footprint(bridge).x-.32,y:bridge.y+.5})],
      quality:bridge.kind==="stone-bridge"?3:1});
  }
  const reachable=new Map<string,number>([["capital",4]]);
  let changed=true;
  while(changed) {
    changed=false;
    for(const route of routes) {
      const quality=Math.min(route.quality,Math.max(0,...route.nodes.map(id=>reachable.get(id)??0)));
      for(const id of route.nodes) if(quality>(reachable.get(id)??0)) {
        reachable.set(id,quality);
        changed=true;
      }
    }
  }
  return reachable;
}

function cityEconomy(city: City,pieces: Piece[],policy: Policy,siteError:(piece:Piece,pieces:Piece[])=>string=constructionSiteError) {
  let housing=0,food=0,materials=0,gold=0,care=0,granaries=0,mills=0,barracks=false;
  let infirmary=false;
  let warehouses=0,banks=0,ports=0,hospital=0;
  let school=false,library=false,plaza=false,tavern=false,tower=false,well=false,aqueduct=false,craft=false,market=false;
  const services = new Set<string>();
  const landmarks = new Set<string>();
  for(const p of pieces) {
    if(!cellsOf(p).every(cell=>contains(city.bounds,cell))) continue;
    const level = 1+Math.max(0,stageOrder.indexOf(p.stage??"rustic"));
    if(p.kind==="monument"||p.kind==="bronze-statue") landmarks.add("memorial");
    if(p.kind==="formal-garden"||p.kind==="marble-fountain") landmarks.add("public");
    if(p.kind==="palace"||p.kind==="cathedral"||p.kind==="library"||p.kind==="university"||p.kind==="theater"||p.kind==="embassy") landmarks.add("building");
    if(p.kind==="plaza") landmarks.add("public");
    switch(p.kind) {
      case "house":
      case "townhouse":
      case "noblehouse": housing+=housingCapacity(p);break;
      case "crop": food+=3+level;break;
      case "orchard": food+=2+level;break;
      case "mill": mills+=level;break;
      case "granary": granaries+=level;break;
      case "forge": materials+=3+level;craft=true;break;
      case "guildhall": materials+=2+level;gold+=1+level;craft=true;break;
      case "sawmill":
      case "quarry":
        if(!siteError(p,pieces)) {materials+=(p.kind==="quarry"?3:2)+2*level;craft=true;}
        break;
      case "warehouse": warehouses+=level;break;
      case "bank": banks+=level;break;
      case "port": if(!siteError(p,pieces)) ports+=level;break;
      case "watchtower": tower=true;break;
      case "barracks": barracks=true;break;
      case "university": school=true;library=true;services.add("institution");break;
      case "hospital": hospital+=12*level;services.add("institution");break;
      case "well": well=true;services.add("water");break;
      case "aqueduct": aqueduct=true;services.add("water");break;
      case "plaza": plaza=true;break;
      case "tavern": tavern=true;break;
      case "market": gold+=2+level;market=true;break;
      case "stall": gold+=1;break;
      case "hall":
        materials+=1;
        care+=level;
        if(level>=2)services.add("institution");
        break;
      case "infirmary": infirmary=true;care+=3+level;services.add("institution");break;
      case "cathedral":
      case "temple":
      case "theater": care+=2;services.add("institution");break;
      case "library": library=true;care+=2;services.add("institution");break;
      case "garden":
      case "formal-garden": care+=2;services.add("garden");break;
      case "fountain":
      case "marble-fountain": care+=2;services.add("water");break;
    }
  }
  const matches=policy.governor&&governors[policy.governor].focus===policy.priority;
  const bonus=matches?(policy.governor==="elara"||policy.governor==="talia"?1.25:1.65)+(school ? .2 : 0):1;
  food+=Math.min(food*.45,mills*2);
  if(policy.priority==="supply") food*=1+.2*bonus;
  if(policy.priority==="trade") gold*=1+.3*bonus;
  if(policy.priority==="welfare") care+=3*bonus;
  if(policy.governor==="elara"&&policy.priority==="welfare"&&services.has("institution")) care+=2;
  if(policy.governor&&governors[policy.governor].focus==="balanced"&&policy.priority==="balanced"&&craft) materials*=school?1.28:1.2;
  if(city.specialty==="metropole")housing+=townBonus.housing;
  const extra=city.specialty?affinity(city.specialty,policy.governor).amount:0;
  if(city.specialty==="celeiro")food*=1+(townBonus.harvest+extra)/100;
  if(city.specialty==="metropole")gold*=1+extra/100;
  if(city.specialty==="bastiao")materials*=1+extra/100;
  return {housing,food,materials,gold,care:care+(well?1:0),granaries,warehouses,banks,ports,hospital,infirmary,aqueduct,plaza,tavern,tower,barracks,governor:policy.governor,
    serviceTypes:services.size,landmarkTypes:landmarks.size,memorial:landmarks.has("memorial"),waterService:services.has("water"),
    gardenService:services.has("garden"),institutionService:services.has("institution"),market,craft,library,mills};
}

export function realmEconomy(realm: Realm) {
  return withValleyGeography(realm.valleySeed,()=>calculateEconomy(realm));
}

function calculateEconomy(realm:Realm) {
  const connected = links(realm);
  const regions=realm.places.map(city=>{
    const routeQuality=connected.get(city.id)??0;
    return {city,connected:routeQuality>0,routeQuality,
      ...cityEconomy(city,realm.pieces,realm.council[city.id]??defaultPolicy,realm.mapRules?.siteError)};
  });
  return regions.map(region=>{
    const policy=realm.council[region.city.id];
    const partner=regions.some(other=>other!==region&&other.connected&&(other.food>=4||other.materials>=4));
    const commerce=region.city.id!=="capital"&&region.routeQuality>=2&&partner;
    const commercialBonus=commerce?Math.min(5,region.gold)*(region.routeQuality-1)*.2+region.ports*2+
      (region.tower&&region.gold>0?1:0)+(policy?.governor==="talia"&&policy.priority==="trade"&&region.gold>0?2:0):0;
    return {...region,gold:region.gold+commercialBonus,commercialBonus};
  });
}

const currentSatisfaction = (people: Citizens) => Math.min(100,people.satisfaction+(people.festival??0));

export function cityStatus(state: Campaign,stats: ReturnType<typeof realmEconomy>[number]) {
  const people:Citizens=state.residents[stats.city.id] ?? {population:Math.min(4,stats.housing),satisfaction:70};
  const efficiency=1-Math.max(0,70-people.satisfaction)/100;
  const satisfaction=currentSatisfaction(people);
  const irrigation=cityExhibit(state,stats,"spring")==="irrigation";
  const matrix=cityExhibit(state,stats,"abbey")==="matrix";
  const benefits=stats.city.id==="capital"&&state.riverPath?riverBenefits(state.riverPath):zero;
  const trusted=stats.governor&&bondOf(state,stats.governor)>=reliable;
  const military=armyAt(state,stats.city.id);
  const workforce=1-Math.min(.4,military.soldiers/Math.max(1,people.population))*.5;
  const upkeep=armyUpkeep(military.soldiers);
  const food=(stats.food+(irrigation?2:0))*efficiency*workforce+benefits.food;
  const materials=(stats.materials+(matrix?2:0))*efficiency*workforce+benefits.materials;
  const gold=stats.gold*efficiency*workforce+benefits.gold+(trusted?0.5:0)-upkeep.gold;
  const demand=people.population*.32+upkeep.food;
  const contributions=[
    ...(food-demand>=2?["Abastecimento"]:[]),
    ...(materials>=4?["Ofícios"]:[]),
    ...(gold>=3?["Comércio"]:[]),
  ];
  return {...people,satisfaction,structuralSatisfaction:people.satisfaction,temporarySatisfaction:satisfaction-people.satisfaction,
    soldiers:military.soldiers,civilians:Math.max(0,Math.floor(people.population)-military.soldiers),upkeep,food,materials,gold,demand,contributions,capacity:stats.housing,connected:stats.connected,
    commercialBonus:stats.commercialBonus*efficiency};
}

type Economy = ReturnType<typeof realmEconomy>;

export function cityNetwork(state:Campaign,economy:Economy) {
  const cities=economy.map(stats=>{
    const status=cityStatus(state,stats);
    const roles=[...status.contributions];
    if(stats.serviceTypes>=2&&status.structuralSatisfaction>=82)roles.push("Serviços públicos");
    if(stats.granaries+stats.warehouses+stats.banks>=2)roles.push("Entreposto");
    if(stats.landmarkTypes>=2)roles.push("Patrimônio");
    return {stats,status,roles,balance:status.food-status.demand,incoming:0,outgoing:0,reserve:0,uncovered:0};
  });
  const connected=cities.filter(city=>city.status.connected);
  const supply=connected.reduce((sum,city)=>sum+Math.max(0,city.balance),0);
  const demand=connected.reduce((sum,city)=>sum+Math.max(0,-city.balance),0);
  const exchange=Math.min(supply,demand);
  const reserve=Math.min(Math.max(0,demand-exchange),state.stock.food);
  const ties=connected.flatMap(source=>source.balance>0?connected.flatMap(destination=>{
    if(destination.balance>=0)return [];
    const quantity=exchange*(source.balance/supply)*(-destination.balance/demand);
    return [{from:source.stats.city,to:destination.stats.city,quantity}];
  }):[]);
  for(const city of connected) {
    const id=city.stats.city.id;
    city.incoming=ties.filter(tie=>tie.to.id===id).reduce((sum,tie)=>sum+tie.quantity,0);
    city.outgoing=ties.filter(tie=>tie.from.id===id).reduce((sum,tie)=>sum+tie.quantity,0);
    if(city.balance<0&&demand>0) {
      city.reserve=reserve*(-city.balance/demand);
      city.uncovered=Math.max(0,-city.balance-city.incoming-city.reserve);
    }
  }
  return {cities,ties,supply,demand};
}

type DevelopmentAdvice = {city:City;governor?:keyof typeof governors;kind:"route"|"works";title:string;reason:string};

export function developmentAdvice(state:Campaign,realm:Realm,economy:Economy):DevelopmentAdvice[] {
  const welfare=welfareWorks(state,realm,economy);
  const network=cityNetwork(state,economy);
  return network.cities.flatMap<DevelopmentAdvice>(({stats,status})=>{
    const city=stats.city;
    const governor=realm.council[city.id]?.governor;
    const care=welfare.find(work=>work.city.id===city.id);
    if(!status.connected&&city.id!=="capital") return [{city,governor,kind:"route",title:"Reabrir a ligação",
      reason:"Sem caminho até a capital, a cidade usa apenas sua colheita e fica fora do tesouro comum."}];
    if(status.population>=status.capacity&&status.population>=4) return [{city,governor,kind:"works",title:"Abrir espaço para moradores",
      reason:city.name+" chegou ao limite das moradias. Uma nova casa permite que ela volte a crescer."}];
    if(care) return [{...care,kind:"works",title:"Responder às necessidades da cidade"}];
    if(city.id!=="capital"&&state.rank!=="rustic"&&stats.routeQuality===1&&(stats.market||stats.ports>0)) return [{
      city,governor,kind:"route",title:"Pavimentar a ligação comercial",
      reason:"Cascalho ou melhor até a capital permite ao mercado aproveitar a produção dos parceiros da rede."}];
    return [];
  });
}

export function exhibitRequirement(stats:Economy[number],object:Discovery) {
  if(!stats.memorial)return "Falta um memorial.";
  switch(object){
    case "map": return stats.city.id==="capital"?"A carta só abre ofertas de caravana em cidades secundárias.":
      !stats.market?"Falta um mercado para usar a carta.":!stats.connected?"Falta ligação à rede.":undefined;
    case "irrigation": return stats.mills===0||stats.food===0?"Faltam cultivos e um moinho em funcionamento.":undefined;
    case "watershed": return stats.waterService?undefined:"Falta um serviço de água, como fonte ou poço.";
    case "matrix": return stats.craft?undefined:"Falta uma oficina em funcionamento.";
    case "folio": return stats.library?undefined:"Falta uma biblioteca ou universidade.";
  }
}

function cityExhibit(state:Campaign,stats:Economy[number],mission:Journey="bridge") {
  const primary=state.adventure.discoveries[mission];
  const discovery=primary?.showcase===stats.city.id?primary:mission==="bridge"?state.adventure.discoveries.trail:primary;
  return discovery?.showcase===stats.city.id&&!exhibitRequirement(stats,discovery.object)?discovery.object:undefined;
}

function satisfactionTarget(state:Campaign,stats: Economy[number],population: number,fed: number) {
  const crowding=Math.min(15,Math.max(0,population-stats.housing)*3);
  const care=stats.care+Math.min(6,Math.min(stats.hospital,population)/4)+(stats.aqueduct?(population>=12?4:2):0)
    +(cityExhibit(state,stats)==="inscription"?1.5:0)+(cityExhibit(state,stats,"spring")==="watershed"?2:0);
  return Math.max(42,Math.min(96,65+care*2.8-(1-fed)*31-crowding));
}

export function mandateProspect(state:Campaign,stats:Economy[number]) {
  const status=cityStatus(state,stats);
  return {...status,fullSupplySatisfaction:satisfactionTarget(state,stats,status.population,1)};
}

function foodBalance(state: Campaign,economy: Economy) {
  return economy.filter(stats=>stats.connected).reduce((sum,stats)=>{
    const city=cityStatus(state,stats);
    return sum+city.food-city.demand;
  },0);
}

export function welfareWorks(state: Campaign,realm: Realm,economy: Economy) {
  const netFood=foodBalance(state,economy);
  return economy.flatMap(stats=>{
    const policy=realm.council[stats.city.id];
    if(!stats.connected||!policy?.governor||policy.priority!=="welfare") return [];
    const city=cityStatus(state,stats);
    if(city.population<3) return [];
    let reason:string;
    if(city.population>city.capacity) reason="Há mais moradores que vagas. Novas moradias aliviam a superlotação.";
    else if(netFood<0) reason="A rede produz menos do que consome. Reforce a produção de alimentos.";
    else if(satisfactionTarget(state,stats,city.population,1)<83) reason="Um serviço permanente, como jardim, fonte ou enfermaria, pode elevar o bem-estar da cidade.";
    else return [];
    return [{city:stats.city,governor:policy.governor,reason}];
  });
}

export function capacities(economy: Economy): Stock {
  return {food:105+economy.filter(e=>e.connected).reduce((sum,e)=>sum+30*e.granaries,0),
    materials:160+30*economy.length+economy.reduce((sum,e)=>sum+(e.connected?45*e.warehouses+(e.city.specialty==="bastiao"?townBonus.reserve:0):0),0),
    gold:95+30*economy.length+economy.reduce((sum,e)=>sum+(e.connected?35*e.banks:0),0)};
}

// Only a player can spend on a story. Recompute eligibility and prices on every approval.
function localOffers(state:Campaign,stats:Economy[number],city:ReturnType<typeof cityStatus>,netFood:number,cap:Stock,draft:Omit<Decision,"kind">){
  const last=state.decisions.filter(d=>d.cityId===draft.cityId&&storyReason(d.kind));
  const age=(d:Decision)=>state.simulatedHours-d.at;
  const recently=last.some(d=>age(d)<48-1e-7);
  const offers:Decision[]=[];
  const offer=(kind:StoryKind,cost:Partial<Stock>,reward:Partial<Stock>,satisfaction=0)=>{
    if(kind!=="convoy"&&last.some(d=>d.kind===kind&&age(d)<120-1e-7))return;
    if(keys.some(id=>(reward[id]??0)>0&&state.stock[id]+(reward[id]??0)>cap[id]+1e-7))return;
    const item={...draft,kind,contact:requestContact(state,draft.cityId,kind,draft.governor),cost:{...zero,...cost},reward:{...zero,...reward},satisfaction};
    offers.push(item);
  };
  const {food,materials}=state.stock;
  if(netFood<0&&food<24){
    if(!state.decisions.some(d=>d.kind==="convoy"&&age(d)<24))offer("convoy",{materials:14},{food:26});
    return offers;
  }
  if(recently||netFood<0||city.population<3)return offers;
  if(stats.hospital&&state.residents[draft.cityId]&&city.satisfaction<76&&!city.temporarySatisfaction&&food>=40)
    offer("clinic",{food:14},{},6);
  if(!offers.length&&city.population>=city.capacity&&materials<24&&food>=44)
    offer("lumber",{food:18},{materials:14});
  if(!offers.length&&stats.city.specialty){
    const context={population:city.population,surplus:city.food-city.demand,stock:state.stock,onMission:!!state.adventure.order};
    const candidates=state.cast?[...storyIds].sort((a,b)=>
      encounterRoll(state.cast!.seed,draft.cityId+a+Math.floor(state.simulatedHours/48))-
      encounterRoll(state.cast!.seed,draft.cityId+b+Math.floor(state.simulatedHours/48))):storyIds;
    for(const id of candidates){
      const tale=cityStories[id];
      if(tale.type!==stats.city.specialty||competency(draft.governor,tale.skill)<tale.minimum||!tale.when(context))continue;
      offer(id,tale.cost,tale.reward);
      if(offers.length)break;
    }
  }
  if(!offers.length&&stats.mills&&stats.granaries&&city.food>city.demand&&food>=cap.food*.85){
    offer("flour",{food:24},{gold:7});
    offer("timber",{food:24},{materials:16});
  }
  if(!offers.length&&stats.ports&&materials<cap.materials*.4)offer("quay",{gold:7},{materials:22});
  if(!offers.length&&stats.tower&&stats.routeQuality>=2&&draft.cityId!=="capital"&&food>=44)
    offer("patrol",{food:16},{gold:6});
  if(!offers.length&&stats.craft&&materials>=cap.materials*.75)offer("tools",{materials:22},{gold:7});
  if(!offers.length&&stats.library&&city.population>=8&&materials>=42)offer("books",{materials:14},{gold:5});
  if(!offers.length&&stats.barracks&&food>=cap.food*.72&&!state.adventure.order)
    offer("training",{food:20},{materials:12});
  return offers;
}

export function mandateProposals(state: Campaign,realm: Realm,economy=realmEconomy(realm),includeStories=true,includeDeferred=false) {
  const cap=capacities(economy);
  const netFood=foodBalance(state,economy);
  const proposals: Decision[]=[];
  for(const stats of economy) {
    const cityId=stats.city.id;
    const policy=realm.council[cityId];
    if(!policy?.governor||!stats.connected) continue;
    const governor=policy.governor;
    const draft={cityId,governor,at:state.simulatedHours,cost:{...zero},reward:{...zero},satisfaction:0,delegated:false};
    const city=cityStatus(state,stats);
    if(state.rank!=="rustic"&&stats.market&&(stats.routeQuality>=2||cityExhibit(state,stats)==="map")&&cityId!=="capital"&&city.population>=6&&netFood>=2&&
      economy.some(partner=>partner.city.id!==cityId&&partner.connected&&cityStatus(state,partner).food-cityStatus(state,partner).demand>=2)&&
      state.stock.food-18>=Math.max(32,state.reserve.food)&&state.stock.gold<=cap.gold-10+1e-7) {
      proposals.push({...draft,kind:"market",cost:{...zero,food:18},reward:{...zero,gold:10}});
    }
    if(state.rank!=="rustic"&&stats.plaza&&city.population>=12&&city.structuralSatisfaction>=75&&
      city.temporarySatisfaction===0&&netFood>=0&&!state.history.cities[cityId]?.celebrated) {
      proposals.push({...draft,kind:"celebration",cost:{...zero,gold:6},satisfaction:6});
    }
    if(policy.priority==="supply"&&netFood<0&&state.stock.food<24) {
      proposals.push({...draft,kind:"provisions",cost:{...zero,gold:8},reward:{...zero,food:governor==="maelis"?40:32}});
    } else if(policy.priority==="welfare"&&city.population>=3&&city.satisfaction<83&&!city.temporarySatisfaction&&
        city.population<=city.capacity&&netFood>=0&&state.stock.food>=24&&
        (!city.heldFair||satisfactionTarget(state,stats,city.population,1)-city.structuralSatisfaction>=3)) {
      proposals.push({...draft,kind:"fair",cost:{...zero,gold:stats.plaza?6:8},satisfaction:(governor==="mira"?8:5)+(stats.tavern?2:0)});
    } else if(policy.priority==="trade"&&netFood>=0&&state.stock.food>=cap.food*.7&&state.stock.gold<=cap.gold-6) {
      proposals.push({...draft,kind:"barter",cost:{...zero,food:24},reward:{...zero,gold:governor==="victor"?6:4}});
    } else if(governor==="tomas"&&policy.priority==="balanced"&&state.stock.materials<24) {
      proposals.push({...draft,kind:"works",cost:{...zero,gold:8},reward:{...zero,materials:24}});
    }
    if(includeStories&&!proposals.some(item=>item.kind==="convoy"&&!proposalStatus(state,item)))
      proposals.push(...localOffers(state,stats,city,netFood,cap,draft));
  }
  return proposals.filter(proposal=>{
    const status=proposalStatus(state,proposal);
    return (!status||(includeDeferred&&status==="deferred"))&&!state.decisions.some(previous=>previous.cityId===proposal.cityId&&
      previous.kind===proposal.kind&&state.simulatedHours-previous.at<(proposal.kind==="market"?168:proposal.kind==="fair"?72:mandateInterval)-1e-7);
  });
}

export const decisionTitle = (kind: DecisionKind) => decisionTitles[kind];
export const canApproveMandate = (state: Campaign,proposal: Decision) =>
  keys.every(key=>proposal.cost[key]===0||state.stock[key]-proposal.cost[key]+1e-7>=state.reserve[key]);

function enactMandate(state: Campaign,proposal: Decision,delegated: boolean): Campaign {
  if(!delegated){
    state=meetEarly(state,proposal.cityId,"proposal");
    if(proposal.contact&&isPerson(proposal.contact))state=changeBond(state,proposal.contact,8);
  }
  const residents=state.residents[proposal.cityId];
  const satisfaction=residents?Math.min(100-currentSatisfaction(residents),proposal.satisfaction):0;
  const stock=change(change(state.stock,proposal.cost,-1),proposal.reward,1);
  return recordDeed({...(delegated?state:changeBond(state,proposal.governor,10)),stock,
    residents:residents&&satisfaction?{...state.residents,[proposal.cityId]:{...residents,festival:satisfaction,
      heldFair:proposal.kind==="fair"||residents.heldFair}}:state.residents,
    decisions:[...state.decisions,{...proposal,delegated,satisfaction}].slice(-decisionHistoryLimit)},
    proposal.governor,proposal.kind==="celebration"?proposal.cityId:undefined);
}

export function approveMandate(state: Campaign,realm: Realm,cityId: City["id"],kind: DecisionKind) {
  const proposal=mandateProposals(state,realm).find(p=>p.cityId===cityId&&p.kind===kind);
  return proposal&&canApproveMandate(state,proposal)?enactMandate(state,proposal,false):state;
}

function delegateMandates(state: Campaign,realm: Realm,economy: Economy) {
  for(const {cityId,kind} of mandateProposals(state,realm,economy,false)) {
    if(kind==="celebration"||kind==="market")continue;
    const budget=realm.council[cityId]?.budget??0;
    if(!budget) continue;
    const current=mandateProposals(state,realm,economy,false).find(p=>p.cityId===cityId&&p.kind===kind);
    if(!current||!canApproveMandate(state,current)) continue;
    const spent=state.decisions.filter(event=>event.cityId===cityId&&event.delegated&&state.simulatedHours-event.at<24-1e-7)
      .reduce((sum,event)=>sum+event.cost.gold,0);
    if(spent+current.cost.gold<=budget) state=enactMandate(state,current,true);
  }
  return state;
}

function advance(state: Campaign,realm: Realm,hours: number): Campaign {
  if(hours<=0) return state;
  const economy=realmEconomy(realm);
  let next={...state,residents:{...state.residents}};
  const cap=capacities(economy);
  const end=state.simulatedHours+hours;
  while(end-next.simulatedHours>1e-8) {
    const decreeHour=(Math.floor(next.simulatedHours/mandateInterval+1e-9)+1)*mandateInterval;
    const step=Math.min(end-next.simulatedHours,1,decreeHour-next.simulatedHours);
    const status=economy.map(stats=>cityStatus(next,stats));
    const shared=status.filter(s=>s.connected);
    const harvest=shared.reduce((sum,s)=>sum+s.food,0);
    const demand=shared.reduce((sum,s)=>sum+s.demand,0);
    const sufficiency=demand ? Math.min(1,(next.stock.food/step+harvest)/demand) : 1;
    const delta: Stock = {food:harvest-demand,materials:shared.reduce((sum,s)=>sum+s.materials,0),
      gold:shared.reduce((sum,s)=>sum+(s.gold+s.upkeep.gold)*(sufficiency*.5+.5)-s.upkeep.gold,0)};
    const raw=change(next.stock,delta,step);
    const stock={food:limit(raw.food,Math.max(cap.food,next.stock.food)),materials:limit(raw.materials,Math.max(cap.materials,next.stock.materials)),
      gold:limit(raw.gold,Math.max(cap.gold,next.stock.gold))};
    for(const [index,stats] of economy.entries()) {
      const s=status[index];
      const fed=stats.connected?sufficiency:s.demand?Math.min(1,s.food/s.demand):1;
      const target=satisfactionTarget(next,stats,s.population,fed);
      const remaining=Math.exp(-step/4);
      const satisfaction=target+(s.structuralSatisfaction-target)*remaining;
      const festival=(s.festival??0)*remaining;
      const population=s.population<stats.housing&&fed>=.99&&satisfaction>=60
        ? Math.min(stats.housing,s.population+step*.55) : s.population;
      next.residents[stats.city.id]={population,satisfaction,festival:festival>=.05?festival:undefined,heldFair:s.heldFair};
    }
    next=advanceArmy({...next,stock,simulatedHours:next.simulatedHours+step},new Set(economy.filter(city=>city.connected).map(city=>city.city.id)));
    if(next.simulatedHours>=decreeHour-1e-8) next=delegateMandates(next,realm,economy);
  }
  const beforeReturn=next.adventure.order;
  const returned=journeyReturn(next);
  if(returned!==next&&beforeReturn) {
    const found=returned.adventure.discoveries[beforeReturn.mission]!;
    next=recordDeed(chronicleFact(meetEarly(returned,found.origin,"expedition"),{kind:"discovery",city:found.origin,hero:found.hero,object:found.object},found.at),found.hero);
  }
  return progressHistory(next,realm,hours,new Map(economy.map(stats=>[stats.city.id,{
    quality:stats.routeQuality,contributions:cityStatus(next,stats).contributions,
  }])));
}

function summarize(before: Campaign,after: Campaign,hours: number,realm: Realm): Visit {
  const cities=realm.places.flatMap(city=>{
    const initial=before.residents[city.id],current=after.residents[city.id];
    if(!initial||!current) return [];
    const policy=realm.council[city.id]??defaultPolicy;
    return [{
      name:city.name,priority:priorities[policy.priority],governor:policy.governor?governorsFor(after)[policy.governor].name:null,
      grown:Math.floor(current.population)-Math.floor(initial.population),satisfaction:currentSatisfaction(current)-currentSatisfaction(initial),
    }];
  });
  return {hours,since:before.simulatedHours,delta:change(after.stock,before.stock,-1),grown:cities.reduce((sum,city)=>sum+city.grown,0),cities};
}

export function settleCampaign(state: Campaign,realm: Realm,now: number,returning = false) {
  if(state.startedAt===undefined)state={...state,startedAt:Math.max(0,state.settledAt-state.simulatedHours*3600000)};
  if(state.turnBased)return now>state.settledAt?{...state,settledAt:now}:state;
  if(now<=state.settledAt) return state;
  const hours=Math.min(offlineLimitHours,(now-state.settledAt)/hour);
  const after=advance(state,realm,hours);
  return {...after,settledAt:now,simulatedHours:state.simulatedHours+hours,
    visit:returning&&hours>=1/120?summarize(state,after,hours,realm):state.visit};
}

export function simulateVisit(state: Campaign,realm: Realm) {
  const after=advance(state,realm,8);
  return {...after,simulatedHours:state.simulatedHours+8,visit:summarize(state,after,8,realm)};
}

export function spend(state: Campaign,cost: Stock) {
  if(!canPay(state.stock,cost)) return null;
  const stock=change(state.stock,cost,-1);
  return {...state,stock:{food:Math.max(0,stock.food),materials:Math.max(0,stock.materials),gold:Math.max(0,stock.gold)}};
}

export function councilOffer(state: Campaign) {
  return state.stock.food<24 ? {
    name:"Comprar mantimentos",cost:{...zero,gold:8},yield:{...zero,food:32},
  } : {
    name:"Encomendar materiais",cost:{...zero,gold:10},yield:{...zero,materials:22},
  };
}

export function takeCouncilOffer(state: Campaign) {
  if (state.simulatedHours+1e-7<state.councilUsedAt+8) return null;
  const offer=councilOffer(state);
  const paid=spend(state,offer.cost);
  return paid ? {...paid,stock:change(paid.stock,offer.yield,1),councilUsedAt:state.simulatedHours} : null;
}

const contributes = (city: ReturnType<typeof cityStatus>) => city.contributions.length>0;

function noblePaths(state: Campaign,economy: Economy,qualifiedCities: Economy) {
  const linked=economy.filter(stats=>stats.connected).map(stats=>cityStatus(state,stats));
  const materials=linked.reduce((sum,city)=>sum+city.materials,0);
  const gold=linked.reduce((sum,city)=>sum+city.gold,0);
  const civic=qualifiedCities.find(stats=>{
    const city=cityStatus(state,stats);
    return stats.serviceTypes>=2&&Math.min(city.structuralSatisfaction,satisfactionTarget(state,stats,city.population,1))>=82-.001;
  });
  const contributors=qualifiedCities.map(stats=>cityStatus(state,stats)).filter(contributes);
  const population=Math.floor(contributors.reduce((sum,city)=>sum+city.population,0)+1e-7);
  return [
    {id:"society",name:"Qualidade de vida",ready:!!civic,
      detail:civic?civic.city.name+" sustenta 82% de satisfação com serviços variados.":
        "Uma das cidades deve sustentar 82% de satisfação com dois tipos de serviço entre jardim, fonte e instituição."},
    {id:"economy",name:"Economia consolidada",ready:materials>=11&&gold>=8,
      detail:materials.toLocaleString("pt-BR",{maximumFractionDigits:1})+"/11 materiais/h e "+
        gold.toLocaleString("pt-BR",{maximumFractionDigits:1})+"/8 ouro/h produzidos na rede."},
    {id:"expansion",name:"Rede de cidades",ready:contributors.length>=3&&population>=26,
      detail:contributors.length+"/3 cidades qualificadas e "+population+"/26 moradores nessas cidades. Cada uma contribui com saldo de 2 alimentos/h, 4 materiais/h ou 3 ouro/h."},
  ];
}

function maturePaths(state: Campaign,qualified: Economy,target: "royal"|"imperial") {
  const civic=qualified.filter(stats=>{
    const city=cityStatus(state,stats);
    const threshold=target==="royal"?82:86;
    return stats.serviceTypes>=2&&Math.min(city.structuralSatisfaction,satisfactionTarget(state,stats,city.population,1))>=threshold-.001;
  });
  if(target==="royal") {
    const productive=qualified.map(stats=>cityStatus(state,stats)).filter(contributes);
    const complementary=productive.some(origin=>origin.food-origin.demand>=2&&productive.some(destination=>destination!==origin&&
      (destination.materials>=4||destination.gold>=3)));
    return [
      {id:"production-network",name:"Rede produtiva",ready:productive.length>=3&&complementary,
        detail:"Três cidades contribuem para a rede, incluindo um polo de abastecimento e uma cidade de ofícios ou comércio."},
      {id:"regional-services",name:"Serviços regionais",ready:civic.length>=2,
        detail:civic.length+"/2 cidades sustentam 82% de satisfação com serviços de tipos diferentes."},
    ];
  }
  const landmark=qualified.find(stats=>landmarkTypes(state,stats)>=2);
  return [
    {id:"landmarks",name:"Patrimônio",ready:!!landmark,
      detail:landmark?landmark.city.name+" reúne obras de patrimônio.":
        "Uma cidade reúne dois tipos de marco entre memorial, espaço público monumental e edifício cultural ou palaciano."},
    {id:"civic-example",name:"Sociedade exemplar",ready:civic.length>=2,
      detail:civic.length+"/2 cidades sustentam 86% de satisfação com serviços de tipos diferentes."},
  ];
}

function imperialSpecializations(state:Campaign,qualified:Economy) {
  const cities=qualified.map(stats=>({stats,status:cityStatus(state,stats)}));
  const markets=cities.filter(({stats})=>stats.city.id!=="capital"&&stats.market&&stats.routeQuality>=2);
  const suppliers=cities.filter(({status})=>status.food-status.demand>=6);
  const workshops=cities.filter(({status})=>status.materials>=8);
  const heritage=qualified.filter(stats=>landmarkTypes(state,stats)>=2);
  return [
    {id:"trade",name:"Rede mercantil",ready:markets.length>=2&&suppliers.some(city=>!markets.includes(city)),
      detail:"Ligue dois mercados secundários por cascalho ou melhor e abasteça a rede com uma terceira cidade que produza saldo de 6 alimentos/h."},
    {id:"production",name:"Rede autossuficiente",ready:suppliers.some(city=>workshops.filter(other=>other!==city).length>=2),
      detail:"Reúna um polo com saldo de 6 alimentos/h e duas cidades distintas com produção de 8 materiais/h cada."},
    {id:"heritage",name:"Patrimônio regional",ready:heritage.length>=3,
      detail:"Reúna dois tipos de marco em cada uma de três cidades qualificadas. Uma relíquia em exposição pode compor um desses conjuntos."},
  ];
}

// Solo Vale requires the total across all five areas. The score is a projection of the
// current realm, so undo, reconnection and old saves require no point ledger.
export const influenceGoals={
  prosperous:{points:270,cities:1}, noble:{points:650,cities:2},
  royal:{points:1050,cities:3}, imperial:{points:1500,cities:3},
};
export function realmInfluence(state:Campaign,economy:Economy){
  const linked=economy.filter(city=>city.connected);
  const sum=(value:(city:Economy[number])=>number)=>linked.reduce((n,city)=>n+value(city),0);
  const area=(name:string,parts:[string,number][],tip:string)=>{
    const contributions=parts.map(([label,value])=>({label,value:Math.floor(value)}));
    return {name,contributions,score:Math.min(500,contributions.reduce((n,item)=>n+item.value,0)),tip};
  };
  const discoveries=Object.values(state.adventure.discoveries).filter(Boolean);
  const areas={
    infrastructure:area("Infraestrutura",[
      ["Cidades ligadas",linked.length*35],
      ["Vagas de moradia",sum(city=>Math.min(24,city.housing)*2)],
      ["Ofícios e mercados",sum(city=>(Number(city.craft)+Number(city.market))*15)],
      ["Vias melhoradas",sum(city=>city.city.id==="capital"?0:Math.max(0,city.routeQuality-1)*10)],
    ],"Cada cidade ligada vale 35 pontos. Cada vaga de moradia soma 2, até 24 vagas por cidade. A primeira oficina e o primeiro mercado valem 15 cada."),
    government:area("Governo",[
      ["Governadores em exercício",sum(city=>city.governor?60:0)],
      ["Heróis com feitos",Object.values(state.history.court).filter(hero=>hero&&hero.deeds>0).length*25],
      ["Cidades com praça",sum(city=>city.plaza?15:0)],
    ],"Cada governador em exercício soma 60 pontos. O primeiro feito de cada herói vale 25 e a primeira praça de cada cidade vale 15."),
    military:area("Militar",[
      ["Defesa das cidades",Math.min(150,sum(city=>(city.tower?10:0)+(city.barracks?20:0)))],
      ["Soldados treinados",Math.min(200,sum(city=>Math.min(8,armyAt(state,city.city.id).trained)*5))],
      ["Prontidão e abastecimento",Math.min(100,sum(city=>{
        const post=armyAt(state,city.city.id);
        return post.supplied&&state.stock.food>0&&state.stock.gold>0?Math.min(8,post.trained)*2.5:0;
      }))],
      ["Patrulhas concluídas",Math.min(50,sum(city=>armyAt(state,city.city.id).reports)*10)],
    ],"Defesas valem até 150. Soldados treinados, até 200. Forças abastecidas, até 100. Patrulhas, até 50. Expedições não substituem um exército."),
    society:area("Sociedade",[
      ["Moradores",sum(city=>Math.min(20,Math.floor(cityStatus(state,city).population))*2)],
      ["Variedade de serviços",sum(city=>city.serviceTypes*15)],
      ["Satisfação de 80% ou mais",sum(city=>cityStatus(state,city).structuralSatisfaction>=80?20:0)],
    ],"Jardim, água e instituição valem 15 por tipo e por cidade. Cada morador soma 2, até 20 moradores. Manter 80% de satisfação sem festas vale mais 20."),
    legacy:area("Legado",[
      ["Tipos de marco por cidade",sum(city=>city.landmarkTypes*35)],
      ["Descobertas em exposição",discoveries.filter(item=>linked.some(city=>city.city.id===item.showcase&&!exhibitRequirement(city,item.object))).length*45],
      ["Obras dedicadas",state.legacyCities.length*40],
    ],"Cada tipo de marco vale 35 por cidade. Exponha descobertas pelo Livro para somar 45 por peça. Dedicar uma obra vale 40."),
  };
  return {areas,total:Object.values(areas).reduce((n,area)=>n+area.score,0)};
}
export type InfluenceArea=keyof ReturnType<typeof realmInfluence>["areas"];

// Project a valid placement in the chosen city. Site validation stays with the map.
export function buildingInfluence(state:Campaign,realm:Realm,economy:Economy,city:City,piece:Piece) {
  const current=economy.find(stats=>stats.city.id===city.id);
  if(!current?.connected)return {gain:0,changes:[]};
  const pieces=[...realm.pieces,piece];
  const projected=withValleyGeography(realm.valleySeed,()=>cityEconomy(city,pieces,realm.council[city.id]??defaultPolicy,
    (item,all)=>item===piece?"":constructionSiteError(item,all)));
  const after=economy.map(stats=>stats===current?{...stats,...projected}:stats);
  return influenceChange(realmInfluence(state,economy),realmInfluence(state,after));
}

// Before site selection a new town's road is predictable only if every origin is connected.
export function foundationInfluence(state:Campaign,economy:Economy){
  if(economy.some(stats=>!stats.connected))return undefined;
  const city=foundedCity({x:0,y:0,name:""});
  const town={city,connected:true,routeQuality:1,commercialBonus:0,
    ...cityEconomy(city,foundationPieces(city.center),defaultPolicy)};
  const next={...state,residents:foundationResidents(state,city.id)};
  return influenceChange(realmInfluence(state,economy),realmInfluence(next,[...economy,town]));
}

export function influenceChange(before:ReturnType<typeof realmInfluence>,next:ReturnType<typeof realmInfluence>){
  const changes=(Object.keys(before.areas) as InfluenceArea[]).map(id=>({
    id,gain:next.areas[id].score-before.areas[id].score,
  })).filter(item=>item.gain>0).sort((a,b)=>b.gain-a.gain);
  return {gain:next.total-before.total,changes};
}

export function ascensionQuote(state: Campaign,economy: Economy,soloInfluence=false) {
  const step=luxuryOrder.indexOf(state.rank)+1;
  const target=luxuryOrder[step];
  if(!target) return null;
  const goal=influenceGoals[target as keyof typeof influenceGoals];
  const influence=soloInfluence?{...goal,...realmInfluence(state,economy)}:undefined;
  const cities=influence?.cities??(target==="noble"?2:step+1), satisfaction=66+step*4;
  const cityProgress=economy.map(stats=>{
    const people=cityStatus(state,stats);
    const structural=step>=2
      ? Math.min(people.structuralSatisfaction,satisfactionTarget(state,stats,people.population,1))
      : people.structuralSatisfaction;
    return {city:stats.city,connected:stats.connected,population:Math.floor(people.population),
      satisfaction:structural,ready:stats.connected&&people.population>=6&&structural>=satisfaction-.001};
  });
  const qualifiedCities=economy.filter((_,index)=>cityProgress[index].ready);
  const paths=soloInfluence?undefined:target==="noble"?noblePaths(state,economy,qualifiedCities):
    target==="royal"||target==="imperial"?maturePaths(state,qualifiedCities,target):undefined;
  const selfSufficient=step===1||foodBalance(state,economy)>=-1e-7;
  const qualified=qualifiedCities.length;
  const cost={food:0,materials:18*step,gold:15*step};
  const standardReady=!soloInfluence&&qualified>=cities&&(!paths||paths.some(path=>path.ready));
  const compactSatisfaction=target==="royal"?90:94;
  const compact=!soloInfluence&&(target==="royal"||target==="imperial")?{
    cities:3,population:12,services:3,satisfaction:compactSatisfaction,
    qualified:cityProgress.filter((city,index)=>city.ready&&city.population>=12&&
      city.satisfaction>=compactSatisfaction-.001&&economy[index].serviceTypes>=3).length,
  }:undefined;
  const specialized=!soloInfluence&&target==="imperial"?{cities:4,paths:imperialSpecializations(state,qualifiedCities)}:undefined;
  const specializedReady=Boolean(specialized&&qualified>=specialized.cities&&specialized.paths.some(path=>path.ready));
  const influenceReady=!!influence&&qualified>=cities&&influence.total>=influence.points;
  const ready=soloInfluence?influenceReady:standardReady||specializedReady||Boolean(compact&&compact.qualified>=compact.cities);
  return {target,cost,cities,satisfaction,qualified,cityProgress,paths,selfSufficient,compact,specialized,specializedReady,
    influence,influenceReady,standardReady,available:ready&&selfSufficient&&canPay(state.stock,cost)};
}

export function celebrateAscension(state: Campaign,economy: Economy,soloInfluence=false) {
  const quote=ascensionQuote(state,economy,soloInfluence);
  if(!quote?.available) return state;
  const paid=spend(state,quote.cost);
  return paid?chronicleFact({...paid,rank:quote.target},{kind:"ascension",rank:quote.target}):state;
}

export function landmarkTypes(state:Campaign,stats:Economy[number]) {
  return stats.landmarkTypes+Number(cityExhibit(state,stats)==="relic")+
    Number(cityExhibit(state,stats,"abbey")==="folio");
}

export function exhibitProspect(state:Campaign,stats:Economy[number],mission:Journey) {
  const discovery=state.adventure.discoveries[mission];
  if(!discovery||discovery.showcase&&discovery.showcase!==stats.city.id)return;
  const stateWithShowcase=(showcase?:City["id"]):Campaign=>({...state,adventure:{...state.adventure,
    discoveries:{...state.adventure.discoveries,[mission]:{...discovery,showcase}}}});
  const before=stateWithShowcase(), after=stateWithShowcase(stats.city.id);
  const previous=mandateProspect(before,stats), next=mandateProspect(after,stats);
  return {food:next.food-previous.food,materials:next.materials-previous.materials,
    care:next.fullSupplySatisfaction-previous.fullSupplySatisfaction,heritage:landmarkTypes(after,stats)-landmarkTypes(before,stats)};
}

export function legacyCandidates(state: Campaign,economy: Economy) {
  return state.rank==="imperial"
    ? economy.filter(stats=>stats.connected&&landmarkTypes(state,stats)>=2&&!state.legacyCities.includes(stats.city.id))
    : [];
}

export function dedicateLegacy(state: Campaign,economy: Economy,cityId: City["id"]) {
  if(!legacyCandidates(state,economy).some(stats=>stats.city.id===cityId)) return state;
  const paid=spend(state,legacyCost);
  return paid?chronicleFact({...paid,legacyCities:[...state.legacyCities,cityId]},{kind:"legacy",city:cityId}):state;
}
