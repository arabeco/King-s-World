import type {
  CozyCity,
  CozyHeroRole,
  CozyResearch,
  CozySector,
  CozyState,
  CozyTroop,
  CozyWorld,
} from "./types";

/** Shared duration preview; the server still validates and commits every order. */
export const researchCost=(state:CozyState,level:number)=>Math.round(200*1.7**level*(state.progression?.balance?.expressEconomy?0.25:1));
export const upgradeCost=(state:CozyState,level:number)=>Math.round(150*(state.progression?.balance?.constructionGrowth??1.42)**level);
export const planningCapacity=(state:CozyState)=>state.progression?.balance?.plannedCapacity??4;
export function getCozyResearchDurationMs(state:CozyState,research:CozyResearch,dayMs:number,level=state.research[research]):number {
  const sages=state.heroes.filter(hero=>hero.role==="sage"&&hero.cityId!==null)
    .reduce((sum, hero) => sum + assignedHeroStrength(state, hero.cityId), 0);
  return Math.round(dayMs*(0.25+level*0.1)*(1-Math.min(4,sages)*0.15));
}

export function getCozyUpgradeDurationMs(
  state: CozyState,
  city: CozyCity,
  sector: CozySector,
  dayMs: number,
): number {
  const engineer = assignedCityHero(state, city)?.role === "engineer";
  return Math.round(
    dayMs * (0.04 + city.sectors[sector] * 0.014) * (engineer ? 1 - 0.25 * cityHeroStrength(city, "engineer") : 1),
  );
}

export const SECTORS: { id: CozySector; name: string; description: string }[] =
  [
    {
      id: "administration",
      name: "Administração",
      description:
        "Organiza a cidade e aumenta a produção de materiais. O Conselho cuida das decisões do reino.",
    },
    {
      id: "economy",
      name: "Economia",
      description:
        "Fazendas e oficinas produzem alimento e materiais automaticamente.",
    },
    {
      id: "society",
      name: "Sociedade",
      description:
        "Moradia, emprego e bem-estar. Contribui para a influência social.",
    },
    {
      id: "recruitment",
      name: "Recrutamento",
      description:
        "Aumenta a capacidade do exército global e reduz o custo das tropas.",
    },
    {
      id: "defense",
      name: "Defesa",
      description: "As muralhas somam proteção à defesa global contra hordas.",
    },
  ];

// Keep the stored construction keys so orders, battle reports and city ownership share one schema.
const BUILDINGS: typeof SECTORS = [
  { id: "economy", name: "Fábrica", description: "Aumenta a produção de materiais e a capacidade das coletas que partem desta cidade." },
  { id: "recruitment", name: "Quartel", description: "Abre vagas no exército do reino e aumenta a defesa da cidade." },
  { id: "administration", name: "Palácio", description: "Fortalece o trabalho do herói que governa a cidade." },
  { id: "society", name: "Praça", description: "Amortece as quedas de satisfação da população." },
  { id: "defense", name: "Templo", description: "Ajuda a manter a lealdade da cidade." },
];

export const cityStructures = (city: Pick<CozyCity, "cityBuildings">) => city.cityBuildings ? BUILDINGS : SECTORS;
export const cityStructureLimit = (city: Pick<CozyCity, "cityBuildings">) => city.cityBuildings ? 3 : 10;
export function cityUpgradeCost(state: CozyState, city: CozyCity, level: number) {
  const costLevel = city.cityBuildings
    ? Math.round(level * (COZY_LIMITS.sectorLevel - 1) / (cityStructureLimit(city) - 1))
    : level;
  return upgradeCost(state, costLevel);
}
export const cityDefenseLevel = (city: CozyCity) => city.sectors[city.cityBuildings ? "recruitment" : "defense"];
export const cityMaterialsBase = (city: CozyCity, role?: CozyHeroRole) =>
  120 + city.sectors.economy * 85 * (city.cityBuildings && role === "administrator" ? 1.2 : 1)
    + (city.cityBuildings ? 0 : city.sectors.administration * 15);
export const citySuppliesBase = (city: CozyCity) => 70 + (city.cityBuildings ? 0 : city.sectors.economy * 50);
export const cityHeroStrength = (city: CozyCity, role?: CozyHeroRole) =>
  city.cityBuildings ? 1 + city.sectors.administration / cityStructureLimit(city) * (role === "engineer" ? 1.2 : 1) : 1;
export const assignedCityHero = (state: CozyState, city: CozyCity) =>
  state.heroes.find(hero => hero.id === city.heroId && hero.cityId === city.id);
export function assignedHeroStrength(state: CozyState, cityId: string | null) {
  const city = state.cities.find(entry => entry.id === cityId);
  return city ? cityHeroStrength(city) : 1;
}
export const cityBuiltLevels = (city: CozyCity) =>
  cityStructures(city).reduce((sum, { id }) => sum + Math.max(0, Math.min(cityStructureLimit(city), city.sectors[id])), 0);
export const cityReadyForMonument = (city: CozyCity) =>
  !city.wonder && cityStructures(city).every(({ id }) => city.sectors[id] >= cityStructureLimit(city));
export const TROOPS: {
  id: CozyTroop;
  name: string;
  power: number;
  baseCost: number;
  unlockResearch: number;
}[] = [
  { id: "militia", name: "Milícia", power: 1, baseCost: 12, unlockResearch: 0 },
  {
    id: "shooters",
    name: "Atiradores",
    power: 3,
    baseCost: 34,
    unlockResearch: 1,
  },
  {
    id: "scouts",
    name: "Batedores",
    power: 4,
    baseCost: 44,
    unlockResearch: 2,
  },
  {
    id: "machinery",
    name: "Maquinaria",
    power: 10,
    baseCost: 100,
    unlockResearch: 3,
  },
];
export const HERO_ROLES: {
  id: CozyHeroRole;
  name: string;
  description: string;
}[] = [
  {
    id: "general",
    name: "General",
    description:
      "Designado a uma cidade: +8% ao poder do exército (máximo +40%).",
  },
  {
    id: "engineer",
    name: "Engenheiro",
    description: "Designado a uma cidade: obras dessa cidade 25% mais rápidas.",
  },
  {
    id: "administrator",
    name: "Administrador",
    description:
      "Designado a uma cidade: +15% à sua produção de materiais e alimento.",
  },
  {
    id: "explorer",
    name: "Explorador",
    description:
      "Designado a uma cidade: viagens do reino 10% mais rápidas (máximo 40%).",
  },
  {
    id: "sage",
    name: "Sábio",
    description:
      "Designado a uma cidade: pesquisas 15% mais rápidas (máximo 60%).",
  },
];
export const HERO_CITY_SPECIALTIES: Record<CozyHeroRole, string> = {
  general: "Quartel · +20% à defesa do Quartel. Traz decisões sobre a guarda.",
  engineer: "Palácio · +20% ao bônus do Palácio para obras. Traz decisões sobre a construção.",
  administrator: "Fábrica · +20% aos materiais gerados pelos níveis da Fábrica. Traz decisões sobre comércio.",
  explorer: "Praça · +50% à proteção da Praça contra perdas de satisfação. Traz decisões sobre rotas.",
  sage: "Templo · +50% à proteção do Templo contra perdas de lealdade. Traz decisões sobre a comunidade.",
};
export const RESEARCHES: {
  id: CozyResearch;
  name: string;
  description: string;
  maxLevel: number;
}[] = [
  {
    id: "economy",
    name: "Cultivo e ofícios",
    description: "+8% de materiais e alimento por nível.",
    maxLevel: 5,
  },
  {
    id: "military",
    name: "Doutrina militar",
    description:
      "+20% de poder por nível. Atiradores no 1, Batedores no 2, Maquinaria no 3.",
    maxLevel: 5,
  },
  {
    id: "exploration",
    name: "Cartografia",
    description: "Reduz tempo e alimento das explorações em 8% por nível.",
    maxLevel: 5,
  },
  {
    id: "fortification",
    name: "Muralhas do reino",
    description: "+15% ao poder das muralhas por nível.",
    maxLevel: 5,
  },
];
export const RESEARCH_GRID = ["military","economy","exploration"] as const;

export function researchLevelLimit(world:CozyWorld,research:CozyResearch) {
  return world.cityBuildings ? (research==="fortification"?0:3) : 5;
}

export function requiredBarracks(world:CozyWorld,research:CozyResearch,level:number) {
  return world.cityBuildings&&research==="military"&&level>1?level:0;
}

export function researchRequirement(state:CozyState,world:CozyWorld,research:CozyResearch,level:number) {
  const barracks=requiredBarracks(world,research,level);
  return barracks>0&&!state.cities.some(city=>city.sectors.recruitment>=barracks)
    ? `Tenha um Quartel nível ${barracks} em uma cidade.` : null;
}
export const COUNSELORS = [
  {
    id: "helena",
    name: "Helena",
    moral: "Diplomática",
    seat: "political" as const,
    description: "Procura acordos e valoriza a confiança do povo.",
  },
  {
    id: "tomas",
    name: "Tomás",
    moral: "Pragmático",
    seat: "political" as const,
    description: "Prefere resultados econômicos e reservas para o futuro.",
  },
  {
    id: "ines",
    name: "Inês",
    moral: "Solidária",
    seat: "internal" as const,
    description: "Defende acolhimento, trabalho e bem-estar.",
  },
  {
    id: "bento",
    name: "Bento",
    moral: "Severo",
    seat: "internal" as const,
    description: "Valoriza disciplina e obras de proteção.",
  },
];
export const QUESTS = [
  {
    id: "city",
    name: "Uma cidade para chamar de lar",
    description: "Alcance desenvolvimento 40 em uma cidade.",
    target: 40,
    points: 50,
  },
  {
    id: "expansion",
    name: "Três cidades, um reino",
    description: "Governe três cidades.",
    target: 3,
    points: 50,
  },
  {
    id: "exploration",
    name: "Além da neblina",
    description: "Revele dez pontos do mapa.",
    target: 10,
    points: 50,
  },
  {
    id: "research",
    name: "Conhecimento compartilhado",
    description: "Conclua cinco níveis de pesquisa.",
    target: 5,
    points: 50,
  },
  {
    id: "defense",
    name: "O reino permanece",
    description: "Vença duas hordas.",
    target: 2,
    points: 50,
  },
  {
    id: "council",
    name: "A voz da Coroa",
    description: "Assine cinco decretos.",
    target: 5,
    points: 50,
  },
];

// The slot ID remains stable for players who already collected the old preview milestone.
export function questsForRealm(state: CozyState) {
  if (!state.progression?.feats.frontier) return QUESTS;
  return QUESTS.map(quest=>quest.id==="defense" ? {
    ...quest,name:"Uma reserva do reino",description:"Anexe uma área de ouro ou materiais.",target:1,
  } : quest);
}
export const COZY_LIMITS = {
  cities: 10,
  heroes: 10,
  sectorLevel: 10,
  influenceArea: 500,
  influenceTotal: 2500,
  portalCut: 1500,
  durationDays: 120,
  exodusDay: 91,
  wonderCost: 8000,
} as const;
/** Infrastructure points require all five sectors; development remains a separate 0–100 scale. */
export function getCityInfrastructure(city: CozyCity): number {
  return SECTORS.every((sector) => city.sectors[sector.id] > 0)
    ? SECTORS.reduce((sum, sector) => sum + city.sectors[sector.id], 0)
    : 0;
}
export function getCityDevelopment(city: CozyCity): number {
  return cityBuiltLevels(city) * 100 / (cityStructureLimit(city) * SECTORS.length);
}
/** Presentation only: completed sector levels drive the same city art on every screen. */
export function getCityAppearance(city: CozyCity) {
  const development = getCityDevelopment(city);
  if (development < 34) return { art: "settlementSmall" as const, stage: 1, label: "Cidade pequena", development };
  if (development < 68) return { art: "settlementMedium" as const, stage: 2, label: "Cidade média", development };
  return { art: "settlementLarge" as const, stage: 3, label: "Cidade grande", development };

}
export function canRecruitTroop(state: CozyState, troop: CozyTroop): boolean {
  const definition = TROOPS.find((item) => item.id === troop);
  return Boolean(
    definition && state.research.military >= definition.unlockResearch,
  );
}

export const recruitmentGroupSize = (world:CozyWorld) => world.cityBuildings ? 5 : 1;

export function fullRecruitmentGroups(world:CozyWorld, units:number) {
  const size=recruitmentGroupSize(world);
  return Math.max(0,Math.floor(units/size)*size);
}

export const CITY_TYPES = {neutral:"Neutra",metropole:"Metrópole",posto_avancado:"Posto avançado",bastiao:"Bastião",celeiro:"Celeiro"} satisfies Record<import("../cities").CityClass,string>;
