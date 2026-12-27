import type {Specialty} from "./cityType";
import type {Campaign,Stock} from "./campaign";
import type {City} from "./cities";
import {competency} from "./cityAffinity";
import type {Governor} from "./governance";

export type ArmyPost={soldiers:number;trained:number;reports:number;supplied:boolean;
  training?:{count:number;readyAt:number};patrol?:{count:number;readyAt:number}};
export type Army=Partial<Record<City["id"],ArmyPost>>;
export type ArmyOrder="recruit"|"train"|"patrol"|"release"|"cancel-training"|"recall";
export const emptyPost=():ArmyPost=>({soldiers:0,trained:0,reports:0,supplied:true});
const integer=(v:unknown,max=100)=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=max;
export function readArmy(value:unknown,ids:string[]):Army{
 const army:Army={};
 if(!value||typeof value!=="object")return army;
 for(const [id,raw] of Object.entries(value)){
  if(!ids.includes(id)||!raw||typeof raw!=="object")continue;
  const p=raw as ArmyPost;if(!integer(p.soldiers,12)||!integer(p.trained,12)||p.trained>p.soldiers)continue;
  const post:ArmyPost={soldiers:p.soldiers,trained:p.trained,reports:integer(p.reports,10000)?p.reports:0,supplied:p.supplied!==false};
  for(const kind of ["training","patrol"] as const){
   const task=p[kind];if(task&&integer(task.count)&&task.count>0&&Number.isFinite(task.readyAt)&&task.readyAt>=0&&
    task.count<=(kind==="training"?p.soldiers-p.trained:p.trained))post[kind]={count:task.count,readyAt:task.readyAt};
  }
  army[id as City["id"]]=post;
 }
 return army;
}
export const armyAt=(state:Pick<Campaign,"army">,id:City["id"])=>state.army?.[id]??emptyPost();
export const armyCapacity=(population:number,barracks:boolean,specialty?:Specialty)=>Math.max(0,Math.min(barracks?(specialty==="posto_avancado"?12:8):2,Math.floor(population*.4),Math.floor(population)-4));
export const armyUpkeep=(soldiers:number)=>({food:soldiers*.12,gold:soldiers*.08});
export function armyQuote(state:Campaign,city:{id:City["id"];population:number;barracks:boolean;specialty?:Specialty;connected:boolean;governor?:Governor|null},order:ArmyOrder,count:number){
 const post=armyAt(state,city.id),cost:Stock={food:0,materials:0,gold:0};
 const capacity=armyCapacity(city.population,city.barracks,city.specialty);
 const command=city.governor?competency(city.governor,"command"):0;
 let reason="",hours=0;
 if(!integer(count,8)||count<1)reason="Escolha de 1 a 8 moradores.";
 else if(!city.connected&&!["release","cancel-training","recall"].includes(order))reason="Ligue a cidade à Capital.";
 else if(order==="recruit"){
  cost.materials=count*2;cost.gold=count*2;
  if(post.soldiers+count>capacity)reason="Sem vagas militares. Preserve pelo menos quatro civis e 60% da população.";
 }else if(order==="train"){
  cost.materials=count;cost.gold=count;hours=8-command*.5;
  if(post.training)reason="Há um treinamento em andamento.";
  else if(count>post.soldiers-post.trained)reason="Recrute moradores para treinar.";
  else if(!post.supplied||state.stock.food<=0||state.stock.gold<=0)reason="Reponha alimentos e ouro.";
 }else if(order==="patrol"){
  cost.food=count;hours=Math.max(4,9-count);
  if(post.patrol)reason="Há uma patrulha em andamento.";
  else if(count>post.trained)reason="Escolha soldados treinados disponíveis.";
  else if(!post.supplied||state.stock.food<=0||state.stock.gold<=0)reason="Reponha alimentos e ouro.";
 }else if(order==="cancel-training"){
  if(!post.training)reason="Não há treinamento para cancelar.";
 }else if(order==="recall"){
  if(!post.patrol)reason="Não há patrulha para recolher.";
 }else if(order==="release"){
  if(post.training||post.patrol)reason="Cancele o treinamento ou recolha a patrulha antes de dispensar.";
  else if(count>post.soldiers)reason="Não há tantos soldados nesta cidade.";
 }
 if(!reason&&(state.stock.food<cost.food||state.stock.materials<cost.materials||state.stock.gold<cost.gold))reason="Recursos insuficientes.";
 return {cost,reason,hours,capacity,command,post};
}
export function orderArmy(state:Campaign,city:Parameters<typeof armyQuote>[1],order:ArmyOrder,count:number):Campaign{
 const q=armyQuote(state,city,order,count);if(q.reason)return state;
 const post={...q.post},at=state.simulatedHours;
 if(order==="recruit")post.soldiers+=count;
 if(order==="train")post.training={count,readyAt:at+q.hours};
 if(order==="patrol")post.patrol={count,readyAt:at+q.hours};
 if(order==="cancel-training")post.training=undefined;
 if(order==="recall")post.patrol=undefined;
 if(order==="release"){post.soldiers-=count;post.trained=Math.min(post.trained,post.soldiers)}
 return {...state,stock:{food:state.stock.food-q.cost.food,materials:state.stock.materials-q.cost.materials,gold:state.stock.gold-q.cost.gold},
  army:{...state.army,[city.id]:post}};
}
export function advanceArmy(state:Campaign,connected?:Set<string>):Campaign{
 if(!state.army)return state;
 const army:Army={...state.army};let residents=state.residents;
 for(const [id,prior] of Object.entries(army)){
  if(!prior)continue;const post={...prior},city=id as City["id"];
  post.supplied=state.stock.food>0&&state.stock.gold>0&&(!connected||connected.has(id));
  if(post.training&&post.training.readyAt<=state.simulatedHours){
   if(post.supplied){post.trained=Math.min(post.soldiers,post.trained+post.training.count);post.training=undefined}
  }
  if(post.patrol&&post.patrol.readyAt<=state.simulatedHours){
   if(post.supplied){
    const patrolCount=post.patrol.count;post.reports++;post.patrol=undefined;
    const population=residents[city];
    if(population)residents={...residents,[city]:{...population,satisfaction:Math.min(96,population.satisfaction+Math.min(4,patrolCount+1))}};
   }
  }
  army[city]=post;
 }
 return {...state,army,residents};
}
