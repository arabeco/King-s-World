import type { CityClass } from "../../lib/cities";
import type { City, Foundation } from "./cities";
import type { Kind } from "./valley";
import type { Stock } from "./campaign";

type TownType=CityClass|"capital";
export type Specialty=Exclude<CityClass,"neutral">;
export const specialties=["metropole","celeiro","posto_avancado","bastiao"] as const;
export const isSpecialty=(value:unknown):value is Specialty=>specialties.some(id=>id===value);
export const materialDiscount=20;
export const townBonus={housing:4,harvest:20,march:1,reserve:45} as const;
export const benefits={
  metropole:"+"+townBonus.housing+" vagas de moradia",
  celeiro:"+"+townBonus.harvest+"% de alimentos",
  posto_avancado:"−"+townBonus.march+" h na ida das expedições",
  bastiao:"+"+townBonus.reserve+" de capacidade de materiais",
};

export const townTypes={
  capital:{name:"Capital",icon:"./cities/capital-icon.png",detail:"A sede da Coroa tem um tipo fixo."},
  bastiao:{name:"Bastião",icon:"./cities/bastiao-icon.png",detail:"Defesa e reservas"},
  posto_avancado:{name:"Posto Avançado",icon:"./cities/postoavancado-icon.png",detail:"Expedições e apoio militar"},
  celeiro:{name:"Celeiro",icon:"./cities/celeiro-icon.png",detail:"Agricultura e abastecimento"},
  metropole:{name:"Metrópole",icon:"./cities/metropole-icon.png",detail:"Moradia e comércio"},
  neutral:{name:"Neutra",icon:"./cities/neutra-icon.png",detail:"Escolha uma especialização quando quiser."},
} as const satisfies Record<TownType,{name:string;icon:string;detail:string}>;

export const specialtyWorks:Record<Specialty,readonly Kind[]>={
  metropole:["house","townhouse","market","bank"],
  celeiro:["crop","orchard","mill","granary"],
  posto_avancado:["barracks","forge","infirmary","guildhall"],
  bastiao:["watchtower","quarry","warehouse","hospital"],
};

export function townType({city}:{city:City}):TownType {
  return city.id==="capital"?"capital":city.specialty??"neutral";
}

export function specialize(foundations:Foundation[],id:City["id"],specialty:Specialty){
  if(!isSpecialty(specialty))return foundations;
  const record=foundations.find(item=>"cidade-"+item.x+"-"+item.y===id);
  if(!record||record.specialty)return foundations;
  return foundations.map(item=>item===record?{...item,specialty}:item);
}

export function getsDiscount(specialty:Specialty|undefined,kind:Kind){
  return !!specialty&&specialtyWorks[specialty].includes(kind);
}

export function localPrice(cost:Stock,kind:Kind,specialty?:Specialty):Stock {
  if(!getsDiscount(specialty,kind))return cost;
  return {...cost,materials:Math.round(cost.materials*(100-materialDiscount)/100)};
}
