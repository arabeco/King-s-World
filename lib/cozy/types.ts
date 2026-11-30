import type {CityDecision,CityLifeView} from "./city-life";
import type {CozyRoyalOrder} from "./royal-orders";
import type {KingdomBookState,kingdomBookProgress} from "./kingdom-book";
import type {PortalRiteChoice,PortalRitePath,PortalRiteState} from "./portal-rites";
import type {progressionBreakdown} from './progression';
import type {CozyAscensionConfirmation} from "./ascension-preview";
import type {AscensionProof} from "./ascension-rite";
/** Version two is a separate, server-owned season. Legacy saves remain untouched. */
export type CozyWorld = {
  id: string;
  name: string;
  mode: "classic" | "express";
  speedMultiplier?: 1 | 2 | 4;
  economyVersion?:2|3;
  status: "open" | "running" | "finalized";
  startsAt: number | null;
  influenceVersion?: 1 | 2;
  combatMode?:"cozy"|"competitive";
  foundingOnboarding?: true;
  persistent?: true;
  cityBuildings?: true;
};
export type CozyCoord = { q: number; r: number };
export type CozySector =
  | "administration"
  | "economy"
  | "society"
  | "recruitment"
  | "defense";
export type CozyBuildingDamage={sector:CozySector;from:number;to:number};
export type CozyTroop = "militia" | "shooters" | "scouts" | "machinery";
export type CozyHeroRole =
  | "general"
  | "engineer"
  | "administrator"
  | "explorer"
  | "sage";
export type CozyResearch =
  | "economy"
  | "military"
  | "exploration"
  | "fortification";
export type CozyResources = {
  gold: number;
  materials: number;
  supplies: number;
};
export type CozyGiftResource = "materials" | "supplies";
export type CozyAllianceTrade = {
  id: string;
  allianceId: string;
  senderId: string;
  recipientId: string;
  offer: CozyGiftResource;
  offerAmount: number;
  requestAmount: number;
  expiresAt: number;
};
export type CozyAllianceGift = {
  direction: "sent" | "received";
  resource: CozyGiftResource;
  amount: number;
  otherPlayerName: string;
};
export type CozyAllianceGiftAvailability = {
  allianceId: string;
  day: number;
  resetsAt: number;
  sentTo: string[];
  received: number;
  recipients: {playerId:string; receivedLimitReached:boolean}[];
};
export type CozyCity = CozyCoord & {
  renamedBy?:string[];
  cityClass?: import("../cities").CityClass;
  id: string;
  name: string;
  capital: boolean;
  cityBuildings?: true;
  sectors: Record<CozySector, number>;
  heroId: string | null;
  wonder: boolean;
  integrity?:number;
  pvpTruceUntil?:number;
  life?: {contentment:number;loyalty?:number;lastDecisionDay:number|null;lastSocialDay?:number;unrestDays?:number;hordeDamage?:number;productionEffect?:{bonus:number;endsAt:number};royalOrders?:Partial<Record<CozyRoyalOrder,number>>};
};
export type CozyHero = {
  id: string;
  name: string;
  role: CozyHeroRole;
  cityId: string | null;
};
export type CozyOrder = {
  id: string;
  kind: "explore" | "attack" | "collect" | "portal" | "upgrade" | "research";
  createdAt: number;
  arrivesAt: number;
  q?: number;
  r?: number;
  cityId?: string;
  sector?: CozySector;
  research?: CozyResearch;
  heroId?: string;
  sanctuaryId?: string;
  sanctuaryPactId?: string;
  targetPlayerId?:string;
  targetCityId?:string;
  expeditionArmy?:Record<CozyTroop,number>;
  abstractAttack?:boolean;
  foundation?:true;
  foundationMaterials?:number;
  occupationOnly?:boolean;
  returning?:boolean;
  returnTravelMs?:number;
  cargo?:Partial<CozyResources>;
  expeditionOrigin?:CozyCoord;
  explorationPath?:CozyCoord[];
  planned?: {startsAt:number; expectedLevel?:number; cost:Partial<CozyResources>; started:boolean};
  conquest?: boolean;
  areaRules?: boolean;
  collectResource?: "gold" | "materials";
  tradeRoute?: true;
  riteExpedition?: true;
  miniMission?: {title:string;enemy:string;enemyPower:number;reward:CozyResources;successPercent?:number;counselorId?:string;cityId?:string};
  collectAmount?: number;
};
export type CozyReport = {
  portalRite?: {path:PortalRitePath;attempt:number};
  id: string;
  miniMission?: {title:string;won:boolean};
  cityDecision?: {id:string;optionId:string;succeeded:boolean};
  at: number;
  kind:
    | "welcome"
    | "exploration"
    | "combat"
    | "horde"
    | "economy"
    | "council"
    | "progress"
    | "alliance"
    | "portal"
    | "season";
  title: string;
  body: string;
  positive: boolean;
  allianceGift?: CozyAllianceGift;
  completedWork?: {cityId:string;cityName:string};
  decisionAuthor?: { kind: "counselor"; id: string } | { kind: "hero"; name: string; role: CozyHeroRole } | { kind: "ruler"; name: string };
  location?: CozyCoord;
  battle?: {
    city: CozyCoord & {name:string};
    perspective: 'attacker'|'defender';
    attackPower:number;
    defensePower:number;
    troopsLost:number;
    integrityBefore:number;
    integrityAfter:number;
    infrastructureBefore:number;
    infrastructureAfter:number;
    buildings:CozyBuildingDamage[];
    resourceDelta:Partial<CozyResources>;
    delivery:'return'|'credited'|'lost';
    returnsAt?:number;
    conquered:boolean;
  };
};
export type CozyDecreeEffects = {materials:number; satisfaction:number;gold?:number;supplies?:number;integrityRestore?:number;productionBonus?:number; localSatisfaction?:Record<string,number>};
export type CozyDecree = {
  id: string;
  day: number;
  counselorId: string;
  suggestedOptionId?: string;
  title: string;
  body: string;
  options: ({id:string; label:string; description:string; cost?:Partial<CozyResources>; effects:CozyDecreeEffects} &
    ({resolution:"certain"} | {resolution:"chance"; successPercent:number; failure:CozyDecreeEffects}))[];
};
export type CozyProgression = {
  version: 2;
  mobileReviewRules?: true;
  fullAreaScoring?: true;
  balance?: {unifiedRules?:true;militaryDivisor:number; militaryVictoryMax?:number; councilExpansionDamping:boolean; expressEconomy?:boolean;materialsProductionMultiplier?:number;suppliesProductionMultiplier?:number;plannedCapacity?:number;infrastructureRanked?:boolean;infrastructureWeights?:number[];constructionGrowth?:number;councilMeaningfulDecrees?:boolean;councilContinuity?:boolean;councilMerit?:{decree:number;local:number;stable:number};councilSourceCaps?:{decree:number;local:number;stable:number}};
  capitalId: string;
  capitalLevels: Record<CozySector,number>;
  militaryBaseline: number;
  council: {sources?:{decree:number;local:number;stable:number};merit:number;episodes:string[];careSince:Record<string,number>;selfHarm:Record<string,number>};
  feats: {wonders:string[];surveys:string[];collected:Record<string,number>;supports:string[];projects?:string[];
    frontier?: {victories:string[];resourceAreaClaimed:boolean}};
};
export type CozyState = {
  founding?: { origin: CozyCoord };
  firstAudience?: CozyDecree;
  decisionInbox?: {
    council?: CozyDecree;
    councilResolvedCycle?: number;
    cities: Record<string, CityDecision>;
    affinity: Record<string, boolean[]>;
  };
  seenNotices?: string[];
  allianceGiftDay?: {day:number; sentTo:string[]; received:number};
  peakInfluence?: number;
  pendingDefenseDay?: number;
  lastMiniMissionCycle?: number;
  missionWins?: number;
  cityCelebrations?: { festivalDay?: number; fairDay?: number; sameDay?: true };
  kingdomBook?: KingdomBookState;
  nextTradeAt?: number;
  knownTerritories?:string[];
  scoutedCells?:string[];
  defeat?:{at:number;byPlayerId:string;lastCityId:string};
  capitalSelectionPending?:boolean;
  crestId?:string;
  crestFinish?:'plain'|'imperial';
  version: 2;
  playerId: string;
  playerName: string;
  createdAt: number;
  settledAt: number;
  citySystemsAt?:number;
  progression?:CozyProgression;
  king?: {sovereignId?:string;equipment?:string[];attributes?:{administration:number;command:number;exploration:number};profileId:string|null;nickname:string;alive:boolean;generation:number;history:{nickname:string;profileId:string|null;generation:number;diedAt:number;defense:number;enemyPower:number}[]};
  resources: CozyResources;
  cities: CozyCity[];
  army: Record<CozyTroop, number>;
  heroes: CozyHero[];
  research: Record<CozyResearch, number>;
  counselors: [string, string];
  satisfaction: number;
  explored: string[];
  sanctuaryVisits?: Record<string, number>;
  sanctuaryPactReceipts?: Record<string,"completed"|"refunded">;
  sanctuaryRaidReceipts?:string[];
  sanctuaryBenefits?: {supportRules?:2;pactId:string;allianceId:string|null;ownerPlayerId:string;kind:CozyAllianceProjectKind;from:number;until:number}[];
  raided: Record<string, number>;
  orders: CozyOrder[];
  reports: CozyReport[];
  councilRescues?: {id:string;title:string;location:CozyCoord;gold:number;
    reaction?: {cityName:string;availableAt:number}}[];
  readAt: number;
  quests: string[];
  decreesSigned: number[];
  hordesResolved: number[];
  hordesWon: number;
  supportSentAt: number | null;
  allianceId: string | null;
  allianceProjectReceipts?: Record<string,"completed"|"refunded">;
  allianceBenefits?: {projectId:string;allianceId:string;kind:CozyAllianceProjectKind;from:number;until:number}[];
  cooperation: number;
  portalCrossedAt: number | null;
  portalRite?: PortalRiteState;
  portalPath?: PortalRitePath;
  finalizedAt: number | null;
  ascension?: CozyAscensionConfirmation;
  ascensionProofs?: Partial<Record<AscensionProof,number>>;
  finalScore: number | null;
  seasonXp: number;
  sequence: number;
};
export type CozyDeposit = {
  id: string;
  resource: "gold" | "materials";
  capacity: number;
  remaining: number;
  surveys: number;
  contributors: string[];
};
export type CozyResourceArea = {
  exclusive?:true;
  id: string;
  resource: "gold" | "materials";
  cells: string[];
  reserve: CozyDeposit;
  owners: string[];
  ownerCities?:Record<string,string>;
  annexedAt: number | null;
};
export type CozyAllianceProjectKind = "defense" | "provisions";
export type CozyAllianceProject = {
 id:string;allianceId:string;kind:CozyAllianceProjectKind;createdAt:number;
 contributions:Record<string,Partial<CozyResources>>;completedAt:number|null;until:number|null;canceledAt?:number;
};
export type CozySanctuaryThreat={pactId:string;day:number;arrivesAt:number;power:number;defense:number;pledgedPower:number;offer:number;availableAt:number;canDefend:boolean;reason:string};
export type CozySanctuaryPact = {
  id:string;supportRules?:2;sanctuaryId:string;ownerPlayerId:string;allianceId:string|null;kind:CozyAllianceProjectKind;createdAt:number;
  contributions:Record<string,Partial<CozyResources>>;completedAt:number|null;until:number|null;canceledAt?:number;
  endedAt?:number;
  raids?:{version:1;waves:{day:number;arrivesAt:number;power:number;defenders:{playerId:string;at:number;power:number}[];outcome?:"won"|"lost"|"canceled";resolvedAt?:number;defense?:number;recipients?:string[]}[]};
  guardian?:{power:number;attempts:{orderId:string;playerId:string;arrivesAt:number;at?:number;outcome?:"won"|"lost"|"canceled";attackPower?:number;losses?:number}[]};
};
export type CozyAlliance = {
  id: string;
  name: string;
  founderId: string;
  admission?: "open"|"approval";
  invitations?: string[];
  requests?: string[];
  invitationEvents?: Record<string, string>;
  requestEvents?: Record<string, string>;
  members: string[];
  createdAt: number;
};
export type CozySupport = {
  id: string;
  allianceId: string;
  requesterId: string;
  waveDay: number;
  missionId?: string;
  arrivesAt: number;
  requestedAt: number;
  supporterId: string | null;
  power: number;
  acceptedAt: number | null;
  resolvedAt?:number;
};
export type CozyShared = {
  allianceTrades?: CozyAllianceTrade[];
  depletedAreas?: Record<string, number>;
  npcResistance?:Record<string,{initial:number;remaining:number;at:number}>;
  realmCrests?:Record<string,{id:string;finish:'plain'|'imperial'}>;
  version: 2;
  progressionBalance?: CozyProgression['balance'] | null;
  claims: Record<string, { playerId: string; cityId: string; name: string; reservedSlot?: boolean }>;
  deposits: Record<string, CozyDeposit>;
  areas?: Record<string, CozyResourceArea>;
  territories?: Record<string, string>;
  territoryCities?:Record<string,{playerId:string;cityId:string}>;
  independentCities?:Record<string,{city:CozyCity;formerOwnerId:string;at:number;reason:"separation"|"horde";territory?:string[];resourceAreas?:string[]}>;
  allianceBattles?: {id:string;allianceId:string;playerId:string;waveDay:number;at:number;won:boolean;defense:number;enemyPower:number;troopsLost:number;supportPower:number;damage?:{city:string;integrityLost:number;lost:boolean;buildings?:CozyBuildingDamage[];infrastructureLost?:number}}[];
  allianceProjects?: CozyAllianceProject[];
  sanctuaryPacts?: CozySanctuaryPact[];
  alliances: CozyAlliance[];
  support: CozySupport[];
};
export type CozyTileKind =
  | "unknown"
  | "plain"
  | "ruin"
  | "npc"
  | "abandoned"
  | "gold"
  | "materials"
  | "portal"
  | "city";
export type CozyTile = CozyCoord & {
  foundingSector?: import("./founding-sectors").FoundingSector;
  foundingSuggested?: boolean;
  reservedSlot?: boolean;
  id: string;
  kind: CozyTileKind;
  clue: string;
  name: string;
  revealed: boolean;
  terrainVisible?: boolean;
  foundation?:{canFound:boolean;reason:string|null;durationMs:number;supplies:number;materials:number};
  occupation?:{control:number;threshold:number;canAnnex:boolean;remaining:number;initial:number};
  attackable: boolean;
  ownerId: string | null;
  cityId: string | null;
  color: "fog" | "neutral" | "yellow" | "green" | "ally";
  power: number | null;
  deposit: CozyDeposit | null;
  replenishesAt?: number;
  campRecoveryAt?: number;
  territoryOwnerId?: string | null;
  landmarkId?: string | null;
  combat?: {attackRequired:number;occupationRequired:number;attackWins:boolean;occupationMargin:boolean} | null;
  area?: { blockedReason?:string|null; exclusive?:true; id: string; cells: string[]; owners: string[]; canAnnex: boolean; canCollect: boolean } | null;
  distance: number;
  exploreCost: number;
  travelMs: number;
};
export type CozyInfluence = {
  infrastructure: number;
  government: number;
  military: number;
  society: number;
  legacy: number;
  total: number;
};
export type CozyComputed = {
  influenceDetails: ReturnType<typeof progressionBreakdown>;
  day: number;
  durationDays: number;
  realDurationDays: number;
  dayMs: number;
  endsAt: number | null;
  phase: string;
  started: boolean;
  readOnly: boolean;
  influence: CozyInfluence;
  worldDiagonalLimit?: number;
  playerThreats?:{orderId:string;attackerId:string;attackerName:string;cityId:string;cityName:string;arrivesAt:number;conquest:boolean}[];
  armyPower: number;
  playerAttackPower:number;
  defensePower: number;
  supportOffer: number;
  allianceDefenseBonus:number;
  allianceSupplyBonus:number;
  fortificationPower:number;
  royalDefenseBonus:number;
  towerDefenseBonus?:number;
  equipmentDefenseBonus?:number;
  recruitmentDiscount: number;
  armyCapacity: number;
  productionPerDay: CozyResources;
  cityLife: Record<string,CityLifeView>;
  kingdomBook?: ReturnType<typeof kingdomBookProgress>;
  nextHorde: {
    day: number;
    arrivesAt: number;
    power: number;
    supportPower: number;
  } | null;
  decree: CozyDecree | null;
  portalOpen: boolean;
  canEnterPortal: boolean;
  unreadReports: number;
  heroCost: number;
  tradeRoute?: { gold: number; supplies: number; durationMs: number; intervalMs:number; nextAt: number; arrivesAt: number | null };
  troopCosts: Record<CozyTroop, number>;
  researchCosts: Record<CozyResearch, number>;
  upgradeCosts: Record<string, Record<CozySector, number>>;
  wonderCost: number;
  sanctuaries: {id:string;name:string;q:number;r:number;visitedAt:number|null;supplyCost:number;travelMs:number;arrivesAt:number|null;guardianPower:number}[];
  sanctuaryBonuses:{defense:number;provisions:number};
  sanctuaryThreats?:CozySanctuaryThreat[];
  questProgress: {
    id: string;
    current: number;
    target: number;
    complete: boolean;
    claimed: boolean;
  }[];
};
export type CozyAction =
  | {type:"counselor_reconcile";counselorId:string}
  | {type:"portal_rite_start";path:PortalRitePath}
  | {type:"portal_rite_choose";attempt:number;step:number;choice:PortalRiteChoice}
  | {type:'mini_mission'; id:string; accept:boolean}
  | {type:"rite_provisions"}
  | {type:"rite_expedition"}
  | {type:"rite_council";choice:"welcome"|"repair"}
  | {type:"ascend";confirmation:CozyAscensionConfirmation}
  | { type: "trade_route"; trips?:1|2|3 }
  | { type: "found_capital"; q: number; r: number; name: string; heroId?: string }
  | {type:"attack_player";q:number;r:number;conquest?:boolean;heroId?:string}
  | {type:"capital_choose";cityId:string}
  | {type:'plan_upgrade';cityId:string;sector:CozySector;steps?:1|2|3|4;expectedLevel?:number}
  | {type:'plan_city_works';cityId:string;works:{sector:CozySector;level:number}[]}
  | {type:'plan_research';research:CozyResearch;steps?:1|2|3|4;expectedLevel?:number}
  | {type:'cancel_plan';orderId:string}
  | {type:"king_choose";profileId:string;nickname:string;equipment?:string[];kingId?:string;statRevision?:number;crestId?:string;crestFinish?:'plain'|'imperial'}
  | {type:"city_decision";cityId:string;decisionId:string;optionId:string}
  | {type:"city_royal_order";cityId:string;order:CozyRoyalOrder}
  | {type:"book_founder_reward";role:CozyHeroRole}
  | {type:"book_goal_reward";goalId:string}
  | {type:"book_chapter_reward";chapter:"growth"|"glory"}
  | { type: "upgrade"; cityId: string; sector: CozySector; expectedLevel?: number }
  | { type: "recruit"; troop: CozyTroop; amount: number | "max" }
  | { type: "hire"; role: CozyHeroRole }
  | { type: "assign"; heroId: string; cityId: string | null }
  | { type: "research"; research: CozyResearch; expectedLevel?:number }
  | { type: "counselor"; slot: 0 | 1; counselorId: string }
  | { type: "decree"; decreeId: string; optionId: string }
  | { type: "explore"; q: number; r: number; queue?:true }
  | {
      type: "attack";
      q: number;
      r: number;
      conquest?: boolean;
  areaRules?: boolean;
      heroId?: string;
    }
  | { type: "found_city"; q:number; r:number; heroId:string }
  | { type: "annex"; q: number; r: number; heroId: string }
  | { type: "collect"; q: number; r: number }
  | { type: "wonder"; cityId: string }
  | { type: "sanctuary_explore"; sanctuaryId: string }
  | {type:"sanctuary_pact_start";sanctuaryId:string;kind:CozyAllianceProjectKind;scope:"solo"|"alliance"}
  | {type:"sanctuary_pact_contribute";pactId:string;resource:keyof CozyResources;amount:50|100|"max"}
  | {type:"sanctuary_pact_cancel";pactId:string}
  | {type:"sanctuary_pact_challenge";pactId:string}
  | {type:"sanctuary_pact_defend";pactId:string;waveDay:number}
  | { type: "quest"; questId: string }
  | { type: "area_annex"; q: number; r: number }
  | { type: "portal"; rite?: true }
  | { type: "alliance_create"; name: string }
  | { type: "alliance_join"; allianceId: string }
  | { type: "alliance_leave" }
  | {type:"alliance_invite";playerId:string}
  | {type:"alliance_request";allianceId:string}
  | {type:"alliance_respond";playerId:string;accept:boolean}
  | {type:"alliance_decline";allianceId:string}
  | {type:"alliance_settings";admission:"open"|"approval"}
  | {type:"alliance_project_start";kind:CozyAllianceProjectKind}
  | {type:"alliance_project_contribute";projectId:string;resource:keyof CozyResources;amount:50|100|"max"}
  | {type:"alliance_gift";allianceId:string;recipientId:string;day:number;resource:CozyGiftResource;amount:number}
  | {type:"alliance_trade_offer";allianceId:string;recipientId:string;offer:CozyGiftResource;offerAmount:number;requestAmount:number}
  | {type:"alliance_trade_respond";tradeId:string;accept:boolean}
  | { type: "support_request" }
  | { type: "support_send"; requestId: string }
  | { type: "read_reports" }
  | { type: "council_claim_rescue"; id: string }
  | { type: "notice_seen"; id: string }
  | { type: "city_class"; cityId:string; cityClass:import("../cities").CityClass }
  | { type: "rename_city"; cityId: string; name: string };
export type CozyPlayerSummary = {
  playerId: string;
  playerName: string;
  influence: number;
  cities: number;
  portalCrossedAt: number | null;
  allianceId: string | null;
  finalized: boolean;
};
export type CozyAccount = {
  xp: number;
  level: number;
  seals: number;
  trophies: number;
  seasons: number;
};
export type CozyPayload = {
  world: CozyWorld;
  state: CozyState;
  shared: CozyShared;
  computed: CozyComputed;
  tiles: CozyTile[];
  players: CozyPlayerSummary[];
  account: CozyAccount;
  allianceGifts?: CozyAllianceGiftAvailability;
  allianceTrades?: CozyAllianceTrade[];
  revision: number;
  serverNow: number;
};
