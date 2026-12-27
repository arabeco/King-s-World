import type {Cast} from "./encounters";
import {eligible,isPerson,localHeroes,personIds,type People} from "./villagers";
import { cities, contains, type City } from "./cities";
import { canTurn, cellsOf, luxuryLevels, type Kind, type Luxury, type Piece } from "./valley";

export const priorities = { balanced: "Equilíbrio", supply: "Abastecimento", welfare: "Bem-estar", trade: "Comércio" } as const;
export type Priority = keyof typeof priorities;

export const governors = {
  maelis: { name:"Maelis Verdan",focus:"supply",portrait:"/herois/hero-maelis-verdan.jpg",skill:"Colheita",unlock:"rustic",
    description:"Organiza as colheitas e consegue mais alimentos nas encomendas." },
  mira: { name:"Mira Valessa",focus:"welfare",portrait:"/herois/hero-mira-valessa.jpg",skill:"Bem-estar",unlock:"rustic",
    description:"Cuida dos serviços da cidade e consegue mais efeito nas feiras." },
  victor: { name:"Victor Caelmont",focus:"trade",portrait:"/herois/hero-victor-caelmont.jpg",skill:"Comércio",unlock:"prosperous",
    description:"Encontra compradores para os excedentes e reforça a renda do comércio." },
  tomas: { name:"Tomas Ferrocorte",focus:"balanced",portrait:"/herois/hero-tomas-ferrocorte.jpg",skill:"Ofícios",unlock:"prosperous",
    description:"No mandato Equilíbrio, fortalece os ofícios locais e encomenda materiais quando a reserva está baixa." },
  elara: { name:"Elara Voss",focus:"welfare",portrait:"/herois/hero-elara-voss.jpg",skill:"Serviços públicos",unlock:"noble",
    description:"No mandato Bem-estar, reforça os serviços permanentes de cidades com instituições." },
  talia: { name:"Talia Vael",focus:"trade",portrait:"/herois/hero-talia-vael.jpg",skill:"Rotas comerciais",unlock:"royal",
    description:"No mandato Comércio, aumenta a renda de cidades ligadas à capital por rotas pavimentadas." },
  ...localHeroes,
} as const;
export type Governor = keyof typeof governors;
export function governorsFor(state?:{cast?:Cast}|null){
  if(!state?.cast)return governors;
  const roster={...governors};
  for(const id of personIds)roster[id]={...governors[id],name:state.cast.names[id]};
  return roster;
}
export const mandateBudgets = [0, 8, 16, 24] as const;
export type MandateBudget = typeof mandateBudgets[number];
export type Policy = { governor: Governor | null; priority: Priority; budget?: MandateBudget };
export type Council = Partial<Record<City["id"], Policy>>;
export const defaultPolicy: Policy = { governor: null, priority: "balanced" };

export function governorAvailable(governor:Governor,rank:Luxury,council:Council,people?:People) {
  if(isPerson(governor))return eligible(governor,people);
  const order=Object.keys(luxuryLevels);
  return order.indexOf(rank)>=order.indexOf(governors[governor].unlock)||
    Object.values(council).some(policy=>policy?.governor===governor);
}

export function readCouncil(value: unknown,places = cities): Council {
  const result: Council = {};
  const assigned = new Set<Governor>();
  if (!value || typeof value !== "object") return result;
  for (const { id } of places) {
    const entry = (value as Council)[id];
    if (!entry || !Object.hasOwn(priorities, entry.priority)) continue;
    const governor = entry.governor && Object.hasOwn(governors, entry.governor) && !assigned.has(entry.governor) ? entry.governor : null;
    if (governor) assigned.add(governor);
    result[id] = { governor, priority: entry.priority, budget: mandateBudgets.find(budget=>budget===entry.budget)??0 };
  }
  return result;
}

export function updatePolicy(council: Council, id: City["id"], policy: Policy,places = cities): Council {
  const next = { ...council };
  if (policy.governor) for (const { id: other } of places) {
    const prior = next[other];
    if (other !== id && prior?.governor === policy.governor) next[other] = { ...prior, governor: null };
  }
  return { ...next, [id]: policy };
}

export const buildingFunction: Partial<Record<Kind,string>> = {
  house:"Moradia", townhouse:"Moradia urbana", hall:"Administração", mill:"Abastecimento",
  forge:"Ofícios e produção", granary:"Reservas de alimentos", library:"Cuidado e cultura",
  market:"Comércio local", infirmary:"Saúde e bem-estar", crop:"Produção de alimentos",
  orchard:"Pomar e abastecimento", monument:"Cultura e prestígio",
  palace:"Residência de prestígio", citadel:"Residência do soberano e sede da ascensão", cathedral:"Patrimônio e cultura", guildhall:"Ofícios e comércio",
  noblehouse:"Moradia urbana", "formal-garden":"Bem-estar", "marble-fountain":"Praça e bem-estar",
  "bronze-statue":"Patrimônio e prestígio", bridge:"Travessia", "stone-bridge":"Travessia",
  fountain:"Bem-estar", stall:"Comércio local",
};

export function cityReport(city: City, pieces: Piece[], policy: Policy) {
  const bounds = city.bounds;
  let residents = 0, production = 0, care = 0, trade = 0, development = 0;
  for (const p of pieces) {
    if (!cellsOf(p).every(cell => contains(bounds,cell))) continue;
    const level = p.stage === "prosperous" ? 3 : p.stage === "developed" ? 2 : 1;
    if (p.kind === "house" || p.kind === "townhouse" || p.kind==="noblehouse") residents += (p.kind === "house" ? 3 : 5) + level;
    if (p.kind === "mill" || p.kind === "crop" || p.kind === "orchard" || p.kind === "granary") production += 2 + level;
    if (p.kind === "garden" || p.kind === "fountain" || p.kind === "infirmary" || p.kind==="formal-garden" || p.kind==="marble-fountain") care += level + 1;
    if (p.kind === "market" || p.kind === "stall" || p.kind === "forge" || p.kind==="guildhall") trade += level + 1;
    if (canTurn(p.kind) || p.kind === "monument") development += level;
  }
  const aptitude = policy.governor && governors[policy.governor].focus === policy.priority ? 2 : 0;
  const food = production + (policy.priority === "supply" ? 3 + aptitude : 0);
  const satisfaction = Math.min(100, 59 + care*2 + (policy.priority === "welfare" ? 9 + aptitude*2 : 0));
  const prosperity = Math.min(100, 18 + trade*3 + Math.round(production/2) + (policy.priority === "trade" ? 8 + aptitude*2 : 0));
  return { residents, food, satisfaction, prosperity, development };
}
