import {newResidents} from "./residentCatalog";
import {initialMorale,clampMorale} from "./morale";
import type {City} from "./cities";
import type {Priority} from "./governance";

const pictures={
  workshop:typeof window==="undefined"?"":new URL("../../public/images/cenas-cozy/oficina.jpg",import.meta.url).href,
  harvest:typeof window==="undefined"?"":new URL("../../public/images/cenas-cozy/colheita.jpg",import.meta.url).href,
  fair:typeof window==="undefined"?"":new URL("../../public/images/cenas-cozy/feira.jpg",import.meta.url).href,
  arrival:typeof window==="undefined"?"":new URL("../../public/images/cenas-cozy/chegada.jpg",import.meta.url).href,
  lookout:typeof window==="undefined"?"":new URL("../../public/images/cenas-cozy/descoberta.jpg",import.meta.url).href,
};
function villager(name:string,craft:string,origin:number,focus:Priority,scene:keyof typeof pictures,x:number,y:number,wish:string,likes=""){
  return {name,craft,origin,focus,portrait:pictures[scene]+"#"+name,x,y,wish,likes};
}
export const villagers={
  ...newResidents,
  rosa:villager("Rosa","Padeira",0,"supply","fair",24,24,"Quer manter o pão barato para todos."),
  dario:villager("Dário","Feirante",0,"trade","fair",83,20,"Sonha em levar a feira às cidades vizinhas."),
  lina:villager("Lina","Aprendiz de Dália",0,"trade","workshop",65,18,"Quer abrir caminho para quem chega de fora.","HBBH"),
  dalia:villager("Dália","Mestra das rodas",0,"balanced","workshop",30,31,"Quer ensinar seu ofício às famílias da vizinhança.","BHHB"),
  iris:villager("Íris","Agricultora",1,"supply","harvest",39,31,"Quer que nenhuma família passe fome."),
  raul:villager("Raul","Caravaneiro",2,"trade","arrival",51,23,"Quer abrir uma rota até a Capital."),
  clara:villager("Clara","Guia",3,"welfare","lookout",40,22,"Quer acolher os viajantes que cruzam o vale."),
  nuno:villager("Nuno","Moleiro",4,"balanced","harvest",23,21,"Quer ensinar a cuidar do moinho."),
};
export type Person=keyof typeof villagers;
export const personIds=Object.keys(villagers) as Person[];
export const isPerson=(id:unknown):id is Person=>typeof id==="string"&&Object.hasOwn(villagers,id);
export type People=Partial<Record<Person,{home:City["id"];level:0|1|2}>>;
export function readPeople(raw:People|undefined,homes:string[]){
  const people:People={};
  let graduated=0;
  for(const id of personIds){
    const item=raw?.[id];
    if(!item||!homes.includes(item.home)||![0,1,2].includes(item.level))continue;
    if(item.level===2&&++graduated>3)continue;
    people[id]={home:item.home,level:item.level};
  }
  return people;
}
export const graduates=(people?:People)=>personIds.filter(id=>people?.[id]?.level===2);
export const eligible=(id:string,people?:People)=>!isPerson(id)||people?.[id]?.level===2;
export const specialties={supply:"Abastecimento",trade:"Comércio",balanced:"Ofícios",welfare:"Bem-estar"};
export const localHeroes=Object.fromEntries(personIds.map(id=>{
  const p=villagers[id];
  return [id,{name:p.name,portrait:p.portrait,focus:p.focus,skill:specialties[p.focus],unlock:"rustic",
    description:p.wish+" Especialidade em "+specialties[p.focus].toLowerCase()+"."}];
})) as Record<Person,{name:string;portrait:string;focus:Priority;skill:string;unlock:"rustic";description:string}>;
export function storyMoral(id:Person,path:string){
  const likes=villagers[id].likes;
  return likes?[...path].reduce((n,c,i)=>clampMorale(n+(c===likes[i]?10:-10)),initialMorale):initialMorale;
}
