import { cityBuiltLevels } from "./catalog";
import type { CozyState } from "./types";

export const KINGDOM_CHAPTERS = [
  { id: "foundation", name: "Fundação", goals: [
    { id: "factory", label: "Construa a primeira Fábrica", target: 1 },
    { id: "council", label: "Tome a primeira decisão no Conselho", target: 1 },
    { id: "explore", label: "Explore cinco pontos do mapa", target: 5 },
    { id: "recruit", label: "Recrute o primeiro grupo", target: 1 },
    { id: "festival", label: "Dê uma festa numa cidade", target: 1 },
  ] },
  { id: "growth", name: "Crescimento", goals: [
    { id: "cities", label: "Governe três cidades", target: 3 },
    { id: "building", label: "Leve um prédio ao nível 3", target: 3 },
    { id: "missions", label: "Vença três missões", target: 3 },
    { id: "research", label: "Conclua dois níveis de pesquisa", target: 2 },
    { id: "loyalty", label: "Alcance 80% de lealdade em uma cidade", target: 80 },
  ] },
  { id: "glory", name: "Glória", goals: [
    { id: "development", label: "Leve uma cidade a 15/15", target: 15 },
    { id: "monument", label: "Erga um Monumento", target: 1 },
    { id: "help", label: "Apoie um aliado ou atenda cinco pedidos do povo", target: 5 },
    { id: "happy-day", label: "Passe um dia com todas as cidades a 60% de satisfação ou mais", target: 1 },
    { id: "celebrations", label: "Dê uma festa e promova uma feira no mesmo dia", target: 1 },
  ] },
  { id: "exodus", name: "Êxodo", goals: [
    { id: "influence", label: "Alcance 1.500 de Glória", target: 1500 },
    { id: "path", label: "Escolha como atravessar", target: 1 },
    { id: "portal", label: "Atravesse o Portal", target: 1 },
  ] },
] as const;

type Goal = (typeof KINGDOM_CHAPTERS)[number]["goals"][number]["id"];
type Chapter = (typeof KINGDOM_CHAPTERS)[number]["id"];
export const BOOK_CHAPTER_REWARDS = {growth:100,glory:150} as const;
const GOAL_MATERIALS: Record<Chapter,number> = {foundation:15,growth:20,glory:25,exodus:25};
export type KingdomBookState = {
  completed?: Partial<Record<Goal, true>>;
  factoryBuilt?: true;
  recruited?: true;
  exploredPoints?: string[];
  localRequests?: number;
  happySince?: number;
  founderRewardClaimed?: true;
  goalsClaimed?: Partial<Record<Goal,true>>;
  chaptersClaimed?: Partial<Record<keyof typeof BOOK_CHAPTER_REWARDS,true>>;
};

export function kingdomBookProgress(state: CozyState, influence: number, now: number, dayMs: number) {
  const book = state.kingdomBook;
  const crossed = state.portalCrossedAt !== null || Boolean(state.ascension);
  const current: Record<Goal, number> = {
    factory: Number(Boolean(book?.factoryBuilt)),
    council: state.decreesSigned.length,
    explore: book?.exploredPoints?.length??0,
    recruit: Number(Boolean(book?.recruited)),
    festival: Number(state.cityCelebrations?.festivalDay !== undefined),
    cities: state.cities.length,
    building: Math.max(0, ...state.cities.flatMap(city=>Object.values(city.sectors))),
    missions: Math.max(state.missionWins??0,state.hordesWon),
    research: Object.values(state.research).reduce((sum,level)=>sum+level,0),
    loyalty: Math.max(0, ...state.cities.map(city=>city.life?.loyalty??70)),
    development: Math.max(0, ...state.cities.map(cityBuiltLevels)),
    monument: Number(state.cities.some(city=>city.wonder)||Boolean(state.progression?.feats.wonders.length)),
    help: state.progression?.feats.supports.length ? 5 : book?.localRequests??0,
    "happy-day": Number(book?.happySince!==undefined && now-book.happySince>=dayMs),
    celebrations: Number(Boolean(state.cityCelebrations?.sameDay)),
    influence,
    path: Number(crossed||Boolean(state.portalRite)),
    portal: Number(crossed),
  };
  return KINGDOM_CHAPTERS.map(chapter => ({
    ...chapter,
    goals: chapter.goals.map(goal => {
      const progress = book?.completed?.[goal.id] ? goal.target : Math.min(goal.target,current[goal.id]);
      return {...goal, progress, complete: progress>=goal.target, materials:GOAL_MATERIALS[chapter.id],
        claimed:Boolean(book?.goalsClaimed?.[goal.id])};
    }),
  }));
}

export function recordKingdomBook(state: CozyState, influence: number, now: number, dayMs: number) {
  const book=state.kingdomBook??={};
  for (const chapter of kingdomBookProgress(state,influence,now,dayMs)) {
    for (const goal of chapter.goals) {
      if (goal.complete) (book.completed??={})[goal.id]=true;
    }
  }
  if (state.cities.length && state.cities.every(city=>(city.life?.contentment??state.satisfaction)>=60))
    book.happySince??=now;
  else delete book.happySince;
}
