import {settleLocals,meetEarly} from "./encounters";
import {eligible} from "./villagers";
import type { Campaign, Realm } from "./campaign";
import type { City } from "./cities";
import { governors, governorsFor, type Governor } from "./governance";
import { luxuryLevels, name, type Kind, type Luxury } from "./valley";
import { discoveries } from "./expeditions";

type CityId = City["id"];
const vocations=["Abastecimento","Ofícios","Comércio"] as const;
type Vocation=typeof vocations[number];
const vocationId=(value:unknown):value is Vocation=>vocations.some(vocation=>vocation===value);
type Fact =
  | {kind:"foundation"|"legacy";city:CityId}
  | {kind:"appointment";city:CityId;hero:Governor;from?:CityId}
  | {kind:"population"|"route"|"network";city:CityId;value:number}
  | {kind:"work";city:CityId;building:Kind;hero?:Governor}
  | {kind:"vocation";city:CityId;vocation:Vocation}
  | {kind:"ascension";rank:Luxury}
  | {kind:"discovery"|"exhibit";city:CityId;hero:Governor;object:keyof typeof discoveries};
export type ChronicleEvent = Fact & {at:number};
type CityHistory = {founded?:number; peak:number; governors:Governor[]; works:Kind[]; vocations:Vocation[]; bestRoute:number; connected?:boolean; celebrated?:boolean};
type HeroHistory = {invitedAt?:number; hours:number; deeds:number};
export type ReignHistory = {cities:Partial<Record<CityId,CityHistory>>; court:Partial<Record<Governor,HeroHistory>>; events:ChronicleEvent[]; archive:ChronicleEvent[]};
const enduring = (fact:Fact) => fact.kind==="foundation"||fact.kind==="legacy"||fact.kind==="work"||
  fact.kind==="ascension"||fact.kind==="discovery"||fact.kind==="exhibit";

const cityId = (value:unknown):value is CityId =>
  typeof value==="string"&&(value==="capital"||/^cidade-\d+-\d+$/.test(value));
const heroId = (value:unknown):value is Governor => typeof value==="string"&&Object.hasOwn(governors,value);
const buildingId = (value:unknown):value is Kind => typeof value==="string"&&Object.hasOwn(name,value);
const number = (value:unknown,maximum=Number.MAX_SAFE_INTEGER) =>
  typeof value==="number"&&Number.isFinite(value)?Math.max(0,Math.min(value,maximum)):0;
const cityDefault:CityHistory={peak:0,governors:[],works:[],vocations:[],bestRoute:0};
const heroDefault:HeroHistory={hours:0,deeds:0};
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==="object"?value as Record<string,unknown>:{};

export function readHistory(value:unknown):ReignHistory {
  const data=record(value);
  const cities:ReignHistory["cities"]={};
  const court:ReignHistory["court"]={};
  for(const [id,raw] of Object.entries(record(data.cities))) {
    if(!cityId(id))continue;
    const entry=record(raw);
    cities[id]={founded:typeof entry.founded==="number"?number(entry.founded):undefined,
      peak:number(entry.peak,5000),bestRoute:number(entry.bestRoute,4),celebrated:entry.celebrated===true,
      connected:typeof entry.connected==="boolean"?entry.connected:undefined,
      governors:Array.isArray(entry.governors)?[...new Set(entry.governors.filter(heroId))]:[],
      works:Array.isArray(entry.works)?[...new Set(entry.works.filter(buildingId))]:[],
      vocations:Array.isArray(entry.vocations)?[...new Set(entry.vocations.filter(vocationId))]:[]};
  }
  for(const [id,raw] of Object.entries(record(data.court))) {
    if(!heroId(id))continue;
    const entry=record(raw);
    court[id]={invitedAt:typeof entry.invitedAt==="number"?number(entry.invitedAt):undefined,hours:number(entry.hours),deeds:number(entry.deeds)};
  }
  function readEvents(input:unknown,limit:number) {
  const events:ChronicleEvent[]=[];
  for(const raw of Array.isArray(input)?input.slice(-limit):[]) {
    const event=record(raw);
    const at=number(event.at);
    if(event.kind==="ascension"&&typeof event.rank==="string"&&Object.hasOwn(luxuryLevels,event.rank)) {
      events.push({kind:event.kind,rank:event.rank as Luxury,at});
    } else if(cityId(event.city)) {
      const city=event.city;
      if(event.kind==="foundation"||event.kind==="legacy") events.push({kind:event.kind,city,at});
      if(event.kind==="appointment"&&heroId(event.hero)) events.push({kind:event.kind,city,hero:event.hero,from:cityId(event.from)?event.from:undefined,at});
      if(event.kind==="work"&&buildingId(event.building)) events.push({kind:event.kind,city,building:event.building,
        ...(heroId(event.hero)?{hero:event.hero}:{}),at});
      if((event.kind==="discovery"||event.kind==="exhibit")&&heroId(event.hero)&&typeof event.object==="string"&&Object.hasOwn(discoveries,event.object))
        events.push({kind:event.kind,city,hero:event.hero,object:event.object as keyof typeof discoveries,at});
      if(event.kind==="vocation"&&vocationId(event.vocation)) events.push({kind:event.kind,city,vocation:event.vocation,at});
      if(event.kind==="population"||event.kind==="route"||event.kind==="network") events.push({kind:event.kind,city,value:number(event.value,5000),at});
    }
  }
  return events;
  }
  const events=readEvents(data.events,120);
  const archive=Array.isArray(data.archive)?readEvents(data.archive,300).filter(enduring):events.filter(enduring);
  return {cities,court,events,archive};
}

export function openingHistory():ReignHistory {
  const foundation:ChronicleEvent={kind:"foundation",city:"capital",at:0};
  return {cities:{capital:{...cityDefault,founded:0,peak:8}},court:{},events:[foundation],archive:[foundation]};
}

export function chronicleFact(state:Campaign,fact:Fact,at=state.simulatedHours):Campaign {
  const history=state.history;
  const event={...fact,at};
  const events=[...history.events,event].slice(-120);
  return {...state,history:{...history,events,archive:enduring(fact)?[...history.archive,event]:history.archive}};
}

export function inviteHero(state:Campaign,hero:Governor):Campaign {
  if(!eligible(hero,state.people)||!Object.hasOwn(governors,hero)||state.history.court[hero]?.invitedAt!==undefined)return state;
  const rank=Object.keys(luxuryLevels);
  if(rank.indexOf(state.rank)<rank.indexOf(governors[hero].unlock))return state;
  const history=state.history;
  const prior=history.court[hero]??heroDefault;
  return {...state,history:{...history,court:{...history.court,[hero]:{...prior,invitedAt:state.simulatedHours}}}};
}

export function registerCity(state:Campaign,id:CityId,peak:number):Campaign {
  state=settleLocals(state,id);
  return chronicleFact({...state,history:{...state.history,cities:{...state.history.cities,
    [id]:{...cityDefault,founded:state.simulatedHours,peak}}}},{kind:"foundation",city:id});
}

export function registerAppointment(state:Campaign,id:CityId,hero:Governor,from?:CityId):Campaign {
  const prior=state.history.cities[id]??cityDefault;
  return chronicleFact({...state,history:{...state.history,cities:{...state.history.cities,
    [id]:{...prior,governors:[...new Set([...prior.governors,hero])]}}}},{kind:"appointment",city:id,hero,from});
}

const importantWorks:Kind[]=["plaza","formal-garden","palace","cathedral","theater","aqueduct","monument",
  "bronze-statue","university","hospital","port","embassy","barracks"];

export function registerWork(state:Campaign,id:CityId,building:Kind,hero?:Governor|null):Campaign {
  state=meetEarly(state,id,"work",building);
  const prior=state.history.cities[id]??cityDefault;
  if(!importantWorks.includes(building)||prior.works.includes(building))return state;
  return chronicleFact({...state,history:{...state.history,cities:{...state.history.cities,[id]:{
    ...prior,works:[...prior.works,building]}}}},{kind:"work",city:id,building,...(hero?{hero}:{})});
}

export function recordDeed(state:Campaign,hero:Governor,celebratedCity?:CityId):Campaign {
  const history=state.history;
  const prior=history.court[hero]??heroDefault;
  const city=celebratedCity ? history.cities[celebratedCity]??cityDefault : undefined;
  const cities=city ? {...history.cities,[celebratedCity!]:{...city,celebrated:true}} : history.cities;
  return {...state,history:{...history,cities,court:{...history.court,[hero]:{...prior,deeds:prior.deeds+1}}}};
}

const milestones=[6,12,20,30,50,70,90,110,130,150];

export function progressHistory(state:Campaign,realm:Realm,elapsed:number,
  reports:ReadonlyMap<CityId,{quality:number;contributions:string[]}>):Campaign {
  const history=state.history;
  const cities={...history.cities},court={...history.court};
  const facts:Fact[]=[];
  for(const city of realm.places) {
    const prior=cities[city.id]??cityDefault;
    const peak=Math.max(prior.peak,Math.floor((state.residents[city.id]?.population??0)+1e-7));
    const report=reports.get(city.id);
    const bestRoute=Math.max(prior.bestRoute,report?.quality??0);
    const connected=(report?.quality??0)>0;
    if(milestones.some(mark=>mark>prior.peak&&mark<=peak)&&prior.peak>0) facts.push({kind:"population",city:city.id,value:peak});
    if(city.id!=="capital"&&bestRoute>=2&&bestRoute>prior.bestRoute) facts.push({kind:"route",city:city.id,value:bestRoute});
    if(bestRoute>=2&&prior.bestRoute<2)state=meetEarly(state,city.id,"road");
    if(prior.connected!==undefined&&prior.connected!==connected) facts.push({kind:"network",city:city.id,value:connected?1:0});
    const hero=realm.council[city.id]?.governor;
    const previousGovernors=hero&&!prior.governors.includes(hero)?[...prior.governors,hero]:prior.governors;
    const achieved=peak>=6&&report?.quality
      ? report.contributions.filter(vocationId).filter(vocation=>!prior.vocations.includes(vocation)) : [];
    for(const vocation of achieved) facts.push({kind:"vocation",city:city.id,vocation});
    cities[city.id]={...prior,peak,bestRoute,connected,governors:previousGovernors,vocations:[...prior.vocations,...achieved]};
    if(hero) {
      const previous=court[hero]??heroDefault;
      court[hero]={...previous,invitedAt:previous.invitedAt??Math.max(0,state.simulatedHours-elapsed),hours:previous.hours+elapsed};
    }
  }
  const events=facts.length?[...history.events,...facts.map(fact=>({...fact,at:state.simulatedHours}))].slice(-120):history.events;
  return {...state,history:{...history,cities,court,events}};
}

export const reignDay=(hour:number)=>"Dia "+(Math.floor(hour/24)+1);
export const experienceTitle=(hours:number)=>hours>=96?"Veterano":hours>=24?"Experiente":hours>0?"Em primeiro mandato":"Sem mandato";

export function reignTitles(state:Campaign) {
  return ["Fundador do Vale",...(state.adventure.discoveries.bridge?["Guardião das Travessias"]:[]),
    ...(state.legacyCities.length?["Protetor das Cidades"]:[])];
}

export function bookEntries(state:Campaign,cityName:(id:CityId)=>string) {
  const governors=governorsFor(state);
  const entries=new Map<string,{id:string;label:string;at?:number}>();
  for(const event of [...state.history.archive].reverse()) {
    const subject=event.kind==="ascension"?event.rank:event.kind==="work"?event.city+":"+event.building:
      "city" in event?event.city:"";
    const id=event.kind+":"+subject;
    if(!entries.has(id))entries.set(id,{id,label:eventTitle(event,cityName,state),at:event.at});
  }
  for(const [id,hero] of Object.entries(state.history.court)) if(hero.deeds>0&&heroId(id)) {
    const key="hero:"+id;
    entries.set(key,{id:key,label:governors[id].name+" · "+hero.deeds+(hero.deeds===1?" realização":" realizações")});
  }
  return [...entries.values()];
}

export function eventTitle(event:ChronicleEvent,cityName:(id:CityId)=>string,state?:Campaign) {
  const governors=governorsFor(state);
  if(event.kind==="ascension")return "Ascensão · "+luxuryLevels[event.rank];
  const city=cityName(event.city);
  switch(event.kind) {
    case "foundation":return "Fundação de "+city;
    case "legacy":return "Legado dedicado em "+city;
    case "appointment":return governors[event.hero].name+(event.from?" chegou de "+cityName(event.from)+" para governar ":" assumiu o governo de ")+city;
    case "population":return city+" alcançou "+event.value+" moradores";
    case "route":return city+" abriu uma ligação de "+["","","cascalho","pedra","pavimento imperial"][event.value]+" até a capital";
    case "network":return event.value?city+" voltou ao tesouro comum":city+" ficou sem ligação com a capital";
    case "discovery":return governors[event.hero].name+" trouxe "+discoveries[event.object].title.toLocaleLowerCase("pt-BR")+" para "+city;
    case "exhibit":return city+" dedicou um monumento à descoberta: "+discoveries[event.object].title;
    case "work":return name[event.building]+" inaugurado em "+city;
    case "vocation":return city+" passou a contribuir com "+event.vocation.toLocaleLowerCase("pt-BR");
  }
}
