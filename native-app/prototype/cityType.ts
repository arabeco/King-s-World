import type { CityClass } from "../../lib/cities";
import type { City, Foundation } from "./cities";
import type { Kind, Piece } from "./valley";
import { contains } from "./cities";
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
  posto_avancado:"12 vagas com quartel · −"+townBonus.march+" h em expedições",
  bastiao:"+"+townBonus.reserve+" de capacidade de materiais",
};

export const townTypes={
  capital:{name:"Capital",icon:"./cities/capital-icon.png",detail:"A sede da Coroa tem um tipo fixo."},
  bastiao:{name:"Bastião",icon:"./cities/bastiao-icon.png",detail:"Sustentar as obras do reino"},
  posto_avancado:{name:"Posto Avançado",icon:"./cities/postoavancado-icon.png",detail:"Formar a guarda do reino"},
  celeiro:{name:"Celeiro",icon:"./cities/celeiro-icon.png",detail:"Alimentar as cidades do vale"},
  metropole:{name:"Metrópole",icon:"./cities/metropole-icon.png",detail:"Acolher famílias e comerciantes"},
  neutral:{name:"Neutra",icon:"./cities/neutra-icon.png",detail:"Escolha uma especialização quando quiser."},
} as const satisfies Record<TownType,{name:string;icon:string;detail:string}>;

export const specialtyWorks:Record<Specialty,readonly Kind[]>={
  metropole:["house","townhouse","market","bank"],
  celeiro:["crop","orchard","mill","granary"],
  posto_avancado:["barracks","forge","infirmary","guildhall"],
  bastiao:["watchtower","quarry","warehouse","hospital"],
};

// Shared by the catalogue, placement preview and authoritative command handler.
// Caps count a family together, so a visual variant cannot bypass the limit.
export const cityDistricts=[
  {id:"homes",name:"Moradias",kinds:["house","townhouse","noblehouse"],base:8,capital:16,metropole:16},
  {id:"farms",name:"Fazendas e pomares",kinds:["crop","orchard"],base:4,capital:8,celeiro:12},
  {id:"mills",name:"Moinhos",kinds:["mill"],base:1,capital:2,celeiro:3},
  {id:"stores",name:"Celeiros",kinds:["granary"],base:1,capital:2,celeiro:3},
  {id:"trade",name:"Mercados e bancas",kinds:["market","stall"],base:2,capital:4,metropole:6},
  {id:"banks",name:"Bancos",kinds:["bank"],base:1,capital:2,metropole:3},
  {id:"workshops",name:"Forjas e guildas",kinds:["forge","guildhall"],base:2,capital:4,bastiao:5,posto_avancado:3},
  {id:"reserves",name:"Armazéns",kinds:["warehouse"],base:1,capital:2,bastiao:4},
  {id:"quarries",name:"Pedreiras",kinds:["quarry"],base:1,capital:2,bastiao:3},
  {id:"barracks",name:"Quartéis",kinds:["barracks"],base:1,capital:1,posto_avancado:1},
  {id:"towers",name:"Torres de vigia",kinds:["watchtower"],base:1,capital:1,bastiao:1,posto_avancado:1},
] as const;
type District=typeof cityDistricts[number];
export function districtLimit(city:Pick<City,"id"|"specialty">,district:District){
 const profile=city.id==="capital"?"capital":city.specialty??"neutral";
 return (district as unknown as Record<string,number>)[profile]??district.base;
}
export function districtFor(kind:Kind){return cityDistricts.find(d=>(d.kinds as readonly Kind[]).includes(kind))}
export function districtUsage(city:City,district:District,pieces:Piece[]){
 return pieces.filter(p=>!p.natural&&contains(city.bounds,p)&&(district.kinds as readonly Kind[]).includes(p.kind)).length;
}
export function cityBuildingError(city:City|undefined,kind:Kind,pieces:Piece[]){
 const district=districtFor(kind);
 if(!city||!district)return "";
 const max=districtLimit(city,district);
 return districtUsage(city,district,pieces)>=max?district.name+": limite de "+max+" em "+city.name+". Melhore as construções existentes ou use outra cidade.":"";
}
export const cityPurpose={
 celeiro:"Alimente a rede. Reserve espaço para plantações e armazene a colheita.",
 metropole:"Acolha famílias e concentre o comércio do reino.",
 bastiao:"Sustente as obras e proteja as reservas com uma linha de vigia.",
 posto_avancado:"Prepare tropas e apoie patrulhas e expedições perto da fronteira.",
} as const;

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
