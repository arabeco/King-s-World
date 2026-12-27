import {meetingOf} from "./encounters";
import {bondOf,initialMorale} from "./morale";
import {setBond} from "./riverStory";
import {cityStatus,type Campaign,type realmEconomy} from "./campaign";
import type {City} from "./cities";
import {inviteHero} from "./reignHistory";
import {isPerson,personIds,villagers,storyMoral,type Person} from "./villagers";

type Economy=ReturnType<typeof realmEconomy>;
export type ResidentOrder={type:"resident";person:Person;city:City["id"];level:number}&
  ({action:"study"}|{action:"move";target:City["id"]});

export function homeOf(state:Campaign,id:Person,cities:City[]){
  const profile=villagers[id];
  if(profile.likes&&!state.riverPath)return;
  if(state.people?.[id])return state.people[id].home;
  if(!state.cast||profile.likes)return cities[profile.origin]?.id;
  const meeting=meetingOf(state,id);
  if(meeting&&meeting.at<=state.simulatedHours)return meeting.city;
}
export function moralOf(state:Campaign,id:Person){
  return bondOf(state,id,storyMoral(id,state.riverPath??""));
}
export function contentment(state:Campaign,id:Person,town:number){
  return Math.max(0,Math.min(100,Math.round(town+(moralOf(state,id)-initialMorale)*0.6)));
}
export function tuition(level:number){return level===0?4:8;}
export function lessonBlock(state:Campaign,id:Person){
  const level=state.people?.[id]?.level??0;
  if(level===2)return "Formação concluída";
  if(!level&&personIds.filter(key=>state.people?.[key]?.level).length>=3)return "As três vagas de formação estão ocupadas.";
  if(state.stock.gold-state.reserve.gold<tuition(level))return "Falta ouro livre acima da reserva.";
}
export function applyResidentOrder(state:Campaign,economy:Economy,order:Record<string,unknown>):Campaign{
  const id=order.person;
  if(!isPerson(id))return state;
  const town=economy.find(t=>t.city.id===order.city);
  const level=state.people?.[id]?.level??0;
  if(!town||order.level!==level||homeOf(state,id,economy.map(t=>t.city))!==town.city.id)return state;
  const home=town.city.id;
  if(order.action==="study"){
    if(lessonBlock(state,id))return state;
    const next:Campaign={...state,stock:{...state.stock,gold:state.stock.gold-tuition(level)},
      people:{...state.people,[id]:{home,level:level===0?1:2}}};
    return level===0?next:inviteHero(setBond(next,id,moralOf(state,id)),id);
  }
  const dest=economy.find(t=>t.city.id===order.target);
  if(order.action!=="move"||!dest||dest===town||!dest.connected||!town.connected||state.adventure.order?.hero===id)return state;
  const from=state.residents[home],to=state.residents[dest.city.id];
  if(!from||!to||from.population<2||cityStatus(state,dest).capacity<to.population+1)return state;
  return {...state,people:{...state.people,[id]:{home:dest.city.id,level}},
    residents:{...state.residents,[home]:{...from,population:from.population-1},[dest.city.id]:{...to,population:to.population+1}}};
}

// The population is simulated collectively. Cards show only people important to this reign.
export function notableResidents(state:Campaign,ids:Person[],governor?:string){
  const priority=(id:Person)=>
    (id===governor?1000:0)+
    ((state.people?.[id]?.level??0)>0?400:0)+
    (id==="lina"||id==="dalia"?200:0)+
    Math.abs(moralOf(state,id)-50)+
    (meetingOf(state,id)?.at??0)/10000;
  return ids.slice().sort((a,b)=>priority(b)-priority(a)||a.localeCompare(b)).slice(0,6);
}
