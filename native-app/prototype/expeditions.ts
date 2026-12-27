import {affinity} from "./cityAffinity";
import {townBonus} from "./cityType";
import { canPay, luxuryOrder, spend, type Campaign, type Realm, type Stock } from "./campaign";
import { contains, type City } from "./cities";
import { governors, type Governor } from "./governance";
import { cellsOf } from "./valley";

export const journeys = {
  trail:{name:"Trilha do velho marco",destination:{x:15,y:17},
    legacy:{x:15,y:17},offset:{x:8,y:8},rank:"rustic",extraHours:0,
    lead:"Uma moradora encontrou marcas de uma estrada antiga perto da Capital. Uma equipe pequena pode voltar antes do anoitecer.",
    objectives:{survey:"Reconhecer a trilha",relic:"Examinar o marco"}},

  bridge:{name:"Ruínas da velha ponte",destination:{x:30,y:28},
    legacy:{x:30,y:28},offset:{x:19,y:10},rank:"noble",extraHours:0,
    lead:"A corrente baixou e expôs as fundações de uma travessia esquecida.",
    objectives:{survey:"Mapear a travessia",relic:"Recuperar o marco antigo"}},
  spring:{name:"Nascente das Azenhas",destination:{x:43,y:67},
    legacy:{x:24,y:44},offset:{x:16,y:25},rank:"noble",extraHours:1,
    lead:"Canais de pedra desaparecem sob as raízes. O antigo traçado ainda pode ensinar como conduzir a água.",
    objectives:{survey:"Traçar os canais da nascente",relic:"Examinar a antiga comporta"}},
  abbey:{name:"Abadia dos Copistas",destination:{x:85,y:43},
    legacy:{x:47,y:31},offset:{x:36,y:14},rank:"royal",extraHours:2,
    lead:"Sob os arcos da abadia, os copistas guardavam moldes de fundição e registros dos primeiros ofícios do Vale.",
    objectives:{survey:"Ler o arquivo de ofícios",relic:"Recuperar a matriz de fundição"}},
} as const;
export type Journey=keyof typeof journeys;
export type Objective=keyof typeof journeys.bridge.objectives;
export type Crew=keyof typeof crews;
export type FieldChoice="cross"|"document";
export const crews={
  scouts:{hours:4,name:"Batedores",cost:{food:8,materials:8,gold:0},description:"Reconhecem as margens e encurtam a ida."},
  guard:{hours:6,name:"Guardas",cost:{food:8,materials:13,gold:0},description:"Protegem o caminho e ajudam a retirar peças frágeis."},
  riders:{hours:3,name:"Cavaleiros",cost:{food:16,materials:0,gold:12},description:"Chegam uma hora antes dos batedores."},
} as const;
export const crewUnlocked=(rank:Campaign["rank"],crew:Crew)=>crew!=="riders"||luxuryOrder.indexOf(rank)>=luxuryOrder.indexOf("royal");
export function rationFor(realm:Realm,post?:Realm["places"][number]):Stock{
  const discount=post?.specialty==="posto_avancado"?affinity(post.specialty,realm.council[post.id]?.governor).amount:0;
  return {...rationCost,food:rationCost.food+discount};
}
export const rationCost:Stock={food:12,materials:0,gold:0};
export const exhibitCost:Stock={food:0,materials:18,gold:8};

export const discoveries = {
  map:{title:"Carta da velha travessia",description:"As marcas nas fundações revelaram uma segunda passagem pelo vale."},
  relic:{title:"Marco dos antigos viajantes",description:"O destacamento recuperou a pedra que assinalava a velha travessia."},
  inscription:{title:"Inscrição dos viajantes",description:"A pedra permanece nas ruínas. A equipe trouxe o registro de suas inscrições."},
  irrigation:{title:"Planta dos canais",description:"O levantamento revela como os lavradores dividiam a água da nascente."},
  watershed:{title:"Registro da nascente",description:"O destacamento registrou as comportas em seu lugar e preservou o traçado para os mestres da água."},
  matrix:{title:"Matriz dos fundidores",description:"O molde recuperado ensina às oficinas locais como produzir ferramentas com menos desperdício."},
  folio:{title:"Caderno dos copistas",description:"Cópias do arquivo recuperam a história das oficinas e de suas famílias."},
} as const;
export const exhibitEffects = {
  map:"Abre a oferta de caravana nesta cidade mesmo com caminho de terra. Requer mercado, governador e excedente de uma cidade parceira.",
  relic:"Conta como um tipo adicional de patrimônio para a ascensão e a dedicação do legado da cidade.",
  inscription:"Eleva a satisfação estrutural da cidade em até 4,2 pontos, conforme os serviços e o abastecimento.",
  irrigation:"Acrescenta 2 alimentos/h se a cidade tiver lavouras ou pomares e um moinho.",
  watershed:"Eleva a satisfação estrutural em até 5,6 pontos se a cidade tiver poço, fonte ou aqueduto.",
  matrix:"Acrescenta 2 materiais/h se a cidade tiver uma oficina em funcionamento.",
  folio:"Acrescenta um tipo de patrimônio se a cidade tiver biblioteca ou universidade.",
} as const;
export type Discovery=keyof typeof discoveries;
const siteDiscoveries:Record<Journey,readonly Discovery[]>={
  trail:["map","inscription"],
  bridge:["map","relic","inscription"],spring:["irrigation","watershed"],abbey:["matrix","folio"],
};
type JourneyOrder={mission:Journey; origin:City["id"]; hero:Governor; crew:Crew; objective:Objective; departed:number; arrives:number;
  choice?:FieldChoice; returned?:number};
type DiscoveryRecord={object:Discovery;hero:Governor;origin:City["id"];at:number;showcase?:City["id"]};
export type Adventure={crews:Crew[];order?:JourneyOrder;discoveries:Partial<Record<Journey,DiscoveryRecord>>;
  title?:string;highlights:string[]};
const cityId=(id:unknown):id is City["id"]=>typeof id==="string"&&(id==="capital"||/^cidade-\d+-\d+$/.test(id));
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==="object"?value as Record<string,unknown>:{};
const validKey=<T extends object>(object:T,key:unknown):key is keyof T=>typeof key==="string"&&Object.hasOwn(object,key);
const time=(value:unknown):value is number=>typeof value==="number"&&Number.isFinite(value)&&value>=0;
const validHero=(hero:unknown):hero is Governor=>validKey(governors,hero);
export const journeyIds=Object.keys(journeys) as Journey[];
export const journeyUnlocked=(state:Campaign,mission:Journey)=>
  luxuryOrder.indexOf(state.rank)>=luxuryOrder.indexOf(journeys[mission].rank);
export const expeditionSites=(state:Campaign)=>journeyIds.filter(mission=>journeyUnlocked(state,mission)&&!state.adventure.discoveries[mission]);

export function readAdventure(value:unknown):Adventure {
  const stored=record(value);
  const log:Adventure["discoveries"]={};
  for(const [id,raw] of Object.entries(record(stored.discoveries))){
    const entry=record(raw);
    if(validKey(journeys,id)&&validKey(discoveries,entry.object)&&siteDiscoveries[id].includes(entry.object)&&validHero(entry.hero)&&cityId(entry.origin)&&time(entry.at))
      log[id]={object:entry.object,hero:entry.hero,origin:entry.origin,at:entry.at,showcase:cityId(entry.showcase)?entry.showcase:undefined};
  }
  const o=record(stored.order);
  let order:JourneyOrder|undefined;
  if(validKey(journeys,o.mission)&&!log[o.mission]&&cityId(o.origin)&&validHero(o.hero)&&validKey(crews,o.crew)&&
     validKey(journeys[o.mission].objectives,o.objective)&&time(o.departed)&&time(o.arrives)&&o.arrives>=o.departed){
    order={mission:o.mission,origin:o.origin,hero:o.hero,crew:o.crew,objective:o.objective,departed:o.departed,arrives:o.arrives};
    if((o.choice==="cross"||o.choice==="document")&&time(o.returned)&&o.returned>=o.arrives){
      order.choice=o.choice;order.returned=o.returned;
    }
  }
  return {order,discoveries:log,crews:Array.isArray(stored.crews)?[...new Set(stored.crews.filter(id=>validKey(crews,id)))]:[],
    title:typeof stored.title==="string"?stored.title:undefined,
    highlights:Array.isArray(stored.highlights)?[...new Set(stored.highlights.filter(id=>typeof id==="string"&&id.length<=80))].slice(0,3):[]};
}

export function garrisons(realm:Realm) {
  return realm.places.filter(city=>realm.pieces.some(piece=>piece.kind==="barracks"&&cellsOf(piece).every(cell=>contains(city.bounds,cell))));
}
export function freeHeroes(state:Campaign,realm:Realm):Governor[] {
  return (Object.keys(governors) as Governor[]).filter(hero=>state.history.court[hero]?.invitedAt!==undefined&&
    state.adventure.order?.hero!==hero&&!Object.values(realm.council).some(policy=>policy?.governor===hero));
}
export function expeditionPosts(realm:Realm,mission:Journey){
  return mission==="trail"?realm.places.filter(city=>city.id==="capital"):garrisons(realm);
}
export const journeyDuration=(hours:number)=>hours<1?Math.max(1,Math.ceil(hours*60))+" min":hours+" h";
export const canRecruit=(state:Campaign,realm:Realm,crew:Crew)=>crewUnlocked(state.rank,crew)&&!state.adventure.crews.includes(crew)&&(garrisons(realm).length>0||crew==="scouts"&&realm.places.some(city=>city.id==="capital"))&&
  canPay(state.stock,crews[crew].cost);
export function recruitCrew(state:Campaign,realm:Realm,crew:Crew) {
  if(!canRecruit(state,realm,crew))return state;
  const paid=spend(state,crews[crew].cost);
  return paid?{...paid,adventure:{...state.adventure,crews:[...state.adventure.crews,crew]}}:state;
}
export function travelHours(mission:Journey,crew:Crew,hero:Governor,post:City){
  if(mission==="trail")return 5/60;
  return Math.max(1,crews[crew].hours+journeys[mission].extraHours-(hero==="talia"?2:0)-
    (post.specialty==="posto_avancado"?townBonus.march:0));
}
export function launchJourney(state:Campaign,realm:Realm,mission:Journey,origin:City["id"],hero:Governor,crew:Crew,objective:Objective) {
  const adventure=state.adventure;
  const post=expeditionPosts(realm,mission).find(city=>city.id===origin);
  if(!journeyUnlocked(state,mission)||adventure.order||adventure.discoveries[mission]||!post||
    !freeHeroes(state,realm).includes(hero)||!adventure.crews.includes(crew))return state;
  const paid=spend(state,rationFor(realm,post));
  if(!paid)return state;
  const departed=state.simulatedHours;
  const arrives=departed+travelHours(mission,crew,hero,post);
  return {...paid,adventure:{...adventure,order:{mission,origin,hero,crew,objective,departed,arrives}}};
}

export function fieldOptions(order:JourneyOrder) {
  if(order.mission==="trail")return {
    qualified:true,description:"O marco aponta para uma passagem coberta de vegetação. Podemos seguir as marcas ou registrar a pedra e voltar pelo caminho conhecido.",
    cross:"Desenhar o caminho",document:"Registrar o marco",
    tradeoff:"O mapa pode abrir oportunidades de comércio. O registro do marco pode ser exposto para os moradores.",
  };
  if(order.mission==="spring")return {
    qualified:order.objective==="survey"||order.crew==="scouts",
    description:"Siga todo o canal para recuperar o traçado de irrigação, ou registre apenas a nascente para orientar as obras de abastecimento.",
    cross:"Levantar o traçado de irrigação",document:"Registrar a nascente",tradeoff:"O levantamento beneficia um polo agrícola com moinho. O registro melhora o bem-estar numa cidade com serviços de água.",
  };
  if(order.mission==="abbey"){
    const qualified=order.objective==="relic"&&(order.hero==="tomas"||order.crew==="guard");
    return {qualified,description:qualified?"O destacamento pode retirar a matriz sem quebrá-la. Copiar os cadernos mantém o acervo no lugar.":
      "Para transportar a matriz, escolha esse objetivo na partida e leve Tomas ou guardas. O arquivo ainda pode ser copiado.",
      cross:"Recuperar a matriz",document:"Copiar os cadernos",tradeoff:"A matriz ajuda uma cidade de ofícios. Os cadernos integram o patrimônio de uma cidade com biblioteca ou universidade."};
  }
  const qualified=order.objective==="survey"||order.hero==="tomas"||order.crew==="guard";
  return {qualified,description:order.objective==="survey"
    ?"A equipe pode seguir as fundações e desenhar uma carta das duas margens."
    : qualified?"A equipe consegue retirar o marco com cuidado e levá-lo ao Quartel."
    :"O marco é pesado. Sem Tomas ou guardas, a equipe pode registrar a inscrição no local.",
    cross:order.objective==="survey"?"Seguir as fundações e cartografar":"Recuperar o marco",
    document:"Registrar a inscrição e voltar",
    tradeoff:"A carta beneficia o comércio, o marco compõe o patrimônio e a inscrição melhora o bem-estar da cidade que a expõe."};
}

export function chooseInField(state:Campaign,choice:FieldChoice) {
  const order=state.adventure.order;
  if(!order||order.choice||state.simulatedHours+1e-7<order.arrives||(choice==="cross"&&!fieldOptions(order).qualified))return state;
  return {...state,adventure:{...state.adventure,order:{...order,choice,returned:state.simulatedHours+(order.mission==="trail"?3/60:3)}}};
}

export function journeyReturn(state:Campaign) {
  const order=state.adventure.order;
  if(!order?.choice||order.returned===undefined||state.simulatedHours+1e-7<order.returned)return state;
  const object=order.mission==="spring"?(order.choice==="cross"?"irrigation":"watershed"):
    order.mission==="abbey"?(order.choice==="cross"?"matrix":"folio"):
    order.choice==="document"?"inscription":order.mission==="trail"||order.objective==="survey"?"map":"relic";
  const entry:DiscoveryRecord={object,hero:order.hero,origin:order.origin,at:order.returned};
  return {...state,adventure:{...state.adventure,order:undefined,discoveries:{...state.adventure.discoveries,[order.mission]:entry}}};
}

export const exhibitCities=(realm:Realm)=>realm.places.filter(site=>realm.pieces.some(piece=>
  (piece.kind==="monument"||piece.kind==="bronze-statue")&&cellsOf(piece).every(cell=>contains(site.bounds,cell))));

export function exhibitDiscovery(state:Campaign,realm:Realm,mission:Journey,city:City["id"]) {
  const found=state.adventure.discoveries[mission];
  if(!found||found.showcase||!exhibitCities(realm).some(site=>site.id===city))return state;
  const paid=spend(state,exhibitCost);
  if(!paid)return state;
  return {...paid,adventure:{...state.adventure,discoveries:{...state.adventure.discoveries,[mission]:{...found,showcase:city}}}};
}
