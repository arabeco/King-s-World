import {ExpansionPanel} from "./ExpansionPanel";
import {orderArmy} from "./army";
import {useNativeBack} from "./nativeBack";
import {applyResidentOrder,type ResidentOrder} from "./residentLife";
import {decideRiver,type RiverChoice} from "./riverStory";
import { Profiler, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { createRoot } from "react-dom/client";
import { Castle, Check, ChevronLeft, Eye, EyeOff, Flag, Grid2X2, Hammer, Maximize2, Minimize2, Minus, MousePointer2, Plus, Route, RotateCw, Scan, Sun, Landmark, Sprout, Undo2, X, Crown, Sparkles, ScrollText } from "lucide-react";
import {
  HALF_HEIGHT, HALF_WIDTH, SIZE, canPlaceFreely, canTurn, cellsOf, centerCamera, corridorScenery, expandLegacyPoint, extendedApproaches, focus, footprint, forestEdges, isBridgeKind, isRoad, isSurface, withValleyGeography, key, mapPoint, luxuryLevels, name, ornaments, placementError, project, riverBank, stages, startingPieces, tileAt, valleySize,
  type Camera, type Cell, type Kind, type Luxury, type Piece, type QuarterTurn, type Stage,
} from "./valley";
import { readValleySeed, type ValleySeed } from "./valleyGeography";
import { auditAmbient, diagnosticMode, renderAudit, type RenderSample } from "./renderAudit";
import { spriteBoundsByUrl, ambientScenery, drawValley, loadArt, pieceAt, pieceThumbnail, rendererStats, spriteObscures, viewArt, windmillRotors, withTurningMills, type Art } from "./landscape";
import { valleyAmbient } from "./ambient";
import { boundaryOpacity } from "./perimeter";
import { boundaryPoints, cities, cityAt, clearNaturalGrowth, contains, expandedCorridor, fitSavedCorner, foundingSiteError, fullCityRadius, isCapitalCastleSite, minimumCorridor, reservationGap, settlementRadius, territoryArea, territoryError, type City, type Foundation, type WallCircle } from "./cities";
import { buildingFunction, cityReport, defaultPolicy, governorAvailable, governors, governorsFor, readCouncil, updatePolicy, type Council, type Governor, type Policy } from "./governance";
import { buildingFamilies, buildingRule } from "./buildingCatalog";
import { distanceTo, expandLegacyRoads, gridRoadVisible, nearestRoadPoint, readRoads, resolveRoadPoints, roadAnchors, roadError, roadMaterials, samePoint, sampleRoad,
  type RoadMaterial, type RoadPoint, type TerritoryRoad } from "./territorialRoads";
import { applyCityArchitecture, refinishBuilding, readArchitecture, readPieceLuxury, type Architecture } from "./architecture";
import { capitalLuxury, showcaseArchitecture, showcaseChapters, showcaseLayout, territoryStudyLayout } from "./showcase";
import { isEnvironmentProof, isFinishProof, isGameplay, isLandscapeProof, isLaboratory, isLiveShowcase, isTerritoryStudy, isUrbanProof, previewSeed, showcaseMode, territoryStudy, territoryStudies, shiftCityPoint } from "./territoryStudy";
import { doorHeightMeters,lotMeters } from "./assetScale";
import { ArchitecturePanel } from "./ArchitecturePanel";
import { approveMandate, ascensionQuote, buildingCosts, buildingUnlocked, canPay, celebrateAscension, cityStatus, costLabel, dedicateLegacy, decisionTitle, foundationCostFor, foundationQuote, foundationResidents, luxuryCost, luxuryOrder, mandateProspect, pavementCost, roadUnlock,
  cityNetwork, developmentAdvice, formatProduction, housingCapacity, mandateProposals, newCampaign, readCampaign, realmEconomy, settleCampaign, simulateVisit, spend, takeCouncilOffer, workCost,
  resources, realmInfluence, buildingInfluence, influenceChange, startingResidents, type Campaign, type Realm, type Resource, type Stock } from "./campaign";
import { campaignOpening, campaignPlaces, foundationCityLimit, planFoundation, planGateRoute, upgradeFoundations } from "./foundation";
import { planUrbanEdit, urbanCells, urbanMaterials, urbanUnlock, urbanUnlocked, type UrbanMaterial, type UrbanMode, type UrbanOperation } from "./urbanEditor";
import { curveLots, joinUrbanStroke, readUrbanStrokes, reconcileUrbanStrokes, urbanStroke, type UrbanStroke } from "./urbanCurves";
import { playtestOpening, type Playtest } from "./playtest";
import { ResourceMark, RealmStockContext, ResourceCost } from "./ResourceMark";
import { BuildingBenefits } from "./BuildingBenefits";
import { CampaignPanel, type CouncilTab } from "./CampaignPanel";
import { AscensionScreen } from "./AscensionScreen";
import { CrestMark, defaultIdentity, IdentityPanel, MobileReignDock, readIdentity, ReignDock, ReignHeader, type RealmIdentity, type ReignSection } from "./ReignHud";
import { CityPanel } from "./CityPanel";
import { CityDirectory, type DirectoryFocus } from "./CityDirectory";
import { cityBuildingError, districtFor, districtLimit, districtUsage, townType, townTypes, specialize, localPrice, getsDiscount, materialDiscount, type Specialty } from "./cityType";
import { SpecialtyButton } from "./TownSpecialty";
import { CrownShortcuts, ReignHome, type ReignHomePage, type ReignInterface } from "./ReignHome";
import { CityChronicle, CourtPanel } from "./CourtPanel";
import { ExpeditionsPanel, ReignBook } from "./AdventurePanel";
import { chooseInField, discoveries, exhibitDiscovery, garrisons, journeyIds, journeys, journeyUnlocked, launchJourney, recruitCrew, type Journey } from "./expeditions";
import { shareRealm, type OpenVisit } from "./realmVisit";
import { DiplomacyPanel } from "./DiplomacyPanel";
import { reignStamp, useReignCloud } from "./valeCloud";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { link, memberKey, readCloud, readSave, usePersonalSync } from "./personalSave";
import { useValeCooperation } from "./valeCooperation";
import type { EconomyIntent } from "./valeEconomy";
import { bookEntries, chronicleFact, inviteHero, readHistory, registerAppointment, registerCity, registerWork, reignTitles } from "./reignHistory";
import { Capacitor } from "@capacitor/core";
import { ReignSound, reignTouch, type ReignCue } from "./reignFeel";
import "./imperio.css";
import "./reign-palette.css";
import "./reign-halls.css";
import "./reign-finish.css";
import "./reign-composition.css";
import "./reign-chambers.css";
import "./valley-landscape-proof.css";
import "./reign-approved.css";
import "./reign-experience.css";
import "./reign-rooms-art.css";
import "./reign-refinement.css";
import "./reign-guide.css";
import { RealmTabs } from "./RealmTabs";
import { RealmCatalog } from "./RealmCatalog";
import { BuildingDetails } from "./BuildingDetails";
import "./realm-interiors.css";
import "./realm-influence.css";
import "./realm-overview.css";
import "./realm-areas.css";
import "./city-directory.css";
import "./reinado-ux.css";
import { councilSeats,replyToCouncil,crownMail,isCityRequest } from "./councilDesk";
import { proposalStatus,type CouncilReply } from "./campaign";
import "./inputViewport";
import { BuildingPanel } from "./BuildingPanel";
import { ConstructionChoice } from "./ConstructionChoice";
import { canBuildQuickly, findQuickConstruction } from "./quickConstruction";
import { createSharedScene, sharedNeighborhood, sharedOverview, sharedViewRegions } from "./sharedReignScene";
import { insideSharedValley, sharedCity, SHARED_CITY_RADIUS } from "./sharedValleyGeography";
import type { SharedReign } from "./useSharedReign";
import { SharedDiplomacy } from "./SharedDiplomacy";
import { projectCampaign3D } from "./campaign3D";
import { largoCenter, largoOpening } from "./largoDoVale";
import { campaignSpriteSet, campaignSpriteTurn, campaignSpriteView, hasFourViews, paintedCampaign, paintedPiece } from "./campaignPainted";
import { canonicalPlacement, isPlacementCoordinate, recenterFootprint } from "./placementGeometry";
import { loadPalette, paint as paintArtisan, regionalPalette, selectSprite, spriteCacheStats, streetOutline } from "../comparacao-vila/pintura";
import { completeUrbanInvestment, quoteUrbanInvestment, type UrbanInvestment } from "./urbanInvestment";

const SHOWCASE_MODE = showcaseMode;
const MAXIMUM_CAPITAL = !isGameplay && (isTerritoryStudy || SHOWCASE_MODE === "capital-maxima");
const SHOWCASE = !isGameplay && (MAXIMUM_CAPITAL || SHOWCASE_MODE === "esplendor" || SHOWCASE_MODE === "capital");
const campaign3D = import.meta.env.DEV && location.pathname.endsWith("/campanha-3d.html");
declare const __KW_WEB_25D_CANDIDATE__:boolean;
const compiled25D=typeof __KW_WEB_25D_CANDIDATE__!=="undefined"&&__KW_WEB_25D_CANDIDATE__;
const campaignQuery=new URLSearchParams(location.search);
const privateCrown=location.pathname.endsWith("/vale-piloto.html")&&campaignQuery.get("interface")!=="anterior";
const campaign25D = (import.meta.env.DEV||compiled25D) && (privateCrown||location.pathname.endsWith("/campanha-25d.html"));
const requestedInterface=privateCrown?"coroa":campaignQuery.get("interface");
const reignInterface:ReignInterface|undefined=campaign25D&&
  (requestedInterface==="sala"||requestedInterface==="agenda"||requestedInterface==="coroa"||requestedInterface==="galeria")?requestedInterface:undefined;
const crownArt=reignInterface==="coroa"&&campaignQuery.get("arte")!=="anterior";
const crownEdition=crownArt&&campaignQuery.get("arte")!=="previa";
const crownRefinement=crownEdition&&campaignQuery.get("arte")!=="edicao";
const crownContinuity=crownRefinement&&campaignQuery.get("arte")!=="lapidacao";
const crownManualReturn=crownContinuity&&campaignQuery.get("arte")!=="continuidade";
const auditEagerSpriteMasks=Boolean(renderAudit&&campaignQuery.get("mascaras")==="antecipadas");
const auditEagerCourts=diagnosticMode&&campaignQuery.get("patios")==="antecipados";
const auditCacheVerges=diagnosticMode&&campaignQuery.get("bordas")==="cache";
const auditRectangularEarth=diagnosticMode&&campaignQuery.get("soleira")==="original";
const auditOriginalFields=diagnosticMode&&campaignQuery.get("talhoes")==="originais";
const auditOriginalFrontage=diagnosticMode&&campaignQuery.get("frentes")==="originais";
const auditOriginalDistricts=diagnosticMode&&campaignQuery.get("bairros")==="originais";
const auditOriginalArrivals=diagnosticMode&&campaignQuery.get("chegadas")==="originais";
const auditFullMotionPaint=diagnosticMode&&campaignQuery.get("pintura")==="completa";
const auditPreviousRasterBudget=diagnosticMode&&campaignQuery.get("raster")==="anterior";
const auditDisableRegionalWarmup=diagnosticMode&&campaignQuery.get("preparo")==="desligado";
const auditLegacyNeighborFlight=diagnosticMode&&campaignQuery.get("visita")==="anterior";
const requestedPlaytest=campaignQuery.get("playtest");
const largo = import.meta.env.DEV&&(campaign3D||campaign25D)&&requestedPlaytest==="largo";
const requestedDensity=campaignQuery.get("ocupacao");
const capitalStyle=campaignQuery.get("estilo");
const capitalPlaytest=import.meta.env.DEV&&campaign25D&&requestedPlaytest==="imperial"&&
  (requestedDensity==="20"||requestedDensity==="50"||requestedDensity==="90")
  ? requestedDensity==="90"&&capitalStyle&&Object.hasOwn(luxuryLevels,capitalStyle)
    ? "luxo-"+capitalStyle
    : (campaignQuery.get("composicao")==="eixos"?"eixos-":"")+requestedDensity
  : undefined;
const playtest:Playtest|undefined=(import.meta.env.DEV||diagnosticMode)&&isGameplay&&!isLaboratory&&
  (requestedPlaytest==="novo"||requestedPlaytest==="nobre"||requestedPlaytest==="imperial")?requestedPlaytest:undefined;
let personalOwner:string|undefined;
let SAVE_KEY = campaign25D ? "kw:vale-campanha-25d:v1:"+(capitalPlaytest?"capital-"+capitalPlaytest:largo?"largo":playtest??(campaignQuery.get("vale")==="ampliado"?"vale-ampliado":"novo")) :
  campaign3D ? "kw:vale-campanha-3d:v1:"+(largo?"largo":playtest??"novo") : isGameplay ? (playtest ? "kw:vale-playtest:"+playtest+":v1" : isLaboratory ? "kw:vale-laboratorio:v1" : "kw:vale-reinado:v1") : isLiveShowcase ? "kw:vale-mostra:vivo:v4:"+(capitalLuxury??"padrao")+(isUrbanProof?":urbanismo:v1"+(previewSeed?":"+previewSeed.seed:"")+(isEnvironmentProof?":natureza:v1":isFinishProof?":acabamento:v1":""):isLandscapeProof?":paisagem:"+new URLSearchParams(location.search).get("composicao"):"") : isTerritoryStudy ? "kw:vale-estudo-territorial:"+territoryStudy+":v1" : MAXIMUM_CAPITAL ? "kw:vale-mostra:capital-maxima:v1" :
  SHOWCASE_MODE === "capital" ? "kw:vale-mostra:esplendor:v2" :
  SHOWCASE ? "kw:vale-mostra:esplendor:v1" : "kw:isometric-valley:v10";
function maximumCapitalView(width: number,height: number): Camera | null {
  if (!MAXIMUM_CAPITAL || width<=1 || height<=1) return null;
  const origin = shiftCityPoint({x:0,y:0},"capital");
  const shift = project(origin.x,origin.y);
  return { x:project(8.1,15.1).x+shift.x, y:375+shift.y, zoom:Math.min(.8,width/1380,height/875) };
}

const catalog: { label: string; kinds: Kind[] }[] = [
  { label: "Edifícios", kinds: ["house", "townhouse", "hall", "forge", "mill", "granary", "library", "market", "infirmary", "palace", "citadel", "cathedral", "guildhall", "noblehouse"] },
  { label: "Ruas e travessias", kinds: ["road", "stone", "marble", "inlaid-stone", "bridge", "stone-bridge"] },
  { label: "Paisagismo", kinds: ["tree", "conifers", "crop", "orchard", "shrub", "rock", "outcrop", "garden", "flowers", "water-garden", "cypress"] },
  { label: "Praça", kinds: ["fountain", "stall", "monument", "marble-fountain", "bronze-statue", "formal-garden"] },
];
const reignCatalog: typeof catalog = ["Vida diária","Economia","Cultura e beleza","Governo e infraestrutura"].map(label=>({
  label, kinds:buildingFamilies.filter(family=>family.category===label).flatMap(family=>[...family.variants]),
}));
const compactCatalogLabels=["Vida diária","Economia","Cultura","Governo","Terreno"];
reignCatalog.push({label:"Terreno",kinds:["road","stone","marble","inlaid-stone","tree","conifers","shrub","rock","outcrop","cypress","flowers","water-garden"]});
type Tool = "select" | Kind | "move";
type PlacementCell = Cell & {offset?:Cell};
const samePlacement=(a:PlacementCell,b:PlacementCell)=>a.x===b.x&&a.y===b.y&&
  Math.hypot((a.offset?.x??0)-(b.offset?.x??0),(a.offset?.y??0)-(b.offset?.y??0))<.015;
const boundedZoom = (zoom: number) => Math.max(isTerritoryStudy ? .12 : .27, Math.min(zoom, 2));
const midpoint = (a: Cell, b: Cell): Cell => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Cell, b: Cell) => Math.hypot(a.x - b.x, a.y - b.y);

type EditUndo={stamp?:string;pieces:Piece[];roads:TerritoryRoad[];urbanStreets?:UrbanStroke[];refund:Stock;history?:Campaign["history"];afterHistory?:Campaign["history"]};
type Layout = { editUndo?:EditUndo; valleySeed?:ValleySeed; syncStamp?:string; pieces: Piece[]; council: Council; roads: TerritoryRoad[]; urbanStreets?:UrbanStroke[]; architecture: Architecture; campaign?:Campaign; identity?:RealmIdentity };
function namedPlaces(campaign?:Campaign,identity?:RealmIdentity) {
  if(!campaign) return cities;
  return campaignPlaces(campaign.foundations).map(city=>{
    const name=identity?.cityNames[city.id];
    return name?{...city,name}:city;
  });
}
function realmOf(layout: Layout): Realm {
  return {places:withValleyGeography(layout.valleySeed,()=>namedPlaces(layout.campaign,layout.identity)),
    pieces:layout.pieces,roads:layout.roads,council:layout.council,valleySeed:layout.valleySeed};
}
const landscapeSeed = (pieces: Piece[]) => {
  const next = [...pieces];
  for (const piece of [...forestEdges,...corridorScenery]) if (!placementError(piece, next)) next.push(piece);
  return next;
};

const startingCastle: Piece = { kind:"citadel", x:2, y:10, facing:0, stage:"rustic", luxury:"rustic" };

function withRoyalCastle(pieces: Piece[], roads: TerritoryRoad[]) {
  const existing = pieces.find(piece => piece.kind === "citadel" && isCapitalCastleSite(piece));
  const normalized = pieces.map((piece): Piece => {
    if (piece.kind !== "citadel") return piece;
    if (piece === existing) return { ...piece,luxury:piece.luxury ?? (MAXIMUM_CAPITAL ? "imperial" : "royal") };
    // Old saves could place more than one citadel. Retain those buildings as palaces.
    return { ...piece,kind:"palace",luxury:undefined };
  });
  if (existing || SHOWCASE) return normalized;

  const {bounds} = cities[0];
  const candidates: Piece[] = [];
  for (let x=bounds.min.x; x<=bounds.max.x; x++) for (let y=bounds.min.y; y<=bounds.max.y; y++) {
    candidates.push({...startingCastle,x,y});
  }
  candidates.sort((a,b) => distance(a,startingCastle)-distance(b,startingCastle));
  const currentAnchors = roadAnchors(normalized);
  const linkedRoads = roads.filter(road => !roadError(road,normalized,currentAnchors));
  for (const site of candidates) {
    if (territoryError(site,normalized)) continue;
    const next = [...normalized,site];
    const anchors = roadAnchors(next);
    if (linkedRoads.every(road => !roadError(road,next,anchors))) return next;
  }
  return normalized;
}

type ReignMoment = {kind: ReignCue; title:string; detail?:string; at:number};
const productionBuildings=new Set<Kind>(["crop","orchard","mill","forge","guildhall","sawmill","quarry","market","stall","hall","port","university","watchtower"]);
const commonWorkPurpose:Partial<Record<Kind,string>>={
  crop:"Produz alimentos",orchard:"Produz alimentos",mill:"Reforça a colheita",
  forge:"Produz materiais",market:"Gera ouro",stall:"Gera ouro",
};
const mapPulse = {select:[180, "#f8df99"],place:[170, "#d0e8bc"],turn:[200, "#d3e7e5"],move:[230, "#d3e7e5"],
  build:[310, "#f6e7aa"],luxury:[390, "#f4c875"],blocked:[190, "#ffae8f"],foundation:[560,"#e6e7a6"]} as const;
type MapCue = keyof typeof mapPulse;
const sampleAudibleRiver=()=>Array.from({length:Math.ceil(SIZE/2)+2},(_,i)=>{
  const y=i*2;
  return project((riverBank(y,1)+riverBank(y,-1))/2,y);
});

const sampleRiverLights=()=>[13,18,23,27,33,38,44,49].map(y=>project((riverBank(y,1)+riverBank(y,-1))/2,y));

function readSavedLayout(value:unknown,current:boolean):Layout|undefined {
  const seed=readValleySeed((value as Partial<Layout>|null)?.valleySeed);
  return withValleyGeography(seed,()=>parseSavedLayout(value,current,seed));
}

function readSavedPieces(value:unknown):Piece[]|undefined {
    if(!Array.isArray(value)||value.length>2*SIZE*SIZE)return;
    const accepted:Piece[]=[];
    const valid=value.every((piece:Piece & {visualEra?:unknown})=>{
      if (!piece || !Object.hasOwn(name,piece.kind) || ![0,1].includes(piece.facing) ||
        (piece.stage !== undefined && !Object.hasOwn(stages, piece.stage)) ||
        (piece.appearanceStage !== undefined && !Object.hasOwn(stages, piece.appearanceStage)) ||
        (piece.ornament !== undefined && !Object.hasOwn(ornaments, piece.ornament))) return false;
      const coordinate=campaign25D&&canPlaceFreely(piece.kind)?isPlacementCoordinate:Number.isInteger;
      if(!coordinate(piece.x)||!coordinate(piece.y)||placementError(piece,accepted,true))return false;
      const {visualEra,luxury,offset,turn,...placed} = piece;
      const detail=campaign25D&&offset&&[offset.x,offset.y].every(value=>Number.isFinite(value)&&Math.abs(value)<=.31)?offset:undefined;
      accepted.push({...placed,luxury:readPieceLuxury(placed.kind,luxury,visualEra),...(detail?{offset:detail}:{}),
        ...(campaign25D&&turn!==undefined&&[0,1,2,3].includes(turn)?{turn}:{})});
      return true;
    });
    return valid?accepted:undefined;
}

function readLocalUndo(saved:Partial<Layout>,places:City[],campaign:Campaign):EditUndo|undefined{
  const raw=saved.editUndo;
  if(!campaign25D||!raw?.stamp||raw.stamp!==saved.syncStamp||!raw.refund||
    ![raw.refund.food,raw.refund.materials,raw.refund.gold].every(Number.isFinite)||!Array.isArray(raw.roads))return;
  const pieces=readSavedPieces(raw.pieces);
  if(!pieces)return;
  const after=raw.afterHistory&&readHistory(raw.afterHistory);
  const historyMatches=after&&JSON.stringify(after)===JSON.stringify(campaign.history);
  return {stamp:raw.stamp,pieces,roads:readRoads(raw.roads,places),refund:raw.refund,
    urbanStreets:reconcileUrbanStrokes(readUrbanStrokes(raw.urbanStreets),pieces),
    history:historyMatches&&raw.history?readHistory(raw.history):undefined,
    afterHistory:historyMatches?campaign.history:undefined};
}

function parseSavedLayout(value:unknown,current:boolean,valleySeed?:ValleySeed):Layout|undefined {
  const saved=value as Partial<Layout>|null;
  if (saved && Array.isArray(saved.pieces)) {
    if(previewSeed&&(saved.valleySeed?.version!==previewSeed.version||saved.valleySeed.seed!==previewSeed.seed))return;
    const accepted=readSavedPieces(saved.pieces);
    if (accepted) {
      if (isGameplay) {
        const now=Date.now();
        let campaign=readCampaign(saved.campaign,now);
        const identity=readIdentity(saved.identity);
        let places=namedPlaces(campaign,identity);
        const roads=Array.isArray(saved.roads)?readRoads(saved.roads,places):[];
        if(campaign25D&&!saved.editUndo){
          const foundations=upgradeFoundations(campaign.foundations,accepted,roads);
          if(foundations!==campaign.foundations){
            campaign={...campaign,foundations};
            places=namedPlaces(campaign,identity);
          }
        }
        const realm={places,pieces:accepted,valleySeed,council:readCouncil(saved.council,places),
          roads};
        const settled=settleCampaign({...campaign,turnBased:!personalOwner&&campaign25D},realm,now,true);
        return {pieces:realm.pieces,roads:realm.roads,council:realm.council,architecture:readArchitecture(saved.architecture,places),
          ...(campaign25D?{urbanStreets:reconcileUrbanStrokes(readUrbanStrokes(saved.urbanStreets),accepted)}:{}),
          identity,valleySeed,syncStamp:reignStamp(saved),campaign:settled,editUndo:readLocalUndo(saved,places,settled)};
      }
      const relocated = current ? accepted : accepted.map(expandLegacyPoint);
      if (!current) {
        for (const approach of extendedApproaches) if (!placementError(approach,relocated)) relocated.push(approach);
        for (let i=0;i<relocated.length;i++) relocated[i]=fitSavedCorner(relocated[i],relocated);
      }
      const roads = current ? readRoads(saved.roads) : expandLegacyRoads(saved.roads);
      const pieces = withRoyalCastle(current ? relocated : landscapeSeed(relocated),roads);
      return { pieces,valleySeed:previewSeed,council:readCouncil(saved.council),architecture:readArchitecture(saved.architecture),roads };
    }
  }
}

function loadLayout(): Layout {
  try {
    const current = localStorage.getItem(SAVE_KEY) ?? (!SHOWCASE&&!isGameplay&&!isUrbanProof ? localStorage.getItem("kw:isometric-valley:v9") : null);
    const saved = JSON.parse(current ?? (SHOWCASE||isGameplay ? "null" : localStorage.getItem("kw:isometric-valley:v8") ?? localStorage.getItem("kw:isometric-valley:v7") ?? localStorage.getItem("kw:isometric-valley:v6") ?? localStorage.getItem("kw:isometric-valley:v5") ?? localStorage.getItem("kw:isometric-valley:v4") ?? "null"));
    const valid=readSavedLayout(saved,Boolean(current));
    if(valid)return valid;
  } catch {
    // A missing or unreadable save falls back to the demonstration.
  }
  if (largo) return largoOpening();
  if (playtest) return playtestOpening(playtest,Date.now(),campaign25D);
  if (isGameplay) return {...campaignOpening(isLaboratory?undefined:{version:campaign25D?3:2,seed:crypto.randomUUID().slice(0,18)}),syncStamp:personalOwner?crypto.randomUUID():undefined,council:{},architecture:{preferences:{}},campaign:{...newCampaign(Date.now()),...(!personalOwner&&campaign25D?{turnBased:true}:{})}};
  if (isTerritoryStudy) return {...territoryStudyLayout(isLiveShowcase),valleySeed:previewSeed,council:{},architecture:showcaseArchitecture};

  const pieces = [...startingPieces];
  for (let i = 0; i < pieces.length; i++) pieces[i] = fitSavedCorner(pieces[i], pieces);
  const landscaped=landscapeSeed(pieces);
  const roads=readRoads(undefined);
  if (SHOWCASE) return { pieces:showcaseLayout(landscaped,roads,MAXIMUM_CAPITAL),council:{},roads,architecture:showcaseArchitecture };
  const reserved = new Set(cellsOf(startingCastle).map(key));
  const available = landscaped.filter(piece => cellsOf(piece).every(cell => !reserved.has(key(cell))));
  return { pieces:[...available,startingCastle],council:{},roads,architecture:{preferences:{}} };
}

type CampaignViewport = Window & {
  kwCampaignScene?: (snapshot:string)=>void;
  kwCampaignView?: Camera;
  kwCampaignPick?: (x:number,y:number)=>void;
  kwCampaignHit?: string;
  kwCampaignCamera?: (x:number,y:number,zoom:number,height:number)=>void;
};

export function Imperio({shared,onWorlds}:{shared?:SharedReign;onWorlds?:()=>void}={}) {
  useNativeBack();
  const canvas = useRef<HTMLCanvasElement>(null);
  const map3D = useRef<HTMLIFrameElement>(null);
  const [map3DEngine,setMap3DEngine] = useState(false);
  const [map3DPainted,setMap3DPainted] = useState(false);
  const lastMap3DCamera = useRef("");
  useEffect(()=>{
    if(!campaign3D || shared) return;
    const receive=(event:MessageEvent)=>{
      if(event.origin!==location.origin || event.source!==map3D.current?.contentWindow)return;
      if(event.data==="kw-campanha-3d:ready")setMap3DEngine(true);
      if(event.data==="kw-campanha-3d:painted")setMap3DPainted(true);
    };
    window.addEventListener("message",receive);
    return ()=>window.removeEventListener("message",receive);
  },[shared]);

  const ambientCanvas = useRef<HTMLCanvasElement>(null);
  const rotorLayer = useRef<HTMLDivElement>(null);
  const lightLayer=useRef<HTMLDivElement>(null);
  const preferenceKey=shared?"kw:vale-shared:presentation:v1:"+shared.account+":"+shared.world:undefined;
  const [soloLayout,setLayout]=useState<Layout>(()=>{
    if(!preferenceKey)return loadLayout();
    try {
      const saved=JSON.parse(localStorage.getItem(preferenceKey)??"null");
      return {pieces:[],roads:[],council:{},architecture:saved?.architecture??{preferences:{}},identity:saved?.identity};
    }catch{return {pieces:[],roads:[],council:{},architecture:{preferences:{}}};}
  });
  const sharedRules=shared?.rules;
  const neighbors=useMemo(()=>sharedNeighborhood(shared?.state),[shared?.state?.realms,shared?.state?.slot]);
  const sceneFor=useMemo(()=>shared?.geography?createSharedScene(shared.geography):undefined,[shared?.geography]);
  const visitingDestination=useRef<Camera|null>(null);
  const sharedMarkers=useRef(new Map<string,HTMLButtonElement>());
  const cloudLayout=useMemo(()=>{const {editUndo:_,...saved}=soloLayout;return saved;},[soloLayout]);
  const cloud=useReignCloud(!campaign3D&&!campaign25D&&!shared&&isGameplay&&!isLaboratory&&!playtest,cloudLayout,restoreReign);
  const personalStatus=usePersonalSync(personalOwner,soloLayout.campaign?{...soloLayout,campaign:soloLayout.campaign}:undefined);
  const legacyCooperation=useValeCooperation(shared?undefined:cloud.account?.id);
  const cooperation=shared?{...legacyCooperation,active:true,editorVersion:2,checkpoint:shared.checkpoint,
    enqueue:shared.enqueue,queueCount:shared.queueCount,pull:shared.pull,message:shared.message}:legacyCooperation;
  const editorAvailable=!cooperation.active||cooperation.editorVersion>=2;
  const layout:Layout=cooperation.checkpoint?{...soloLayout,...cooperation.checkpoint}:soloLayout;
  const mapSize=valleySize(layout.valleySeed);
  const expanded=layout.valleySeed?.version===3;
  const valleyOverview=(width:number,height:number)=>expanded?focus({x:mapSize/2,y:mapSize/2},
    Math.min(width/(mapSize*HALF_WIDTH*2+320),height/(mapSize*HALF_HEIGHT*2+260),.33)):centerCamera(width,height);
  const boundZoom=(zoom:number)=>shared?Math.max(sharedOverview(canvas.current?.clientWidth??1,canvas.current?.clientHeight??1).zoom*.95,Math.min(zoom,2)):
    expanded?Math.max(Math.min(getCamera().zoom,valleyOverview(canvas.current?.clientWidth??1,canvas.current?.clientHeight??1).zoom),Math.min(zoom,2)):boundedZoom(zoom);
  const allowed=(cell:Cell)=>shared?insideSharedValley(cell):cell.x>=0&&cell.y>=0&&cell.x<mapSize&&cell.y<mapSize;
  const { pieces,council,roads,architecture,campaign } = layout;
  const identity=useMemo(()=>layout.identity??(shared?{...defaultIdentity,name:shared.state?.realms.find(item=>item.slot===shared.state?.slot)?.name??defaultIdentity.name}:defaultIdentity),[layout.identity,shared?.state?.realms,shared?.state?.slot]);
  const inValley=<T,>(work:()=>T)=>withValleyGeography(layout.valleySeed,work);
  const audibleRiver=useMemo(()=>shared?.geography?Array.from({length:90},(_,i)=>project(i*6,shared!.geography!.river(i*6))):
    withValleyGeography(layout.valleySeed,sampleAudibleRiver),[layout.valleySeed,shared?.geography]);
  const riverLights=useMemo(()=>shared?.geography?audibleRiver.filter((_,i)=>i%3===0):withValleyGeography(layout.valleySeed,sampleRiverLights),[layout.valleySeed,audibleRiver,shared?.geography]);
  const sound=useMemo(()=>new ReignSound(),[]);
  const previousReign=useRef({campaign,council});
  const [moment,setMoment]=useState<ReignMoment | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [compactTouch, setCompactTouch] = useState(false);
  useEffect(()=>{
    if(!campaign25D)return;
    const size=window.matchMedia("(pointer: coarse) and (max-width: 860px)");
    const update=()=>setCompactTouch(size.matches);
    update();
    size.addEventListener("change",update);
    return ()=>size.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    if(!quiet)return;
    const leave=(event:KeyboardEvent)=>{
      if(event.key==="Escape")setQuiet(false);
    };
    window.addEventListener("keydown",leave);
    return ()=>window.removeEventListener("keydown",leave);
  },[quiet]);
  const firstStepsKey=campaign25D&&!shared?"kw:vale-intro:25d:"+SAVE_KEY.split(":").at(-1):
    campaign3D?"kw:vale-intro:3d:"+ (playtest??"novo"):shared?"kw:vale-intro:"+shared.account+":"+shared.world:playtest?"kw:vale-intro:"+playtest:"kw:vale-intro:local";
  const [firstSteps,setFirstSteps]=useState<"house"|"city"|null>(()=>{
    if(!isGameplay||isLaboratory||largo||(playtest&&playtest!=="novo"))return null;
    try{
      const savedStep=localStorage.getItem(firstStepsKey);
      if(campaign25D&&(savedStep==="house"||savedStep==="city"))return savedStep;
      if(savedStep)return null;
      if(shared)return shared.checkpoint?.campaign.rank==="rustic"&&
        shared.checkpoint.campaign.foundations.length===0&&shared.checkpoint.pieces.filter(piece=>piece.kind==="house").length===3?"house":null;
      return localStorage.getItem(SAVE_KEY)?null:"house";
    }catch{return null;}
  });
  const [reignHome,setReignHome]=useState(()=>campaign25D&&!playtest&&(!!shared||campaignQuery.get("vista")==="reinado"));
  const [constructionChoice,setConstructionChoice]=useState<{city:City;kind:Kind;fromCrown:boolean}>();
  const [constructionError,setConstructionError]=useState("");
  const [trayResult,setTrayResult]=useState<string>();
  const [inspectedPiece,setInspectedPiece]=useState<Piece>();
  const trayClick=useRef(0);
  const placementReturn=useRef<{page?:ReignHomePage;catalog?:Kind;piece?:Piece}>({});
  const [directory,setDirectory]=useState<DirectoryFocus>();
  const [catalogOrigin,setCatalogOrigin]=useState<{city:City;backToTrade:boolean;directory?:{home:boolean;mapCity?:City}}>();
  const [quickReceipt,setQuickReceipt]=useState<{piece:Piece;city:City;base:Piece[];title:string;firstHouse:boolean;impact?:ReturnType<typeof influenceChange>;page?:ReignHomePage;
    production?:{resource:Resource;delta:number}[]}>();
  const [dismissedReceipt,setDismissedReceipt]=useState<Piece>();
  const quickClick=useRef(false);
  const returnToReign=useRef(false);
  const [openInfluence,setOpenInfluence]=useState(false);
  const [citiesFromMap,setCitiesFromMap]=useState(false);
  const [reignPage,setReignPage]=useState<ReignHomePage>("today");
  useEffect(()=>{
    // The realm can already have an autosave before the player uses the guide.
    if(!campaign25D||firstSteps!=="house")return;
    try{
      if(localStorage.getItem(firstStepsKey)===null)localStorage.setItem(firstStepsKey,"house");
    }catch{}
  },[firstSteps,firstStepsKey]);
  function rememberFirstStep(step:"house"|"city"|null){
    setFirstSteps(step);
    try{localStorage.setItem(firstStepsKey,step??"1");}catch{}
  }
  function finishFirstSteps(){
    rememberFirstStep(null);
  }
  const feedbackSerial=useRef(0);
  function feedback(kind:ReignCue, cell?:Cell) {
    if(quiet || document.hidden) return;
    feedbackSerial.current++;
    sound.play(kind);
    if(kind!=="dispatch") reignTouch(kind);
    if(cell && Object.hasOwn(mapPulse,kind) && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const [duration,color]=mapPulse[kind as MapCue];
      setSettled({cell, started:performance.now(),duration,color});
    }
  }
    const places=useMemo(()=>{
    if(!sharedRules||!shared?.checkpoint)return inValley(()=>namedPlaces(campaign,identity));
    return sharedRules.places(shared.checkpoint).map(city=>({...city,name:identity.cityNames[city.id]??city.name}));
  },[campaign?.foundations,identity,sharedRules,layout.valleySeed]);
  const realm=useMemo(()=>({places,pieces,roads,council,valleySeed:layout.valleySeed,mapRules:sharedRules?.rules}),[places,pieces,roads,council,layout.valleySeed,sharedRules]);
  useEffect(()=>{
    if(!map3DEngine || shared)return;
    const frame=map3D.current?.contentWindow as CampaignViewport|null;
    frame?.kwCampaignScene?.(JSON.stringify(projectCampaign3D(pieces,roads,places,architecture,layout.valleySeed,largo)));
    lastMap3DCamera.current="";
    queuePaint();
  },[map3DEngine,shared,pieces,roads,places,architecture,layout.valleySeed]);
  const adventureDiscoveries=campaign?.adventure.discoveries;
  const exhibitions=useMemo(()=>places.flatMap(city=>{
    const records=journeyIds.filter(mission=>adventureDiscoveries?.[mission]?.showcase===city.id);
    if(!records.length)return [];
    const piece=pieces.find(piece=>(piece.kind==="monument"||piece.kind==="bronze-statue")&&cityAt(piece,places)?.id===city.id);
    return piece?[{city,piece,records}]:[];
  }),[adventureDiscoveries,pieces,places]);
  function expeditionSite(mission:Journey){
    const {offset,destination,legacy}=journeys[mission];
    return shared?{x:places[0].center.x+offset.x,y:places[0].center.y+offset.y}:expanded?destination:legacy;
  }
  const expeditionReady=useMemo(()=>garrisons(realm).length>0,[realm]);
  const economy=useMemo(()=>isGameplay ? realmEconomy(realm) : [],[realm]);
  const [campaignOpen,setCampaignOpen]=useState(false);
  const [courtOpen,setCourtOpen]=useState(false);
  const [courtHero,setCourtHero]=useState<Governor>();
  const [crownCityFocus,setCrownCityFocus]=useState<City["id"]>();
  const [crownCityFromTrade,setCrownCityFromTrade]=useState(false);
  const [adventurePanel,setAdventurePanel]=useState<"book"|"expedition"|"diplomacy"|null>(null);
  const [roomTrail,setRoomTrail]=useState<("council"|"expedition")[]>([]);
  const returnRoom=roomTrail.at(-1);
  const returnRoomLabel=returnRoom==="council"?"Voltar ao Conselho":returnRoom==="expedition"?"Voltar à expedição":undefined;
  const [adventureOrigin,setAdventureOrigin]=useState<City["id"]>();
  const [activeJourney,setActiveJourney]=useState<Journey>("trail");
  const [bookJourney,setBookJourney]=useState<Journey>();
  const [visit,setVisit]=useState<OpenVisit|null>(null);

  const ruinMarkers=useRef(new Map<Journey,HTMLButtonElement>());
  const exhibitMarkers=useRef(new Map<City["id"],HTMLButtonElement>());
  const [councilTab,setCouncilTab]=useState<CouncilTab>("chronicle");
  const [councilProposal,setCouncilProposal]=useState<string>();
  const [treasuryReturn,setTreasuryReturn]=useState<{tab:"chronicle"|"proposals"|"network";resource?:Resource;
    origin?:{city:City["id"];home:boolean;mapCity:City|null}}|null>(null);
  const ascensionOpen=Boolean(campaign&&campaignOpen&&councilTab==="ascension"&&!quiet&&!visit);
  const [identityOpen,setIdentityOpen]=useState(false);
  const [cityName,setCityName]=useState("");
  const [foundingType,setFoundingType]=useState<Specialty>();
  const [foundingGovernor,setFoundingGovernor]=useState<Governor>();
  const freeGovernors=campaign?(Object.keys(governors) as Governor[]).filter(hero=>
    governorAvailable(hero,campaign.rank,council,campaign.people)&&campaign.adventure.order?.hero!==hero&&
    !Object.values(council).some(policy=>policy?.governor===hero)):[];
  function changeLayout(update:(current:Layout)=>Layout,intent?:EconomyIntent,mapEdit=false) {
    if(shared){
      if(intent)return shared.enqueue(intent);
      setLayout(update);
      return true;
    }
    if(cooperation.active&&intent)return cooperation.enqueue(intent);
    const now=Date.now();
    const syncStamp=isGameplay&&!isLaboratory?crypto.randomUUID():undefined;
    setLayout(old=>withValleyGeography(old.valleySeed,()=>{
      const current=old.campaign?{...old,campaign:settleCampaign(old.campaign,realmOf(old),now)}:old;
      const next=update(current);
      if(next===current)return old;
      const reversible=mapEdit||Boolean(intent&&["build","move","remove","road","delete-road"].includes(intent.type));
      const before=current.campaign, after=next.campaign;
      const editUndo=reversible&&before&&after?{
        stamp:syncStamp,pieces:current.pieces,roads:current.roads,urbanStreets:current.urbanStreets,history:before.history,afterHistory:after.history,
        refund:{food:before.stock.food-after.stock.food,materials:before.stock.materials-after.stock.materials,gold:before.stock.gold-after.stock.gold},
      }:undefined;
      return {...next,syncStamp,editUndo};
    }));
    return true;
  }
  const [architectureCity,setArchitectureCity] = useState<City | null>(null);
  const [neighborhoodPreview,setNeighborhoodPreview] = useState<UrbanInvestment>();
  const [neighborhoodLandmarks,setNeighborhoodLandmarks] = useState<Partial<Record<UrbanInvestment,string>>>({});
  const neighborhoodInvestments=useMemo(()=>campaign25D&&campaign?.rank==="imperial"&&architectureCity?
    withValleyGeography(layout.valleySeed,()=>({
      civic:quoteUrbanInvestment(campaign,pieces,architectureCity,"civic",neighborhoodLandmarks.civic),
      trade:quoteUrbanInvestment(campaign,pieces,architectureCity,"trade",neighborhoodLandmarks.trade),
      gardens:quoteUrbanInvestment(campaign,pieces,architectureCity,"gardens",neighborhoodLandmarks.gardens),
    })):undefined,[cooperation.active,shared,campaign,architectureCity,layout.valleySeed,pieces,neighborhoodLandmarks]);
  const neighborhoodPieces=neighborhoodPreview?neighborhoodInvestments?.[neighborhoodPreview].targets:undefined;
  const anchors = useMemo<RoadPoint[]>(() => sharedRules?places.map(city=>({...city.center,gate:city.id})):
    inValley(()=>roadAnchors(pieces,places)),[pieces,places,layout.valleySeed,sharedRules]);
  const visitAnchors = useMemo(()=>visit?withValleyGeography(visit.valleySeed,()=>roadAnchors(visit.pieces,visit.places)):undefined,[visit]);
  const pickable = useMemo(() => pieces.filter(p=>!isSurface(p)&&(sharedRules||gridRoadVisible(p,anchors,places))),[pieces,anchors,places,sharedRules]);
  const [roadMode, setRoadMode] = useState(false);
  const [roadDraft, setRoadDraft] = useState<TerritoryRoad | null>(null);
  const [roadPoint, setRoadPoint] = useState<number | null>(null);
  const [roadSelected, setRoadSelected] = useState<string | null>(null);
  const [roadAlert, setRoadAlert] = useState("");
  const [suggesting,setSuggesting]=useState(false);
  const [startGate,setStartGate]=useState<RoadPoint|null>(null);
  const [draftBridge,setDraftBridge]=useState<Piece>();
  const roadPieces=useMemo(()=>draftBridge?[...pieces,draftBridge]:pieces,[pieces,draftBridge]);
  const draftAnchors=useMemo(()=>draftBridge?inValley(()=>roadAnchors(roadPieces,places)):anchors,[draftBridge,roadPieces,places,anchors]);
  const bridgeCost=draftBridge?buildingCosts[draftBridge.kind]:undefined;
  function routeCost(from:RoadMaterial,to:RoadMaterial):Stock {
    const price=pavementCost(from,to);
    return bridgeCost?{food:price.food+bridgeCost.food,materials:price.materials+bridgeCost.materials,gold:price.gold+bridgeCost.gold}:price;
  }
  const selectedRoad = roads.find(road=>road.id===roadSelected);
  const draftError = useMemo(() => !shared&&roadDraft && roadDraft.points.length>=2 ? inValley(()=>roadError(roadDraft,roadPieces,draftAnchors,places)) : "",
    [roadDraft,roadPieces,draftAnchors,places,shared]);
  const [removed, setRemoved] = useState<Piece | null>(null);
  function setPieces(next: Piece[],cost?: Stock,work?:Piece,intent?:EconomyIntent) {
    return changeLayout(old=>{
      if((intent?.type==="build"||intent?.type==="move")&&(old.pieces!==pieces||old.roads!==roads))return old;
      if (!old.campaign) return {...old,pieces:next};
      const paid=cost?spend(old.campaign,cost):old.campaign;
      if(!paid)return old;
      const city=work&&cityAt(work,namedPlaces(paid,old.identity));
      const urbanStreets=old.urbanStreets?.length?reconcileUrbanStrokes(old.urbanStreets,next):old.urbanStreets;
      return {...old,pieces:next,urbanStreets,campaign:city&&work?registerWork(paid,city.id,work.kind,old.council[city.id]?.governor):paid};
    },intent);
  }
  const [limits, setLimits] = useState(false);
  const [territoryOverlay, setTerritoryOverlay] = useState(false);
  const occupiedLots=useMemo(()=>{
    if(!campaign25D||!limits)return undefined;
    const lots=inValley(()=>pieces.filter(piece=>!piece.natural).flatMap(cellsOf));
    return new Map(places.map(city=>[city.id,new Set(lots.filter(lot=>contains(city.bounds,lot)).map(key)).size]));
  },[layout.valleySeed,limits,pieces,places]);
  const [expansionOpen,setExpansionOpen]=useState(false);
  const [lookingForSite, setLookingForSite] = useState(false);
  const [site, setSite] = useState<WallCircle | null>(null);
  const [survey, setSurvey] = useState<"idle"|"running"|"done">("idle");
  const [suggestedSites, setSuggestedSites] = useState<{cell:Cell;label:string;approach:string;length:number}[]>([]);
  const selectedSuggestion=suggestedSites.find(({cell})=>site?.x===cell.x&&site?.y===cell.y);
  const [foundationFromReign,setFoundationFromReign]=useState(false);
  const foundationCost=foundationCostFor(places.length);
  const fullFoundation=campaign25D;
  const foundationTerritory=fullFoundation?{territory:"full" as const}:{};
  const founding=useMemo(()=>{
    if(sharedRules&&site&&shared?.checkpoint){
      const cell={x:Math.floor(site.x),y:Math.floor(site.y)};
      const result=sharedRules.found(shared.checkpoint,cell,"Novo assentamento");
      if(typeof result==="string")return {error:result==="insufficient_resources"?"Tesouro insuficiente para fundar.":result};
      return {city:sharedCity(cell.x,cell.y,"Novo assentamento"),pieces:result.pieces,road:result.roads.at(-1)!};
    }
    return isGameplay&&site ? inValley(()=>planFoundation(
    {x:Math.floor(site.x),y:Math.floor(site.y),name:"Novo assentamento",...(fullFoundation?{territory:"full" as const}:{})},places,pieces,roads)) : null;
  },[site,places,pieces,roads,sharedRules,shared?.checkpoint,fullFoundation,layout.valleySeed]);
  const siteError = site ? (founding && "error" in founding ? founding.error : founding ? "" :
    inValley(()=>foundingSiteError(site,places.map(c=>c.wall)))) : "";
  useEffect(()=>{
    if(!lookingForSite||survey!=="running"||!fullFoundation)return;
    if(shared?.geography&&shared.checkpoint&&sharedRules&&shared.state){
      const sites=shared.geography.seatsFor(shared.state.slot,places,5);
      const options:typeof suggestedSites=[];
      for(const cell of sites){
        const plan=sharedRules.found(shared.checkpoint,cell,"Novo assentamento");
        if(typeof plan==="string")continue;
        const points=plan.roads.at(-1)!.points;
        const approach=places.find(city=>city.id===points[0].gate)?.name??"Vale";
        const length=Math.round(points.slice(1).reduce((sum,p,i)=>sum+distance(p,points[i]),0));
        options.push({cell,label:"Terreno "+(options.length+1),approach,length});
      }
      setSuggestedSites(options.sort((a,b)=>a.length-b.length).slice(0,3));
      setSurvey("done");
      return;
    }
    const found:typeof suggestedSites=[];
    const seen=new Set<string>();
    const rings=[36,40,45,51,59,68,80,94];
    const queue=rings.flatMap(radius=>Array.from({length:28},(_,i)=>i*2*Math.PI/28)
      .flatMap(angle=>places.map(city=>({x:Math.round(city.wall.x+Math.cos(angle)*radius),
        y:Math.round(city.wall.y+Math.sin(angle)*radius)}))));
    let position=0;
    let timer=0;
    const search=()=>{
      const until=performance.now()+8;
      inValley(()=>{
        while(position<queue.length&&performance.now()<until&&found.length<3){
          const cell=queue[position++];
          const id=key(cell);
          if(seen.has(id)||found.some(option=>distance(option.cell,cell)<20))continue;
          seen.add(id);
          if(foundingSiteError({...cell,radius:fullCityRadius},places.map(city=>city.wall)))continue;
          const plan=planFoundation({...cell,name:"Novo assentamento",territory:"full"},places,pieces,roads);
          if("error" in plan)continue;
          const approach=places.find(city=>city.id===plan.road.points[0]?.gate)?.name??"Rede do Vale";
          const length=Math.round(plan.road.points.slice(1).reduce((sum,point,i)=>sum+distance(plan.road.points[i],point),0));
          const relativeY=cell.y-places[0].center.y;
          const side=cell.x<riverBank(cell.y,-1)?"oeste":"leste";
          const sector=Math.abs(relativeY)<16?"":" "+(relativeY<0?"norte":"sul");
          const label="Margem "+side+sector;
          const duplicate=found.filter(option=>option.label===label||option.label.startsWith(label+" · Setor ")).length;
          found.push({cell,label:duplicate?label+" · Setor "+(duplicate+1):label,approach,length});
        }
      });
      if(position>=queue.length||found.length>=3){setSuggestedSites(found);setSurvey("done");}
      else timer=window.setTimeout(search,16);
    };
    timer=window.setTimeout(search,16);
    return ()=>window.clearTimeout(timer);
  },[lookingForSite,survey,fullFoundation,places,pieces,roads,layout.valleySeed]);
  const [selectedCityId,setSelectedCityId] = useState<City["id"]|null>(null);
  const [buildOriginId,setBuildOriginId]=useState<City["id"]>();
  const [visitedCityId,setVisitedCityId] = useState<City["id"]>();
  const selectedCity=places.find(city=>city.id===selectedCityId);
  const setSelectedCity=(city:City|null)=>setSelectedCityId(city?.id??null);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const cameraOverride=useRef<Camera|null>(null);
  const defaultCamera=useRef<Camera>(centerCamera(1,1));
  const paintFrame=useRef(0);
  const paintScene=useRef<((now:number)=>void)|null>(null);
  const cameraMovedAt=useRef(-Infinity);
  const cameraZoomedAt=useRef(-Infinity);
  const motionRaster=useRef(0);
  const heavyMotionFrames=useRef(0);
  const lastDrawMs=useRef(0);
  const restoreRaster=useRef<ReturnType<typeof setTimeout>|undefined>();
  const cityLabels=useRef(new Map<City["id"],HTMLButtonElement>());
  const getCamera=()=>cameraOverride.current??defaultCamera.current;

  function queuePaint() {
    if(paintFrame.current) return;
    paintFrame.current=requestAnimationFrame(now=>{
      paintFrame.current=0;
      paintScene.current?.(now);
    });
  }
  function setCamera(next: Camera | ((previous:Camera)=>Camera)) {
    const previous = getCamera();
    const camera = typeof next==="function" ? next(previous) : next;
    cameraOverride.current=camera;
    cameraMovedAt.current=performance.now();
    if (Math.abs(previous.zoom-camera.zoom)>.0001) cameraZoomedAt.current=cameraMovedAt.current;
    if(ambientCanvas.current) ambientCanvas.current.style.visibility="hidden";
    if(restoreRaster.current) clearTimeout(restoreRaster.current);
    restoreRaster.current=setTimeout(()=>{
      if(ambientCanvas.current) ambientCanvas.current.style.visibility="";
      queuePaint();
    },180);
    queuePaint();
  }
  useEffect(()=>{
    if(!renderAudit) return;
    renderAudit.camera=setCamera;
    return ()=>{renderAudit.camera=undefined;};
  },[]);
  const [editorOpen,setEditorOpen]=useState(false);
  const [urbanMode,setUrbanMode]=useState<UrbanMode|null>(null);
  const [urbanOperation,setUrbanOperation]=useState<UrbanOperation>("paint");
  const [urbanMaterial,setUrbanMaterial]=useState<UrbanMaterial>("road");
  const [urbanPoints,setUrbanPoints]=useState<Cell[]>([]);
  const [drawStreet,setDrawStreet]=useState(false);
  const streetGesture=useRef<{before:Cell[];points:Cell[]}|null>(null);
  const curvedStreet=campaign25D&&!cooperation.active&&urbanMode==="street";
  const urbanCurve=useMemo(()=>curvedStreet?
    (urbanOperation==="paint"?joinUrbanStroke(urbanPoints,layout.urbanStreets??[],pieces):urbanPoints):[],
    [curvedStreet,urbanOperation,urbanPoints,layout.urbanStreets,pieces]);
  const urbanSelection=useMemo(()=>curvedStreet?curveLots(urbanCurve):urbanMode?urbanCells(urbanMode,urbanPoints):[],
    [curvedStreet,urbanCurve,urbanMode,urbanPoints]);
  const urbanPlan=useMemo(()=>urbanMode&&urbanSelection.length?inValley(()=>planUrbanEdit(urbanMode,urbanOperation,urbanMaterial,urbanSelection,pieces,sharedRules?[]:roads,places,sharedRules?.inside,sharedRules?.placement)):null,
    [urbanMode,urbanOperation,urbanMaterial,urbanSelection,pieces,roads,places,sharedRules]);
  const [tool, setTool] = useState<Tool>("select");
  const [draftFacing,setDraftFacing] = useState<Piece["facing"]|null>(null);
  const [draftTurn,setDraftTurn] = useState<QuarterTurn|null>(null);
  const [selected, setSelected] = useState<Cell | null>(null);
  const [hover, setHover] = useState<PlacementCell | null>(null);
  const [touchPreview, setTouchPreview] = useState<PlacementCell | null>(null);
  const [fineSnap,setFineSnap]=useState(false);
  const [artisanGroundPick,setArtisanGroundPick]=useState(false);
  const artisanStamps=useRef<ReturnType<typeof paintArtisan>>([]);
  const artisanFrame=useRef<unknown[]>([]);
  const regionalRevision=useRef(0);
  const [artisan,setArtisan]=useState<Awaited<ReturnType<typeof loadPalette>>|null>(null);
  const [settled, setSettled] = useState<{cell:Cell; started:number; duration:number; color:string} | null>(null);
  const cameraFrame = useRef(0);
  const [message, setMessage] = useState("");
  useEffect(()=>{
    if(!campaign||!message) return;
    const dismissal=window.setTimeout(()=>setMessage(""),3600);
    return ()=>window.clearTimeout(dismissal);
  },[Boolean(campaign),message]);
  const [saveUnavailable, setSaveUnavailable] = useState(false);
  useEffect(()=>{
    sound.setEnabled(identity.sound);
  },[sound,identity.sound]);
  useEffect(()=>{
    const refresh=()=>sound.refresh();
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      document.removeEventListener("visibilitychange",refresh);
      sound.close();
    };
  },[sound]);
  useEffect(()=>{
    if(!moment)return;
    const timer=window.setTimeout(()=>setMoment(null),moment.kind==="build"?4200:moment.kind==="ascension"?3400:2400);
    return ()=>window.clearTimeout(timer);
  },[moment]);
  useEffect(()=>{
    const prior=previousReign.current;
    previousReign.current={campaign,council};
    if(!campaign || !prior.campaign || quiet || visit || document.hidden) return;
    const before=prior.campaign;
    const cityName=(id:City["id"])=>places.find(city=>city.id===id)?.name;
    const discovered=journeyIds.find(id=>campaign.adventure.discoveries[id]&&!before.adventure.discoveries[id]);
    const discovery=discovered&&campaign.adventure.discoveries[discovered];
    const legacy=campaign.legacyCities.find(id=>!before.legacyCities.includes(id));
    const founded=campaign.foundations.find(city=>!before.foundations.some(old=>old.x===city.x&&old.y===city.y));
    const appointed=places.find(city=>council[city.id]?.governor&&council[city.id]?.governor!==prior.council[city.id]?.governor);
    const hired=Object.entries(campaign.history.court).some(([hero,value])=>value?.invitedAt!==undefined&&
      before.history.court[hero as keyof typeof before.history.court]?.invitedAt===undefined);
    const dispatch=campaign.decisions.at(-1);
    let notice:Omit<ReignMoment,"at">|undefined;
    if(luxuryOrder.indexOf(campaign.rank)>luxuryOrder.indexOf(before.rank)) {
      notice={kind:"ascension",title:luxuryLevels[campaign.rank],detail:"Ascensão do império"};
    } else if(legacy) notice={kind:"legacy",title:"Grande obra dedicada",detail:cityName(legacy)};
    else if(discovery) {
      notice={kind:"expedition",title:"Expedição concluída",detail:discoveries[discovery.object].title};
    } else if(founded) notice={kind:"foundation",title:founded.name,detail:"Cidade fundada"};
    else if(appointed) notice={kind:"appointment",title:"Governador nomeado",detail:appointed.name};
    else if(hired) notice={kind:"recruit",title:"Herói recebido na Corte"};
    else if(dispatch && !before.decisions.some(event=>event.kind===dispatch.kind&&event.cityId===dispatch.cityId&&
      (event.at===dispatch.at||(cooperation.active&&Math.abs(event.at-dispatch.at)<1)))) {
      notice={kind:"dispatch",title:decisionTitle(dispatch.kind),detail:cityName(dispatch.cityId)};
    }
    if(!notice)return;
    feedback(notice.kind,notice.kind==="foundation" ? founded : undefined);
    setMoment({...notice,at:performance.now()});
  },[campaign,council,places,quiet,visit]);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const catalogBack=useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{
    if(crownManualReturn&&catalogOpen&&catalogOrigin)catalogBack.current?.focus({preventScroll:true});
  },[catalogOpen,catalogOrigin]);
  const [catalogGroup, setCatalogGroup] = useState(0);
  const [full, setFull] = useState(false);
  const [rawArt, setArt] = useState<Art | null>(null);
  const [daylight, setDaylight] = useState(true);
  const activeMap3D = campaign3D && map3DPainted && !visit && !shared;
  const activeArtisan=campaign25D&&Boolean(artisan)&&!visit&&!shared;
  const ambientEnabled = !campaign25D && !activeMap3D && (!renderAudit || auditAmbient) && (isGameplay || isLiveShowcase);
  const cityActivity=activeArtisan&&!renderAudit&&!reignHome&&!courtOpen&&!campaignOpen&&!adventurePanel&&
    tool==="select"&&!roadMode&&!urbanMode&&!lookingForSite&&!editorOpen&&!catalogOpen;
  const view = rawArt && viewArt(rawArt,daylight);
  const art = view && (ambientEnabled ? withTurningMills(view) : view);
  const paintedScene=useMemo(()=>campaign25D&&!shared&&art?paintedCampaign(pieces,roads,places,architecture,art,layout.valleySeed,auditEagerCourts,layout.urbanStreets,auditOriginalFields,auditOriginalFrontage,auditOriginalDistricts,auditOriginalArrivals):null,
    [pieces,roads,places,architecture,art,layout.valleySeed,layout.urbanStreets]);
  const paintedVisit=useMemo(()=>campaign25D&&art&&visit?.valleySeed?.version===3?
    paintedCampaign(visit.pieces,visit.roads,visit.places,{preferences:{}},art,visit.valleySeed):null,[art,visit]);
  const refreshPanorama=useRef<(()=>void)|null>(null);
  const requestRegionalArt=useMemo(()=>artisan?regionalPalette(artisan,()=>{
    regionalRevision.current++;
    refreshPanorama.current?.();
    queuePaint();
  },renderAudit?sample=>{
    if(renderAudit.regionalSprites.length>=512)renderAudit.regionalSprites.splice(0,128);
    renderAudit.regionalSprites.push(sample);
  }:undefined,art&&!auditEagerSpriteMasks?spriteBoundsByUrl(art):undefined):null,[artisan,art]);
  useEffect(()=>{
    if(!renderAudit || !art) return;
    renderAudit.stats=()=>({ambient:ambientEnabled,dpr:devicePixelRatio,regions:(paintedVisit??paintedScene)?.regionalStats?.(),
      spriteMasks:artisan?spriteCacheStats(artisan):undefined,...rendererStats(art)});
    return ()=>{renderAudit.stats=undefined;};
  },[art,artisan,ambientEnabled,paintedScene,paintedVisit]);
  const soundTowns=useMemo(()=>(visit?.places??places).map(city=>({
    point:project(city.wall.x,city.wall.y), reach:city.wall.radius*39+100,
    activity:city.development==="Cidade"?.85:.42,
  })),[places,visit]);
  const rotors = useMemo(() => art && ambientEnabled ? windmillRotors(visit?.pieces ?? pieces, art) : [],
    [art, ambientEnabled, pieces, visit]);
  useEffect(() => {
    if (ascensionOpen || !ambientCanvas.current || !art) return;
    const visiblePieces = visit?.pieces ?? pieces;
    const isObscured=(point:Cell)=>{
      if(!cityActivity)return withValleyGeography(visit?visit.valleySeed:layout.valleySeed,()=>spriteObscures(point,visiblePieces,art));
      const camera=getCamera();
      const hit=selectSprite(artisanStamps.current,{
        x:size.width/2+(point.x-camera.x)*camera.zoom,y:size.height/2+(point.y-camera.y)*camera.zoom,
      });
      return Boolean(hit&&!isBridgeKind(hit.kind as Kind));
    };
    return valleyAmbient(ambientCanvas.current, visiblePieces, visit?.roads ?? roads, visitAnchors ?? anchors,
      visit?.places ?? places, getCamera, () => performance.now() - cameraMovedAt.current < 220,
      isObscured,cityActivity?{chimneys:[],flags:[],groves:[]}:ambientScenery(visiblePieces, art),
      undefined,visit?visit.valleySeed:layout.valleySeed,cityActivity?{streets:layout.urbanStreets??[]}:undefined);
  }, [art, pieces, roads, anchors, places, visit, visitAnchors, ascensionOpen, cityActivity, layout.urbanStreets, size]);
  const [artFailed, setArtFailed] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const firstMapPaint = useRef(false);
  const pointers = useRef(new Map<number, Cell>());
  const gestureRect = useRef<DOMRect>();
  const draftDrag = useRef<{ pointerId: number; origin: PlacementCell; offset: Cell; latest: PlacementCell } | null>(null);
  const pieceDrag=useRef<{pointerId:number;piece:Piece;start:Cell;latest:Piece}|null>(null);
  const [piecePreview,setPiecePreview]=useState<{origin:Piece;next:Piece}|null>(null);
  const wallVisibility = useRef(1);
  const gesture = useRef({ start: { x: 0, y: 0 }, dragged: false });
  const { width, height } = size;
  const capitalView = isUrbanProof ? {x:245,y:28*HALF_HEIGHT,zoom:Math.min(width/1950,height/900,.74)} : isLandscapeProof&&isLiveShowcase ? {x:235,y:510,zoom:Math.min(width/2164,height/1000,.62)} : maximumCapitalView(width,height);
  const openingCamera=focus(places[0].center,Math.max(.29,Math.min(.82,width/1400,height/950)));
  const cameraBase=largo?focus(largoCenter,Math.max(.65,Math.min(1.75,width/890,height/510))):
    (isTerritoryStudy&&!isLandscapeProof?null:capitalView)??(campaign&&!isLaboratory
    ? playtest==="imperial"?{...openingCamera,y:openingCamera.y-74}:openingCamera
    : centerCamera(width,height));
  const selectedEconomy=selectedCity&&economy.find(item=>item.city.id===selectedCity.id);
  const network=useMemo(()=>campaign?cityNetwork(campaign,economy):undefined,[campaign,economy]);
  const agenda=useMemo(()=>campaign?mandateProposals(campaign,realm,economy,true,true):[],[campaign,realm,economy]);
  const proposals=useMemo(()=>campaign?agenda.filter(p=>!proposalStatus(campaign,p)):[],[campaign,agenda]);
  const seats=useMemo(()=>campaign?councilSeats(campaign,realm,economy,agenda):[],[campaign,realm,economy,agenda]);
  const cityLinks=selectedCity&&network?network.ties.filter(tie=>tie.from.id===selectedCity.id||tie.to.id===selectedCity.id):[];
  const latestDecision=selectedCity&&campaign?.decisions.slice().reverse().find(event=>event.cityId===selectedCity.id&&event.governor===council[selectedCity.id]?.governor);
  const castle = pieces.find(piece => piece.kind === "citadel");
  const current = selected && pieces.find(piece => !isSurface(piece)&&key(piece) === key(selected));
  const paintedSelection=current&&activeArtisan
    ? current.luxury?current:applyCityArchitecture(current,architecture,places)
    : undefined;
  const selectedSprites=paintedSelection?campaignSpriteSet(paintedSelection):undefined;
  const editing = tool !== "select" && !quiet;
  const placement = tool === "move" ? pieces.filter(piece => piece !== current) : pieces;
  function newBuilding(kind:Kind,cell:PlacementCell,facing:Piece["facing"]=0,turn?:QuarterTurn){
    return applyCityArchitecture({...cell,kind,facing,stage:canTurn(kind)?"rustic":undefined,
      ...(activeArtisan&&!cooperation.active&&isBridgeKind(kind)?{adaptive:true}:{}),
      ...(turn!==undefined?{turn}:{})},architecture,places);
  }
  const candidate = (cell: PlacementCell): Piece | null => {
    if (tool === "select") return null;
    if (tool === "move") return current ? { ...current, ...cell, ...(isUrbanProof||isGameplay?{natural:undefined}:{}), facing:draftFacing??current.facing,
      ...(activeArtisan&&!cooperation.active&&canPlaceFreely(current.kind)?{offset:cell.offset}:{}),
      ...(draftTurn!==null?{turn:draftTurn}:{}) } : null;
    return newBuilding(tool,cell,draftFacing??0,draftTurn??undefined);
  };
  function placementPoint(at:Cell,camera:Camera):PlacementCell {
    const cell=tileAt(at,camera,width,height);
    const kind=tool==="move"?current?.kind:tool;
    if(!activeArtisan||cooperation.active||!kind||kind==="select"||!canPlaceFreely(kind))return cell;
    const ground=mapPoint(at,camera,width,height);
    const facing=draftFacing??(tool==="move"?current?.facing:0)??0;
    const size=inValley(()=>footprint({...cell,kind,facing}));
    return canonicalPlacement({x:ground.x-size.x*.5,y:ground.y-size.y*.5},fineSnap);
  }

  useEffect(() => {
    let active = true;
    void loadArt(()=>{if(active){queuePaint();if(shared)refreshPanorama.current?.();}})
      .then(value => { if (active) setArt(value); }, () => { if (active) setArtFailed(true); });
    return () => { active = false; };
  }, []);
  useEffect(()=>{
    if(!campaign25D||shared)return;
    let active=true;
    void loadPalette(["house","townhouse","tavern","tree","conifers","flowers","shrub","rock"]).then(value=>{
      if(active)setArtisan(value);
    },()=>{if(active)setArtFailed(true);});
    return ()=>{active=false;};
  },[]);

  useEffect(() => {
    try {
      if(preferenceKey)localStorage.setItem(preferenceKey,JSON.stringify({identity:soloLayout.identity,architecture:soloLayout.architecture}));
      else localStorage.setItem(SAVE_KEY, JSON.stringify(campaign25D?soloLayout:cloudLayout));
      setSaveUnavailable(false);
    } catch {
      setSaveUnavailable(true);
    }
  }, [soloLayout]);

  useEffect(() => {
    if (!isGameplay||shared) return;
    function sync(returning: boolean) {
      const now=Date.now();
      setLayout(old=>old.campaign ? {...old,campaign:settleCampaign(old.campaign,realmOf(old),now,returning)} : old);
    }
    const timer=window.setInterval(()=>{ if(!document.hidden) sync(false); },30000);
    const visibility=()=>sync(!document.hidden);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);};
  },[]);

  useEffect(() => {
    const node = canvas.current!;
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({width,height});
    });
    resize.observe(node);
    return () => resize.disconnect();
  }, []);

  useLayoutEffect(() => {
    defaultCamera.current=cameraBase;
    const node = canvas.current;
    const ctx = node?.getContext("2d",{alpha:campaign3D});
    if (ascensionOpen || !node || !ctx || width <= 1 || height <= 1 || !art || (campaign25D&&!shared&&!artisan&&!artFailed)) return;
    const point = touchPreview ?? (guidedRealm&&catalogOpen?null:hover);
    const piece = piecePreview?.next??(editing && point ? candidate(point) : null);
    const preview = piece ? { piece, valid: !inValley(()=>validateBuilding(piece,piecePreview?.origin)) } : null;
    const showLimits = !quiet && (territoryOverlay || limits || editing || Boolean(urbanMode));
    const managing = !quiet && !roadMode && (Boolean(urbanMode) || editing || catalogOpen || limits || Boolean(current || selectedCity || architectureCity));
    const target = managing ? 0 : 1;
    const previous = wallVisibility.current;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 210 * Math.abs(previous - target);
    const start = performance.now();
    let warmTimer:number|undefined;
    let warmedCamera:Camera|undefined;
    paintScene.current=(now:number)=>{
      const camera=getCamera();
      function placeMarker(marker:HTMLButtonElement|null,cell:Cell|undefined,offset:number) {
        if(!marker||!cell)return;
        const point=project(cell.x+.5,cell.y+.5);
        const x=width/2+(point.x-camera.x)*camera.zoom, y=height/2+(point.y-camera.y)*camera.zoom-offset;
        marker.style.visibility=x>=0&&x<width&&y>=0&&y<height?"visible":"hidden";
        marker.style.transform="translate3d("+x+"px,"+y+"px,0) translate(-50%,-50%)";
      }
      for(const [mission,marker] of ruinMarkers.current)placeMarker(marker,expeditionSite(mission),0);
      for(const item of exhibitions)placeMarker(exhibitMarkers.current.get(item.city.id)??null,item.piece,22);
      const lights=lightLayer.current?.children;
      if(lights) for(const [index,point] of riverLights.entries()) {
        const light=lights[index] as HTMLElement;
        light.style.transform="translate3d("+(width/2+(point.x-camera.x)*camera.zoom)+"px,"+
          (height/2+(point.y-camera.y)*camera.zoom)+"px,0)";
      }
      for(const city of visit?.places??places) {
        const label=cityLabels.current.get(city.id);
        if(!label) continue;
        const mark=project(city.labelAt.x+.5,city.labelAt.y+.5);
        const left=width/2+(mark.x-camera.x)*camera.zoom;
        const top=height/2+(mark.y-camera.y)*camera.zoom+(shared&&camera.zoom<.18?22:-72*camera.zoom);
        const heroView=capitalView&&city.id==="capital"&&camera.x===capitalView.x&&camera.y===capitalView.y;
        const visible=!heroView&&camera.zoom<=.82&&left>=48&&left<=width-48&&top>=58&&top<=height-60;
        label.style.display=visible?"":"none";
        if(visible) label.style.transform="translate3d("+left+"px,"+top+"px,0) translate(-50%,-50%)";
      }
      for(const {city,slot} of neighbors){
        const label=sharedMarkers.current.get(slot+"|"+city.id);
        if(!label)continue;
        const mark=project(city.center.x,city.center.y);
        const x=width/2+(mark.x-camera.x)*camera.zoom;
        const y=height/2+(mark.y-camera.y)*camera.zoom+(camera.zoom<.18?22:Math.min(51,camera.zoom*75));
        const visible=(city.id==="capital"||camera.zoom>.18)&&camera.zoom<=1.15&&x>=45&&y>=60&&x<=width-45&&y<=height-75;
        label.style.display=visible?"":"none";
        if(visible)label.style.transform="translate3d("+x+"px,"+y+"px,0) translate(-50%,-50%)";
      }
      const progress = duration ? Math.min(1, (now-start)/duration) : 1;
      wallVisibility.current = previous+(target-previous)*progress;
      const frameStart=performance.now();
      const moving=frameStart-cameraMovedAt.current<160;
      const zooming=frameStart-cameraZoomedAt.current<160;
      const normal=Math.min(window.devicePixelRatio||1,campaign25D||Capacitor.isNativePlatform()?1.25:2);
      const motion=Math.min(normal,Math.max(1,Math.sqrt(1350000/(width*height))));
      if (!moving) {
        motionRaster.current=0;
        heavyMotionFrames.current=0;
      } else {
        heavyMotionFrames.current=lastDrawMs.current>30 ? heavyMotionFrames.current+1 : Math.max(0,heavyMotionFrames.current-1);
        if (heavyMotionFrames.current>=3) {
          const fit=Math.max(.85,Math.sqrt(1000000/(width*height)));
          motionRaster.current=Math.min(motionRaster.current||normal,motion,fit);
        } else if (motion<normal&&lastDrawMs.current>24&&!motionRaster.current) {
          motionRaster.current=motion;
        }
      }
      const painted=activeArtisan||Boolean(paintedVisit);
      const wideRaster=width*height*normal*normal>650000;
      const motionPaint=painted&&moving&&wideRaster&&!auditFullMotionPaint;
      // Keep the interaction raster bounded on large displays. CSS positions stay in device-independent pixels.
      const limitRaster=(painted||Boolean(visitingDestination.current))&&moving&&
        !(diagnosticMode&&campaignQuery.get("raster")==="original");
      const reduceWideRaster=wideRaster&&!auditPreviousRasterBudget;
      const targetMotionPixels=reduceWideRaster?450000:650000;
      const minimumMotionScale=reduceWideRaster ? .55 : .65;
      const motionLimit=limitRaster?Math.max(minimumMotionScale,Math.sqrt(targetMotionPixels/(width*height))):normal;
      const resolution=Math.min(motionRaster.current||normal,motionLimit);
      const pixelWidth=Math.max(1,Math.round(width*resolution));
      const pixelHeight=Math.max(1,Math.round(height*resolution));
      if(activeArtisan||paintedVisit){
        const inputs=[paintedVisit??paintedScene,regionalRevision.current,camera.x,camera.y,camera.zoom,width,height,pixelWidth,pixelHeight,motionPaint,
          quiet,showLimits,site,siteError,limits,current,tool,draftFacing,draftTurn,point,piecePreview,preview?.valid,buildOriginId,trayResult,currentReceipt,roadMode,roadDraft,draftError,
          urbanSelection,draftBridge,urbanPlan?.error,layout.urbanStreets,suggesting,startGate,roadPoint,neighborhoodPieces];
        if(artisanFrame.current.length===inputs.length&&inputs.every((value,index)=>Object.is(value,artisanFrame.current[index])))return;
        artisanFrame.current=inputs;
      }else artisanFrame.current=[];
      if(node.width!==pixelWidth) node.width=pixelWidth;
      if(node.height!==pixelHeight) node.height=pixelHeight;
      ctx.setTransform(node.width/width,0,0,node.height/height,0,0);
      if(campaign3D&&map3DEngine&&!visit){
        const frame=map3D.current?.contentWindow as CampaignViewport|null;
        const stamp=[camera.x,camera.y,camera.zoom,height].join("/");
        if(frame?.kwCampaignCamera && lastMap3DCamera.current!==stamp){
          lastMap3DCamera.current=stamp;
          frame.kwCampaignView=camera;
          const across=camera.x/HALF_WIDTH, down=camera.y/HALF_HEIGHT;
          frame.kwCampaignCamera((down+across)/2,(down-across)/2,camera.zoom,height);
        }
      }
      const scene=paintedVisit??(activeArtisan?paintedScene:null);
      const layers: RenderSample["layers"] = diagnosticMode ? {} : undefined;
      if(artisan&&scene){
        const sceneStart=layers?performance.now():0;
        const paintedView={...camera,width,height,moving:motionPaint};
        let visible=scene.visible(paintedView);
        if(piecePreview&&!visit){
          const origin=visible.find(item=>item.lot&&key(item.lot)===key(piecePreview.origin)&&item.kind===piecePreview.origin.kind);
          if(origin){
            visible=visible.map(item=>item===origin?{...item,opacity:.28}:item);
            visible.push({...origin,x:piecePreview.next.x+(piecePreview.next.offset?.x??0),
              y:piecePreview.next.y+(piecePreview.next.offset?.y??0),opacity:.76});
          }
        }
        const target=visit?undefined:preview?.piece;
        const size=target&&inValley(()=>footprint(target));
        const editingFocus=!quiet&&target&&size?{x:target.x+size.x*.5+(target.offset?.x??0),y:target.y+size.y*.5+(target.offset?.y??0)}:undefined;
        if(target&&size&&editingFocus&&!piecePreview&&!isRoad(target.kind)){
          if(tool==="move"&&current)visible=visible.map(item=>item.lot&&key(item.lot)===key(current)&&item.kind===current.kind?{...item,opacity:.25}:item);
          visible.push({...paintedPiece(target,size,art),opacity:preview?.valid ? .87 : .48,scenery:true});
        }
        if(draftBridge&&!visit){
          const dimensions=inValley(()=>footprint(draftBridge));
          visible.push({...paintedPiece(draftBridge,dimensions,art),opacity:.72,scenery:true});
        }
        if(!quiet&&!visit&&urbanMode&&urbanOperation==="paint"&&urbanSelection.length){
          const clearing=new Set(urbanSelection.map(key));
          visible=visible.map(item=>item.natural&&["tree","conifers","shrub","flowers"].includes(item.kind)&&
            clearing.has(key({x:Math.floor(item.x),y:Math.floor(item.y)}))?{...item,opacity:.2}:item);
        }
        const requestStart=layers?performance.now():0;
        if(layers)layers.scene=requestStart-sceneStart;
        requestRegionalArt?.(visible,paintedView);
        if(layers)layers.request=performance.now()-requestStart;
        artisanStamps.current=paintArtisan(ctx,paintedView,scene.world,visible,[],artisan,visit?[]:layout.urbanStreets,editingFocus,scene.roads,true,scene.visibleCourts,
          layers?(name,ms)=>{layers[name]=ms;}:undefined,auditCacheVerges,auditRectangularEarth,
          editing&&guidedRealm&&!visit?()=>{
            const bounds=(places.find(city=>city.id===buildOriginId)??(current&&placementCity(current)))?.bounds;
            if(!bounds)return;
            ctx.save();
            ctx.beginPath();
            const pointAt=(x:number,y:number)=>{
              const p=project(x,y);
              return {x:width/2+(p.x-camera.x)*camera.zoom,y:height/2+(p.y-camera.y)*camera.zoom};
            };
            for(let x=bounds.min.x;x<=bounds.max.x;x++)for(let y=bounds.min.y;y<=bounds.max.y;y++){
              if(!contains(bounds,{x,y}))continue;
              const top=pointAt(x,y),left=pointAt(x,y+1),right=pointAt(x+1,y);
              ctx.moveTo(left.x,left.y);ctx.lineTo(top.x,top.y);ctx.lineTo(right.x,right.y);
              const bottom=pointAt(x+1,y+1);
              if(!contains(bounds,{x:x+1,y})){ctx.lineTo(bottom.x,bottom.y);}
              if(!contains(bounds,{x,y:y+1})){ctx.moveTo(bottom.x,bottom.y);ctx.lineTo(left.x,left.y);}
            }
            ctx.strokeStyle="#ffedb770";ctx.lineWidth=.85;ctx.stroke();ctx.restore();
          }:undefined);
        if(scene.warmNeighbor&&!auditDisableRegionalWarmup&&!moving&&camera!==warmedCamera&&warmTimer===undefined){
          warmTimer=window.setTimeout(()=>{
            warmTimer=undefined;
            if(getCamera()!==camera||pointers.current.size||document.hidden)return;
            warmedCamera=camera;
            scene.warmNeighbor?.(paintedView);
          },280);
        }
      }
      if(activeMap3D||activeArtisan){
        if(activeMap3D)ctx.clearRect(0,0,width,height);
        const mark=(cell:Cell, color:string,offset?:Cell)=>{
          ctx.fillStyle=color;
          ctx.beginPath();
          for(const [dx,dy] of [[0,0],[1,0],[1,1],[0,1]]){
            const at=project(cell.x+dx+(offset?.x??0),cell.y+dy+(offset?.y??0));
            ctx.lineTo(width/2+(at.x-camera.x)*camera.zoom,height/2+(at.y-camera.y)*camera.zoom);
          }
          ctx.closePath();
          ctx.fill();
        };
        const outline=(points:Cell[],color:string,closed=false,emphasized=false)=>{
          if(!points.length)return;
          ctx.save();
          ctx.beginPath();
          for(const cell of points){
            const at=project(cell.x,cell.y);
            ctx.lineTo(width/2+(at.x-camera.x)*camera.zoom,height/2+(at.y-camera.y)*camera.zoom);
          }
          if(closed)ctx.closePath();
          ctx.lineWidth=closed?1.5:4;
          ctx.setLineDash(closed?[5,5]:[]);
          if(emphasized){
            ctx.lineWidth=4;
            ctx.strokeStyle="#30271fe0";
            ctx.stroke();
            ctx.lineWidth=2;
          }
          ctx.strokeStyle=color;
          ctx.stroke();
          ctx.restore();
        };
        if(!quiet){
          if(showLimits) for(const city of places)
            outline(boundaryPoints(city.wall),territoryOverlay?"#ffe2a0":"#ead294b9",true,territoryOverlay);
          if(lookingForSite&&survey==="done")for(const {cell} of suggestedSites){
            if(site?.x!==cell.x||site?.y!==cell.y)
              outline(boundaryPoints({...cell,radius:fullCityRadius}),"#d3ecc690",true);
          }
          if(site&&limits)outline(boundaryPoints(site),siteError?"#e98272":"#d3e9a6",true);
          if(roadMode){
            if(roadDraft)outline(inValley(()=>sampleRoad(roadDraft.points,draftAnchors)),draftError?"#ec967d":"#f4de9d");
            if(activeArtisan&&!visit){
              const pin=(point:Cell,color:string,radius:number)=>{
                const at=project(point.x,point.y);
                ctx.beginPath();
                ctx.arc(width/2+(at.x-camera.x)*camera.zoom,height/2+(at.y-camera.y)*camera.zoom,radius,0,Math.PI*2);
                ctx.fillStyle=color;
                ctx.fill();
                ctx.lineWidth=1.5;
                ctx.strokeStyle="#5d4c34";
                ctx.stroke();
              };
              for(const at of draftAnchors){
                if(suggesting&&!at.gate)continue;
                pin(at,at===startGate?"#fff1b2":at.bridge?"#a4d7d6":"#e8ce93",at===startGate?7:5);
              }
              if(roadDraft)resolveRoadPoints(roadDraft.points,draftAnchors).forEach((at,index)=>
                pin(at,index===roadPoint?"#fff1b2":"#d3b883",index===roadPoint?7:5));
            }
          }
          const selectionMark=(piece:Piece,color:string)=>{
            if(activeArtisan){
              const size=inValley(()=>footprint(piece));
              for(let x=0;x<size.x;x++)for(let y=0;y<size.y;y++){
                mark({x:piece.x+x,y:piece.y+y},color,piece.offset);
              }
            }else inValley(()=>cellsOf(piece)).forEach(cell=>mark(cell,color));
          };
          if(current)selectionMark(current,"#ffe79570");
          if(preview)selectionMark(preview.piece,trayOpen?
            (preview.valid?"#d0edab1c":"#e977616c"):(preview.valid?"#d0edab90":"#e977619a"));
          for(const piece of neighborhoodPieces??[]){
            const size=inValley(()=>footprint(piece));
            const x=piece.x+(piece.offset?.x??0),y=piece.y+(piece.offset?.y??0);
            outline([{x,y},{x:x+size.x,y},{x:x+size.x,y:y+size.y},{x,y:y+size.y}],"#ffe7a8bb",true);
          }
        }
      }
      const sceneSeed=visit?visit.valleySeed:layout.valleySeed;
      const worldScene=shared&&sceneFor?sceneFor(camera,width,height,shared,pieces,places,neighbors,editing||showLimits,visitingDestination.current):undefined;
      if(!activeMap3D&&!(artisan&&scene))withValleyGeography(sceneSeed,()=>drawValley(ctx, width, height, camera, art, worldScene?.pieces??visit?.pieces??pieces, quiet||visit ? null : current || null, visit?null:preview,
        editing, showLimits, boundaryOpacity(camera.zoom, false)*wallVisibility.current,
        !quiet && settled && now-settled.started<settled.duration ? {
          cell:settled.cell, color:settled.color, progress:Math.max(0,(now-settled.started)/settled.duration),
        } : null, {
          routes:worldScene?[]:visit?.roads??roads,anchors:visitAnchors??draftAnchors,active:roadMode&&!quiet&&!visit,
          draft:roadMode&&!quiet?roadDraft:null,selected:roadSelected,point:roadPoint,invalid:Boolean(draftError),
        }, !quiet&&limits&&site&&!visit ? {circle:site,valid:!siteError} : null,worldScene?.places??visit?.places??places,
        {zoomTerrain:zooming,zoomObjects:zooming,scenerySeed:sceneSeed?.seed,geographyVersion:sceneSeed?.version,...worldScene?.options,
          groundCache:!firstMapPaint.current&&Capacitor.isNativePlatform()?false:undefined,
          measure:layers ? (name,duration)=>{layers[name]=duration;} : undefined}));
      if(catalogOpen&&guidedRealm&&!quiet&&!visit){
        const marker=preview?.piece??(trayResult&&currentReceipt?.piece);
        if(marker){
          const size=inValley(()=>footprint(marker));
          const x=marker.x+(marker.offset?.x??0),y=marker.y+(marker.offset?.y??0);
          ctx.save();
          ctx.beginPath();
          for(const [a,b] of [[0,0],[size.x,0],[size.x,size.y],[0,size.y]]){
            const at=project(x+a,y+b);
            ctx.lineTo(width/2+(at.x-camera.x)*camera.zoom,height/2+(at.y-camera.y)*camera.zoom);
          }
          ctx.closePath();
          ctx.lineJoin="round";ctx.strokeStyle="#13281eb0";ctx.lineWidth=4;ctx.stroke();
          ctx.lineWidth=2;ctx.strokeStyle=preview?(preview.valid?"#d9ff98":"#ff8872"):"#ffdb81";ctx.stroke();
          ctx.restore();
        }
      }
      if (!firstMapPaint.current) {
        firstMapPaint.current = true;
        setMapReady(true);
      }
      if(!quiet&&!visit&&(urbanSelection.length||draftBridge)){
        ctx.save();
        ctx.fillStyle=urbanPlan?.error?"#b63a326b":"#f6c86a88";
        if(curvedStreet&&urbanCurve.length>1)ctx.fill(streetOutline(urbanCurve,{...camera,width,height}));
        const highlighted=[...(curvedStreet?[]:urbanSelection),...(draftBridge?inValley(()=>cellsOf(draftBridge)):[])];
        for(const cell of highlighted){
          const at=(x:number,y:number)=>{const p=project(x,y);return {x:width/2+(p.x-camera.x)*camera.zoom,y:height/2+(p.y-camera.y)*camera.zoom};};
          const points=[at(cell.x,cell.y),at(cell.x+1,cell.y),at(cell.x+1,cell.y+1),at(cell.x,cell.y+1)];
          ctx.beginPath();
          points.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
          ctx.closePath();ctx.fill();
        }
        ctx.restore();
      }
      if (rotorLayer.current) {
        rotorLayer.current.dataset.moving = String(moving);
        const texturePool = art.grass?.pool;
        rotors.forEach((rotor,index) => {
          const node = rotorLayer.current?.children[index] as HTMLElement | undefined;
          if (!node) return;
          const x = width/2 + (rotor.x-camera.x)*camera.zoom, y = height/2 + (rotor.y-camera.y)*camera.zoom;
          const size = rotor.size*camera.zoom;
          const loaded = texturePool?.peek(rotor.towerArt) || (rotor.towerLod && texturePool?.peek(rotor.towerLod));
          node.hidden = !loaded || x+size<0 || x-size>width || y+size<0 || y-size>height;
          if (!node.hidden) node.style.transform = `translate3d(${x}px,${y}px,0) scale(${size/100}) skewY(12deg) scaleX(.79) translate(-50%,-50%)`;
        });
      }
      lastDrawMs.current=performance.now()-frameStart;
      if(renderAudit) {
        if(diagnosticMode&&renderAudit.frames.length>=4096)renderAudit.frames.splice(0,1024);
        renderAudit.frames.push({at:now,duration:lastDrawMs.current,width:node.width,height:node.height,zooming,layers});
      }
      if(!renderAudit && identity.sound) {
        const riverDistance=Math.min(...audibleRiver.map(point=>Math.hypot(point.x-camera.x,point.y-camera.y)));
        const town=soundTowns.reduce((closest,{point,reach,activity})=>Math.max(closest,
          (1-Math.hypot(point.x-camera.x,point.y-camera.y)/reach)*activity),0);
        sound.setHabitat({zoom:camera.zoom,water:Math.max(0,1-riverDistance/420),town,quiet});
      }
      if(!activeArtisan&&(progress<1||(!quiet&&settled&&now-settled.started<settled.duration))) queuePaint();
    };
    queuePaint();
    return ()=>{
      window.clearTimeout(warmTimer);
      paintScene.current=null;
      cancelAnimationFrame(paintFrame.current);
      paintFrame.current=0;
    };
  });

  useEffect(() => {
    const node = canvas.current!;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      cancelFlight();
      const rect = node.getBoundingClientRect();
      const point = { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
      setCamera(current => {
        const zoom = boundZoom(current.zoom * Math.exp(-event.deltaY * 0.002));
        const delta = 1 / current.zoom - 1 / zoom;
        return { x: current.x + point.x * delta, y: current.y + point.y * delta, zoom };
      });
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);

  const localPoint = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = gestureRect.current ?? event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  function cancelDraftDrag(pointerId?: number) {
    if(pieceDrag.current&&(pointerId===undefined||pieceDrag.current.pointerId===pointerId)){
      pieceDrag.current=null;
      setPiecePreview(null);
    }
    const draft = draftDrag.current;
    if (!draft || (pointerId !== undefined && draft.pointerId !== pointerId)) return;
    draftDrag.current = null;
    setTouchPreview(draft.origin);
  }

  function releasePointer(pointerId: number) {
    const tracked = pointers.current.delete(pointerId);
    if (!pointers.current.size) gestureRect.current = undefined;
    return tracked;
  }

  function urbanPointer(at:Cell,camera:Camera){
    return curvedStreet?canonicalPlacement(mapPoint(at,camera,width,height),fineSnap):tileAt(at,camera,width,height);
  }

  function cancelUrbanGesture(){
    const stroke=streetGesture.current;
    if(!stroke)return;
    streetGesture.current=null;
    setUrbanPoints(stroke.before);
  }

  function pickArtisanPiece(at:Cell,camera:Camera){
    const hit=artisanGroundPick?undefined:selectSprite(artisanStamps.current,at)?.lot;
    const point=mapPoint(at,camera,width,height);
    return pickable.find(item=>{
      if(item.natural||isSurface(item))return false;
      if(hit)return key(item)===key(hit);
      const size=inValley(()=>footprint(item)),x=item.x+(item.offset?.x??0),y=item.y+(item.offset?.y??0);
      return point.x>=x&&point.x<x+size.x&&point.y>=y&&point.y<y+size.y;
    });
  }

  function handleDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    cancelFlight();
    if (!pointers.current.size) gestureRect.current = event.currentTarget.getBoundingClientRect();
    const point = localPoint(event);
    if(hover) setHover(null);
    if (!pointers.current.size) {
      gesture.current = { start: point, dragged: false };
      if(activeArtisan&&!guidedRealm&&!event.shiftKey&&!cooperation.active&&editorOpen&&tool==="select"&&!catalogOpen&&!limits&&!urbanMode&&!roadMode&&!quiet){
        const camera=getCamera();
        const item=pickArtisanPiece(point,camera);
        if(item&&canPlaceFreely(item.kind)){
          pieceDrag.current={pointerId:event.pointerId,piece:item,start:mapPoint(point,camera,width,height),latest:item};
        }
      }
      const draft = (guidedRealm||event.pointerType === "touch") && editing && touchPreview && candidate(touchPreview);
      if (draft && art && !visit) {
        const camera = getCamera();
        const tile = tileAt(point,camera,width,height);
        if (cellsOf(draft).some(lot => lot.x === tile.x && lot.y === tile.y) ||
          inValley(() => pieceAt(point,camera,width,height,[draft],art))) {
          const at = mapPoint(point,camera,width,height);
          const origin = { x: draft.x, y: draft.y, offset:draft.offset };
          draftDrag.current = { pointerId: event.pointerId, origin, latest: origin,
            offset: { x: at.x - origin.x, y: at.y - origin.y } };
        }
      }
      if(urbanMode&&(drawStreet||event.shiftKey)){
        const cell=urbanPointer(point,getCamera());
        if(allowed(cell))streetGesture.current={before:urbanPoints,points:[cell]};
      }
    }else cancelUrbanGesture();
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size > 1) {
      gesture.current.dragged = true;
      cancelDraftDrag();
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleMove(event: PointerEvent<HTMLCanvasElement>) {
    const point = localPoint(event);
    const previous = pointers.current.get(event.pointerId);
    if (!previous) {
      if(editing&&!trayOpen) {
        const next=placementPoint(point,getCamera());
        if(!hover||!samePlacement(hover,next))setHover(next);
      }
      return;
    }
    pointers.current.set(event.pointerId, point);
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    const held=pieceDrag.current;
    if(held?.pointerId===event.pointerId&&!other){
      if(!gesture.current.dragged&&distance(point,gesture.current.start)<=6)return;
      gesture.current.dragged=true;
      const ground=mapPoint(point,getCamera(),width,height);
      const next={...held.piece,offset:undefined,...canonicalPlacement({x:held.piece.x+(held.piece.offset?.x??0)+ground.x-held.start.x,
        y:held.piece.y+(held.piece.offset?.y??0)+ground.y-held.start.y},fineSnap)};
      held.latest=next;
      setPiecePreview({origin:held.piece,next});
      return;
    }
    const draft = draftDrag.current;
    if (draft?.pointerId === event.pointerId) {
      if (!gesture.current.dragged && distance(point,gesture.current.start) <= 6) return;
      gesture.current.dragged = true;
      const at = mapPoint(point,getCamera(),width,height);
      const x=at.x-draft.offset.x+(draft.origin.offset?.x??0);
      const y=at.y-draft.offset.y+(draft.origin.offset?.y??0);
      const kind=tool==="move"?current?.kind:tool;
      const free=activeArtisan&&!cooperation.active&&kind&&kind!=="select"&&canPlaceFreely(kind);
      const next:PlacementCell = free?canonicalPlacement({x,y},fineSnap):{x:Math.round(x),y:Math.round(y)};
      if (!samePlacement(next,draft.latest)) {
        draft.latest = next;
        setTouchPreview(next);
      }
      return;
    }
    if (other) {
      const before = midpoint(previous, other);
      const after = midpoint(point, other);
      const ratio = distance(point, other) / Math.max(1, distance(previous, other));
      setCamera(old => {
        const zoom = boundZoom(old.zoom * ratio);
        return {
          x: old.x + (before.x - width / 2) / old.zoom - (after.x - width / 2) / zoom,
          y: old.y + (before.y - height / 2) / old.zoom - (after.y - height / 2) / zoom,
          zoom,
        };
      });
    } else {
      if(streetGesture.current&&distance(point,gesture.current.start)>6){
        const drawing=streetGesture.current;
        const cell=urbanPointer(point,getCamera());
        const prior=drawing.points[drawing.points.length-1];
        if(allowed(cell)&&(curvedStreet?distance(cell,prior)>=.18:key(cell)!==key(prior))&&drawing.points.length<64){
          drawing.points=urbanMode==="surface"?[drawing.points[0],cell]:[...drawing.points,cell];
          setUrbanPoints(drawing.points);
        }
        return;
      }
      if (distance(point, gesture.current.start) > 6) gesture.current.dragged = true;
      if (!gesture.current.dragged) return;
      setCamera(old => {
        return { ...old, x: old.x - (point.x - previous.x) / old.zoom, y: old.y - (point.y - previous.y) / old.zoom };
      });
    }
  }

  function handleUp(event: PointerEvent<HTMLCanvasElement>) {
    const point = localPoint(event);
    const tracked = releasePointer(event.pointerId);
    if (visit) return;
    const held=pieceDrag.current;
    if(held?.pointerId===event.pointerId){
      pieceDrag.current=null;
      setPiecePreview(null);
      if(tracked&&gesture.current.dragged){
        if(key(held.piece)!==key(held.latest))movePiece(held.piece,held.latest);
        return;
      }
    }
    const draft = draftDrag.current;
    if (draft?.pointerId === event.pointerId) {
      draftDrag.current = null;
      if (tracked && gesture.current.dragged) {
        const piece = candidate(draft.latest);
        if (piece && !samePlacement(draft.latest,draft.origin)) {
          const error=buildingError(piece);
          if(!error&&canDropDraft&&document.elementFromPoint(event.clientX,event.clientY)===event.currentTarget)place(draft.latest);
          else feedback(error?"blocked":"place",draft.latest);
        }
        return;
      }
    }
    const drawing=streetGesture.current;
    streetGesture.current=null;
    if (!tracked || gesture.current.dragged || !art) return;
    if(quiet){if(campaign25D)setQuiet(false);return;}
    if(drawing&&drawing.points.length>1)return;
    const camera=getCamera();
    if (limits && lookingForSite) {
      const cell=tileAt(point,camera,width,height);
      setSite(shared||fullFoundation?{...cell,radius:fullCityRadius}:{x:cell.x+.5,y:cell.y+.5,
        radius:isGameplay?settlementRadius:cities[2].wall.radius});
      feedback("place",cell);
      return;
    }
    if (roadMode) {
      handleRoadClick(mapPoint(point,camera,width,height));
      return;
    }
    if(urbanMode){
      const cell=urbanPointer(point,camera);
      if(!allowed(cell))return;
      setUrbanPoints(old=>urbanMode==="surface"&&old.length>=2?[cell]:
        old.length<64&&key(old.at(-1)??{x:-1,y:-1})!==key(cell)?[...old,cell]:old);
      return;
    }
    if (tool === "select") {
      setCampaignOpen(false);
      setCourtOpen(false);
      setIdentityOpen(false);
      setCatalogOpen(false);
      setArchitectureCity(null);
      const touchSamples=event.pointerType==="touch"?[[0,0],[-6,0],[6,0],[0,-6],[0,6]]:[[0,0]];
      let piece:Piece|undefined;
      for(const [dx,dy] of touchSamples){
        const pointer={x:point.x+dx,y:point.y+dy};
        if(activeMap3D){
          const cell=tileAt(pointer,camera,width,height);
          const view=map3D.current?.contentWindow as CampaignViewport|null;
          view?.kwCampaignPick?.(pointer.x/width,pointer.y/height);
          const hit=view?.kwCampaignHit;
          if(hit){
            const [x,y,kind]=JSON.parse(hit);
            piece=pickable.find(candidate=>candidate.x===x&&candidate.y===y&&candidate.kind===kind&&!candidate.natural);
          }
          piece??=pickable.find(candidate=>!candidate.natural&&inValley(()=>cellsOf(candidate)).some(at=>key(at)===key(cell)));
        }else if(activeArtisan)piece=pickArtisanPiece(pointer,camera);
        else piece=inValley(()=>pieceAt(pointer,camera,width,height,pickable,art));
        if(piece)break;
      }
      setSelected(piece ?? null);
      if(piece && (!selected || key(piece)!==key(selected))) feedback("select",piece);
      setSelectedCity(piece || editorOpen ? null : cityAt(tileAt(point,camera,width,height),places) ?? null);
      setMessage("");
      return;
    }
    if(trayOpen){
      const built=activeArtisan?pickArtisanPiece(point,camera):
        inValley(()=>pieceAt(point,camera,width,height,pickable,art));
      if(built&&!built.natural&&buildingRule(built.kind)){
        setInspectedPiece(built);
        return;
      }
    }
    const cell = placementPoint(point,camera);
    if (guidedRealm||event.pointerType === "touch") {
      if(touchPreview&&samePlacement(touchPreview,cell))return;
      setTouchPreview(cell);
      if(catalogOpen){setTrayResult(undefined);setConstructionError("");}
      const draft=candidate(cell);
      if(draft) feedback(buildingError(draft)?"blocked":"place",cell);
      setMessage("");
      return;
    }
    place(cell);
  }

  function toggleRoadMode() {
    if(shared){const open=!roadMode;choose("select");setRoadMode(open);return;}
    setCampaignOpen(false);
    choose("select");
    setLimits(false);
    setRoadMode(!roadMode);
  }

  function handleRoadClick(point: Cell) {
    if(shared){
      if(roadDraft&&roadDraft.points.length<32&&allowed(point)){
        setRoadDraft({...roadDraft,points:[...roadDraft.points.slice(0,-1),point,roadDraft.points.at(-1)!]});
        return;
      }
      const candidates=roads.flatMap(road=>road.points.map(pos=>({...pos,id:road.id})));
      const selected=nearestRoadPoint(point,candidates,2) as (RoadPoint&{id:string})|undefined;
      setRoadSelected(selected?.id??null);
      return;
    }
    setRoadAlert("");
    if(suggesting){
      const gate=nearestRoadPoint(point,anchors.filter(anchor=>anchor.gate),1.6/Math.max(.65,getCamera().zoom));
      if(gate)chooseGate(gate);
      else setRoadAlert("Toque num portão ou escolha na lista.");
      return;
    }
    const tolerance = .60 / Math.max(.65,getCamera().zoom);
    if (!roadDraft) {
      const positions = roads.flatMap(road => sampleRoad(road.points,anchors).map(pos=>({ ...pos, id:road.id })));
      const found = nearestRoadPoint(point,positions,tolerance) as (RoadPoint & {id:string}) | undefined;
      setRoadSelected(found?.id ?? null);
      return;
    }
    const matches = roads.filter(r=>r.id!==roadDraft.id).flatMap(road=>resolveRoadPoints(road.points,anchors));
    const snap = nearestRoadPoint(point,draftAnchors,tolerance) ?? nearestRoadPoint(point,matches,tolerance) ??
      {x:Math.round(point.x*8)/8,y:Math.round(point.y*8)/8};
    if (!allowed(snap)) { setRoadAlert("Escolha um ponto dentro do vale."); return; }
    if (roadPoint !== null) {
      setRoadDraft({...roadDraft,points:roadDraft.points.map((p,i)=>i===roadPoint?snap:p)});
      setRoadPoint(null);
    } else if (!roadDraft.points.some(p=>samePoint(p,snap)||distanceTo(p,snap)<.14)) {
      if (roadDraft.points.length>=32) { setRoadAlert("Este trecho já tem 32 pontos."); return; }
      setRoadDraft({...roadDraft,points:[...roadDraft.points,snap]});
    }
  }

  function chooseGate(gate:RoadPoint) {
    if(!startGate){setStartGate(gate);setRoadAlert("");return;}
    if(startGate.gate===gate.gate){setStartGate(gate);return;}
    if(shared){
      setRoadDraft({id:crypto.randomUUID(),material:"earth",points:[startGate,gate]});
      setSuggesting(false);setStartGate(null);return;
    }
    const proposal=inValley(()=>planGateRoute(startGate,gate,places,pieces,crypto.randomUUID()));
    if(!proposal){setRoadAlert("Nenhum trajeto livre entre estes portões. Experimente outro acesso.");return;}
    setDraftBridge(proposal.bridge);
    setRoadDraft(proposal.road);
    setSuggesting(false);setStartGate(null);setRoadPoint(null);setRoadAlert("");
  }

  function applyUrbanEdit() {
    if(!urbanMode||!urbanPlan||urbanPlan.error||!campaign||!canPay(campaign.stock,urbanPlan.cost)||
      urbanOperation==="paint"&&!urbanUnlocked(urbanMaterial,campaign.rank))return;
    changeLayout(old=>{
      const points=curvedStreet&&urbanOperation==="paint"?joinUrbanStroke(urbanPoints,old.urbanStreets??[],old.pieces):urbanPoints;
      const coverage=curvedStreet?curveLots(points):urbanSelection;
      const plan=planUrbanEdit(urbanMode,urbanOperation,urbanMaterial,coverage,old.pieces,old.roads,realmOf(old).places);
      const paid=old.campaign&&!plan.error&&spend(old.campaign,plan.cost);
      if(!paid)return old;
      const stroke=curvedStreet&&urbanOperation==="paint"?
        urbanStroke(points,urbanMaterial,coverage,old.pieces,old.urbanStreets??[]):undefined;
      const urbanStreets=curvedStreet?reconcileUrbanStrokes(old.urbanStreets??[],plan.pieces,stroke):old.urbanStreets;
      return {...old,pieces:plan.pieces,urbanStreets,campaign:paid};
    },{type:"urban-edit",mode:urbanMode,operation:urbanOperation,material:urbanMaterial,points:urbanPoints},true);
    setUrbanPoints([]);
    feedback("build");
  }

  function undoMapEdit(){
    if(quickReceipt?.firstHouse&&(shared?!!shared.checkpoint?.mapUndo:soloLayout.editUndo?.pieces===quickReceipt.base)&&(crownContinuity||firstSteps==="city"))rememberFirstStep("house");
    setQuickReceipt(undefined);
    if(moment?.kind==="build")setMoment(null);
    const cooperativeUndo=cooperation.checkpoint?.mapUndo;
    if(cooperation.active){
      if(cooperativeUndo)cooperation.enqueue({type:"undo-map",id:cooperativeUndo.id});
      setSelected(null);setRemoved(null);setTouchPreview(null);setUrbanPoints([]);
      return;
    }
    changeLayout(old=>{
      const previous=old.editUndo,state=old.campaign;
      if(!previous||!state)return old;
      const refund=previous.refund;
      return {...old,pieces:previous.pieces,roads:previous.roads,urbanStreets:previous.urbanStreets,campaign:{...state,
        history:state.history===previous.afterHistory?previous.history??state.history:state.history,
        stock:{food:state.stock.food+refund.food,materials:state.stock.materials+refund.materials,gold:state.stock.gold+refund.gold}}};
    });
    setSelected(null);
    setRemoved(null);
    setTouchPreview(null);
    setUrbanPoints([]);
    setMessage("Última edição desfeita.");
  }

  function saveRoad() { inValley(commitRoad); }

  function commitRoad() {
    if (!roadDraft) return;
    if(shared){
      if(shared.enqueue({type:"road",road:roadDraft})){setRoadDraft(null);setRoadSelected(roadDraft.id);feedback("build");}
      return;
    }
    const invalid = roadError(roadDraft,roadPieces,draftAnchors,places);
    if (invalid) { setRoadAlert(invalid); return; }
    const original=roads.find(r=>r.id===roadDraft.id);
    const cost=routeCost(original?.material??"earth",roadDraft.material);
    if(campaign&&(!canPay(campaign.stock,cost)||(roadDraft.material!==original?.material&&
      luxuryOrder.indexOf(campaign.rank)<luxuryOrder.indexOf(roadUnlock[roadDraft.material])))) {
      setRoadAlert("Pavimento indisponível · "+costLabel(cost)+".");
      return;
    }
    if (!original && roads.length>=64) { setRoadAlert("A demonstração comporta até 64 trechos."); return; }
    let next=original ? roads.map(r=>r.id===original.id?roadDraft:r) : [...roads,roadDraft];
    if (original && original.points.length===roadDraft.points.length) {
      // Move any shared junction with the control point that owns it.
      next=next.map(r=>r.id===roadDraft.id?r:{...r,points:r.points.map(p=>{
        const i=original.points.findIndex(q=>samePoint(p,q));
        return i<0 ? p : roadDraft.points[i];
      })});
      if (next.some(r=>r.id!==roadDraft.id && roadError(r,pieces,anchors,places) &&
        !roadError(roads.find(old=>old.id===r.id)!,pieces,anchors,places))) {
        setRoadAlert("A mudança atravessa um obstáculo em um trecho ligado a esta junção.");
        return;
      }
    }
    changeLayout(old=>{
      if(old.pieces!==pieces||old.roads!==roads)return old;
      const paid=old.campaign?spend(old.campaign,cost):undefined;
      return old.campaign&&!paid?old:{...old,pieces:draftBridge?roadPieces:old.pieces,roads:next,campaign:paid};
    },draftBridge?{type:"road-bridge",bridge:draftBridge,road:roadDraft}:{type:"road",road:roadDraft},true);
    setRoadSelected(roadDraft.id);
    setRoadDraft(null);setDraftBridge(undefined);setRoadPoint(null);setRoadAlert("");
    feedback("build");
  }

  function changeRoadMaterial(material: RoadMaterial) {
    if (roadDraft) setRoadDraft({...roadDraft,material});
    else if (selectedRoad) {
      if(shared){shared.enqueue({type:"road",city:selectedRoad.id,material});return;}
      changeLayout(old=>{
        const current=old.roads.find(road=>road.id===selectedRoad.id);
        if(!current||current.material===material)return old;
        const cost=pavementCost(current.material,material);
        if(old.campaign&&luxuryOrder.indexOf(old.campaign.rank)<luxuryOrder.indexOf(roadUnlock[material]))return old;
        const paid=old.campaign?spend(old.campaign,cost):undefined;
        return old.campaign&&!paid?old:{...old,campaign:paid,roads:old.roads.map(r=>r.id===selectedRoad.id?{...r,material}:r)};
      },{type:"road",road:{...selectedRoad,material}});
      feedback("build");
    }
  }

  function wouldDisconnect(next:Piece[]) { return inValley(()=>disconnectsRoute(next)); }

  function disconnectsRoute(next: Piece[]) {
    if (shared||!roads.length) return false;
    const reanchored=roadAnchors(next,places);
    return roads.some(road=>!roadError(road,pieces,anchors,places) && Boolean(roadError(road,next,reanchored,places)));
  }

  function price(piece: Piece): Stock | undefined {
    if (!campaign) return undefined;
    const cost=buildingCosts[piece.kind];
    const luxury=luxuryCost(piece.luxury??"rustic");
    if(!cost)return;
    const total={food:cost.food,materials:cost.materials+luxury.materials,gold:cost.gold+luxury.gold};
    return guidedRealm?localPrice(total,piece.kind,placementCity(piece)?.specialty):total;
  }

  function placementLand(piece:Piece,source=placement){
    return isUrbanProof||isGameplay?clearNaturalGrowth(piece,source,places):source;
  }

  function buildingError(piece:Piece) { return inValley(()=>validateBuilding(piece)); }

  function validateBuilding(piece: Piece,moving:Piece|null=tool==="move"?current??null:null) {
    if(campaign&&!moving&&!buildingUnlocked(piece.kind,campaign.rank))return "Exige o patamar "+luxuryLevels[buildingRule(piece.kind)!.unlock]+".";
    if(trayOpen&&!moving&&buildOriginId&&canBuildQuickly(piece.kind)&&placementCity(piece)?.id!==buildOriginId)
      return "Escolha um lote em "+catalogCity.name+".";
    const land=placementLand(piece,moving?pieces.filter(prior=>prior!==moving):pieces);
    const quota=cityBuildingError(placementCity(piece),piece.kind,land);
    if(guidedRealm&&quota&&(!moving||placementCity(moving)?.id!==placementCity(piece)?.id))return quota;
    const error=(sharedRules?.placement??territoryError)(piece,land,places);
    if (error) return error;
    const cost=moving?undefined:price(piece);
    if (campaign&&cost&&!canPay(campaign.stock,cost)) return "Tesouro insuficiente · "+costLabel(cost)+".";
    const next=[...land,piece];
    if (!shared && isRoad(piece.kind) && !gridRoadVisible(piece,roadAnchors(next,places),places)) {
      return "Fora da cidade, use as estradas territoriais.";
    }
    return wouldDisconnect(next) ? "Esta mudança bloqueia ou desconecta uma estrada territorial." : "";
  }

  function movePiece(origin:Piece,piece:Piece){
    const reason=inValley(()=>validateBuilding(piece,origin));
    if(reason){feedback("blocked",piece);setMessage(reason);return;}
    const land=inValley(()=>placementLand(piece,pieces.filter(prior=>prior!==origin)));
    const next=isUrbanProof||isGameplay?[...land,piece]:pieces.map(prior=>prior===origin?piece:prior);
    if(!setPieces(next,undefined,undefined,{...origin,type:"move",to:piece,facing:piece.facing})){
      feedback("blocked",piece);return;
    }
    feedback("move",piece);
    setHover(null);
    setTouchPreview(null);
    setSelected(piece);
    setTool("select");
    setMessage(name[piece.kind]+" em nova posição.");
  }

  function place(cell: PlacementCell) {
    const piece = candidate(cell);
    if (!piece) return;
    if(tool==="move"&&current){movePiece(current,piece);return;}
    if(commitBuilding(piece)&&guidedRealm){
      setEditorOpen(false);
      choose("select");
      setMoment(null);
      setSelected(piece);
    }
  }

  function commitBuilding(piece:Piece,quickCity?:City) {
    const reason = inValley(()=>validateBuilding(piece,null));
    if (reason) { feedback("blocked",piece); setMessage(reason); return false; }
    const nextPieces=inValley(()=>[...placementLand(piece,pieces),piece]);
    const accepted=setPieces(nextPieces,price(piece),piece,{...piece,type:"build"});
    if (!accepted) { feedback("blocked",piece);return false; }
    feedback("build",piece);
    if(campaign25D&&firstSteps==="house"&&piece.kind==="house")rememberFirstStep(crownContinuity&&quickCity?null:"city");
    if(activeMap3D)setHover(null);
    setTouchPreview(null);
    const notice=constructionEffect(piece,nextPieces);
    if(notice){
      setMoment({...notice,kind:"build",at:performance.now()});
      setMessage("");
    }else{
      setMoment(null);
      setMessage(name[piece.kind] + " no mapa.");
    }
    if(quickCity){
      const impact=guidedRealm&&campaign?influenceChange(realmInfluence(campaign,economy),
        realmInfluence(campaign,realmEconomy({...realm,pieces:nextPieces}))):undefined;
      const gain=impact?.gain??0;
      setQuickReceipt({piece,city:quickCity,base:pieces,impact,production:notice?.production,page:reignHome?reignPage:placementReturn.current.page,
        title:name[piece.kind]+" em "+quickCity.name+(notice?" · "+notice.title:"")+(gain>0?" · +"+gain+" de influência":""),
        firstHouse:firstSteps==="house"&&piece.kind==="house"});
    }
    return true;
  }

  function constructionEffect(piece:Piece,nextPieces:Piece[]) {
    if(!campaign25D||!campaign)return;
    const spaces=housingCapacity(piece);
    if(!spaces&&!productionBuildings.has(piece.kind))return;
    const cityId=placementCity(piece)?.id;
    const city=economy.find(({city})=>city.id===cityId);
    if(!city)return;
    if(spaces)return {
      production:undefined,
      title:"+"+spaces+" vagas de moradia",
      detail:city.city.name+" · "+city.housing+" → "+(city.housing+spaces)+" vagas",
    };
    const nextCity=realmEconomy({...realm,pieces:nextPieces}).find(next=>next.city.id===city.city.id);
    if(!nextCity)return;
    const before=cityStatus(campaign,city),after=cityStatus(campaign,nextCity);
    const changes=(Object.keys(resources) as Resource[])
      .map(resource=>({resource,delta:after[resource]-before[resource]}))
      .filter(({delta})=>delta>=.05);
    if(!changes.length)return;
    const {resource}=changes[0];
    return {
      production:changes,
      title:changes.map(({resource,delta})=>"+"+formatProduction(delta)+" "+resources[resource].toLowerCase()+"/h").join(" · "),
      detail:city.city.name+" · "+formatProduction(before[resource])+" → "+formatProduction(after[resource])+" "+resources[resource].toLowerCase()+"/h",
    };
  }

  function placementCity(piece:Piece) {
    return inValley(()=>{
      const lots=cellsOf(piece);
      return places.find(city=>lots.every(lot=>contains(city.bounds,lot)));
    });
  }

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else {
        await document.documentElement.requestFullscreen();
        if(campaign) {
          const orientation=screen.orientation as ScreenOrientation & {lock?:(value:"landscape")=>Promise<void>};
          await orientation?.lock?.("landscape").catch(()=>{});
        }
      }
    } catch {
      setMessage("O navegador mantém o vale no tamanho desta janela.");
    }
  }

  useEffect(()=>()=>{
    cancelAnimationFrame(cameraFrame.current);
    if(restoreRaster.current) clearTimeout(restoreRaster.current);
  },[]);

  function cancelFlight() {
    cancelAnimationFrame(cameraFrame.current);
    visitingDestination.current=null;
  }

  function flyTo(target: Camera,{visitNeighbor=false,showJourney=false,onArrival}:{
    visitNeighbor?:boolean;showJourney?:boolean;onArrival?:()=>void;
  }={}) {
    cancelFlight();
    if(visitNeighbor&&shared){
      shared.watch(sharedViewRegions(target,width,height));
      void shared.pull();
    }
    const camera=getCamera();
    const dx=target.x-camera.x,dy=target.y-camera.y;
    const distanceOnScreen=Math.max(Math.abs(dx)*camera.zoom/width,Math.abs(dy)*camera.zoom/height);
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches||showJourney&&distanceOnScreen<.02&&Math.abs(target.zoom-camera.zoom)<.01){
      setCamera(target);
      onArrival?.();
      return;
    }
    if(visitNeighbor)visitingDestination.current=target;
    const started = performance.now();
    const wide=showJourney&&distanceOnScreen>.42;
    const duration=wide?Math.min(1750,1100+distanceOnScreen*220):470;
    const overviewZoom=wide?boundZoom(Math.min(camera.zoom,target.zoom,width*.68/Math.max(1,Math.abs(dx)),
      height*.57/Math.max(1,Math.abs(dy)))):target.zoom;
    const smooth=(t:number)=>t*t*(3-2*t);
    const move = (now: number) => {
      const t = Math.min(1,Math.max(0,(now-started)/duration));
      if(t===1){
        visitingDestination.current=null;
        setCamera(target);
        onArrival?.();
        return;
      }
      const ease = wide?smooth(t):1-(1-t)**3;
      const zoom=wide?(t<.5?camera.zoom+(overviewZoom-camera.zoom)*smooth(2*t):
        overviewZoom+(target.zoom-overviewZoom)*smooth(2*t-1)):
        camera.zoom+(target.zoom-camera.zoom)*ease;
      setCamera({
        x:camera.x+dx*ease,
        y:camera.y+dy*ease,
        zoom,
      });
      cameraFrame.current = requestAnimationFrame(move);
    };
    cameraFrame.current = requestAnimationFrame(move);
  }

  const lastApproval=useRef(-Infinity);
  function orderResident(order:ResidentOrder){
    if(!campaign||applyResidentOrder(campaign,economy,order)===campaign)return false;
    return changeLayout(old=>{
      if(!old.campaign)return old;
      const next=applyResidentOrder(old.campaign,realmEconomy(realmOf(old)),order);
      return next===old.campaign?old:{...old,campaign:next};
    },order);
  }
  function decideAtRiver(choice:RiverChoice){
    if(!campaign||decideRiver(campaign,economy,choice.path,choice.advisor)===campaign)return false;
    return changeLayout(old=>{
      if(!old.campaign)return old;
      const next=decideRiver(old.campaign,realmEconomy(realmOf(old)),choice.path,choice.advisor);
      return next===old.campaign?old:{...old,campaign:next};
    },{type:"river-choice",...choice});
  }
  function answerCouncil(reply:CouncilReply){
    const now=performance.now();
    if(now-lastApproval.current<350||!campaign||replyToCouncil(campaign,realm,reply)===campaign)return false;
    const accepted=changeLayout(old=>{
      if(!old.campaign)return old;
      const next=replyToCouncil(old.campaign,realmOf(old),reply);
      return next===old.campaign?old:{...old,campaign:next};
    },{type:"council-reply",...reply});
    if(accepted)lastApproval.current=now;
    return accepted;
  }
  function approveDecision(proposal:Campaign["decisions"][number]){
    // A double tap must not approve the next card that just moved under the finger.
    const now=performance.now();
    if(now-lastApproval.current<350)return false;
    const accepted=changeLayout(old=>{
      if(!old.campaign)return old;
      const next=approveMandate(old.campaign,realmOf(old),proposal.cityId,proposal.kind);
      return next===old.campaign?old:{...old,campaign:next};
    },{type:"mandate",city:proposal.cityId,kind:proposal.kind});
    if(accepted)lastApproval.current=now;
    return accepted;
  }

  function changePolicy(city: City, policy: Policy) {
    if(campaign&&policy.governor&&!governorAvailable(policy.governor,campaign.rank,council,campaign.people))return;
    changeLayout(old => {
      let state=old.campaign;
      if(state?.adventure.order&&state.adventure.order.hero===policy.governor)return old;
      if(state&&policy.governor&&old.council[city.id]?.governor!==policy.governor) {
        const from=places.find(place=>old.council[place.id]?.governor===policy.governor);
        state=registerAppointment(inviteHero(state,policy.governor),city.id,policy.governor,from?.id);
      }
      return {...old,campaign:state,council:updatePolicy(old.council,city.id,policy,places)};
    },{type:"policy",city:city.id,policy});
  }

  function openCity(city: City,{showJourney=false,build=false,fromDirectory=false,backToTrade=false}:{showJourney?:boolean;build?:boolean;fromDirectory?:boolean;backToTrade?:boolean}={}) {
    if(build&&guidedRealm){
      openTray(city,"house",fromDirectory,backToTrade);
      return;
    }
    setEditorOpen(false);
    choose("select");
    setLimits(false);
    const arrive=()=>{
      setVisitedCityId(city.id);
      setSelectedCity(city);
      if(build){
        if(fromDirectory)setCatalogOrigin({city,backToTrade,directory:directory?{home:reignHome,mapCity:selectedCity??undefined}:undefined});
        setCatalogGroup(0);
        setCatalogOpen(true);
      }
    };
    const zoom=campaign25D?Math.max(.48,Math.min(1.02,height/620,width/860)):1.13;
    const framed=focus(city.center,zoom);
    const journey=showJourney&&campaign25D;
    if(!journey)arrive();
    flyTo(campaign25D?{...framed,y:framed.y-30/zoom}:framed,{showJourney:journey,onArrival:journey?arrive:undefined});
  }

  function planCityBuilding(city: City,kind:Kind) {
    const origin=crownManualReturn&&catalogOpen&&catalogOrigin?.city.id===city.id?catalogOrigin:undefined;
    const back=guidedRealm&&reignHome?{page:reignPage}:{catalog:kind};
    openCity(city);
    placementReturn.current=back;
    setCatalogOrigin(origin);
    setSelectedCity(null);
    setBuildOriginId(city.id);
    setTool(kind);
    setEditorOpen(!guidedRealm);
  }

  const soloInfluence=campaign25D;
  const quickAvailable=soloInfluence&&reignInterface==="coroa";
  const guidedRealm=quickAvailable&&crownContinuity;
  const configuringCity=guidedRealm&&!!site&&!siteError;
  const catalogCity=places.find(city=>city.id===buildOriginId)??selectedCity??places.find(city=>city.id===visitedCityId)??places[0];
  const trayOpen=guidedRealm&&catalogOpen;
  function selectTrayKind(kind:Kind){
    setTool(kind);
    setDraftFacing(null);setDraftTurn(null);setTouchPreview(null);setHover(null);
    setConstructionError("");setMessage("");setTrayResult(undefined);
  }
  function openTray(city:City,kind:Kind,fromCity=false,backToTrade=false,duplicate?:Piece){
    const group=reignCatalog.findIndex(entry=>entry.kinds.includes(kind));
    choose("select");
    setLimits(false);setEditorOpen(false);setMoment(null);
    if(fromCity)setCatalogOrigin({city,backToTrade,directory:directory?{home:reignHome,mapCity:selectedCity??undefined}:undefined});
    placementReturn.current={page:reignHome?reignPage:undefined,piece:duplicate};
    setCatalogGroup(Math.max(0,group));
    setVisitedCityId(city.id);setBuildOriginId(city.id);
    setCatalogOpen(true);
    selectTrayKind(kind);
    const camera=getCamera();
    const center=project(city.center.x,city.center.y);
    if(duplicate||(!reignHome&&!selectedCity&&!directory&&!campaignOpen&&camera.zoom>=.48&&
        Math.abs(center.x-camera.x)*camera.zoom<width*.38&&Math.abs(center.y-camera.y)*camera.zoom<height*.32))return;
    const zoom=Math.max(.4,Math.min(1.1,height/655,width/760));
    const framed=focus(city.center,zoom);
    flyTo({...framed,y:framed.y+(height<500?-9:16)/zoom});
  }
  function finishTrayBuild(piece:Piece,automatic:boolean){
    if(!commitBuilding(piece,catalogCity)){
      setConstructionError("Confira o lote e o custo.");
      return;
    }
    setMoment(null);setMessage("");setHover(null);setTouchPreview(null);
    setConstructionError("");setTrayResult("✓ "+name[piece.kind]);
    if(automatic){
      const size=inValley(()=>footprint(piece));
      const view=focus({x:piece.x+(size.x-1)/2,y:piece.y+(size.y-1)/2},Math.min(1.05,height/455));
      flyTo({...view,y:view.y+24/view.zoom});
    }
  }
  function commitTray(automatic:boolean){
    const now=performance.now();
    if(now<trayClick.current||tool==="select"||tool==="move")return;
    trayClick.current=now+470;
    if(automatic){
      const piece=automaticLot(catalogCity,tool);
      if(piece)finishTrayBuild(piece,true);
      else setConstructionError("Sem lote automático. Toque no mapa.");
    }else if(buildPreview&&!previewProblem)finishTrayBuild(buildPreview,false);
  }
  function pickCatalogItem(kind:Kind){
    if(kind==="citadel"&&castle){selectCastle();return;}
    if(quickAvailable&&canBuildQuickly(kind)){
      offerConstruction(catalogCity,kind);
      return;
    }
    const origin=crownManualReturn&&catalogOrigin?.city.id===selectedCity?.id?catalogOrigin:undefined;
    choose(kind);
    if(guidedRealm){
      placementReturn.current={catalog:kind};
      setBuildOriginId(catalogCity.id);
      setEditorOpen(false);
    }
    setCatalogOrigin(origin);
    if(campaign25D&&selectedCity)setBuildOriginId(selectedCity.id);
  }
  function offerConstruction(city:City,kind:Kind,fromCrown=false) {
    if(guidedRealm){openTray(city,kind);return;}
    if(!quickAvailable||!canBuildQuickly(kind)){planCityBuilding(city,kind);return;}
    quickClick.current=false;
    setConstructionError("");
    setConstructionChoice({city,kind,fromCrown});
  }

  function automaticLot(city:City,kind:Kind){
    return inValley(()=>findQuickConstruction({
      city,kind,pieces,places,roads,
      create:(x,y,turn)=>{
        if(shared&&(!Number.isInteger(x)||!Number.isInteger(y)||turn>1))return;
        const draft=newBuilding(kind,{x,y},turn%2 as Piece["facing"],turn);
        if(hasFourViews(draft))return draft;
        return turn<2?{...draft,turn:undefined}:undefined;
      },
      validate:piece=>!validateBuilding(piece,null),
    }));
  }
  function confirmQuickConstruction(){
    if(!constructionChoice||quickClick.current||!campaign)return;
    const {city,kind,fromCrown}=constructionChoice;
    quickClick.current=true;
    const piece=automaticLot(city,kind);
    if(!piece){
      setConstructionError("Não encontrei um lote adequado em "+city.name+". Os acessos, margens e lotes ocupados foram preservados. Experimente posicionar manualmente.");
      return;
    }
    if(!commitBuilding(piece,city)){
      setConstructionError("O mapa ou o tesouro mudou. Feche esta escolha e tente de novo.");
      return;
    }
    setConstructionChoice(undefined);
    if(!fromCrown){
      setCatalogOrigin(undefined);
      // Keep the normal map undo available as soon as the new view settles.
      setCatalogOpen(false);
      setSelectedCity(null);
      setEditorOpen(false);
      setTool("select");
      setSelected(null);
      setVisitedCityId(city.id);
      flyTo(focus({x:piece.x+.5,y:piece.y+.5},Math.min(.95,height/470)));
    }
  }

  function openArchitecture(city: City, returnCity?: City) {
    choose("select");
    setLimits(false);
    setVisitedCityId(city.id);
    if(returnCity)setSelectedCity(returnCity);
    setArchitectureCity(city);
    flyTo(focus(city.center,campaign25D?Math.min(.95,height/470):1.13));
  }

  function closeArchitecture() {
    if(selectedCity)openCity(selectedCity);
    else setArchitectureCity(null);
  }

  function investInNeighborhood(city:City,id:UrbanInvestment){
    if(!neighborhoodInvestments?.[id].reachable)return;
    changeLayout(old=>{
      if(!old.campaign||old.pieces!==pieces)return old;
      const finished=completeUrbanInvestment(old.campaign,old.pieces,city,id,neighborhoodLandmarks[id]);
      return finished?{...old,pieces:finished.pieces,campaign:finished.state}:old;
    },shared?{type:"neighborhood",city:city.id,project:id,landmark:neighborhoodLandmarks[id]}:undefined,true);
    setArchitectureCity(null);
    feedback("luxury");
    setMessage("Acabamento Imperial aplicado ao bairro.");
  }

  function reviewNeighborhood(anchor:Piece,id:UrbanInvestment) {
    setNeighborhoodPreview(id);
    const size=inValley(()=>footprint(anchor));
    const view=focus({x:anchor.x+(anchor.offset?.x??0)+size.x/2,y:anchor.y+(anchor.offset?.y??0)+size.y/2},Math.min(1.05,height/460));
    flyTo({...view,x:view.x+Math.min(120,width*.14)/view.zoom});
  }

  function openCouncil(tab:CouncilTab=campaign25D&&!campaign?.visit?"proposals":"chronicle",proposal?:string) {
    setEditorOpen(false);
    choose("select");
    setLimits(false);
    setTreasuryReturn(null);
    setCouncilTab(tab);
    setCouncilProposal(proposal);
    setCampaignOpen(true);
    if(tab==="chronicle"&&!campaignOpen) feedback("dispatch");
  }

  function openCouncilTab(tab:CouncilTab){
    setTreasuryReturn(tab==="treasury"&&councilTab!=="treasury"&&councilTab!=="ascension"?{tab:councilTab}:null);
    setCouncilTab(tab);
  }

  function returnFromTreasury(){
    const origin=treasuryReturn?.origin;
    if(origin){
      setCampaignOpen(false);
      setReignHome(origin.home);
      setSelectedCity(origin.mapCity);
      setDirectory({city:origin.city,section:"decisions"});
    }else if(treasuryReturn)setCouncilTab(treasuryReturn.tab);
    setTreasuryReturn(null);
  }

  function beginFoundation() {
    if(campaign&&!foundationQuote(campaign,economy).available){setExpansionOpen(true);return false;}
    setExpansionOpen(false);
    setMoment(null);
    setEditorOpen(false);
    choose("select");
    setLimits(true);
    setLookingForSite(true);
    setSurvey("idle");
    setSuggestedSites([]);
    setCityName("");
    setFoundingGovernor(undefined);
    if(campaign) flyTo(shared?focus(places[0].center,.31):valleyOverview(width,height));
    return true;
  }

  function startFoundationSurvey(){
    if(!beginFoundation())return;
    setFoundationFromReign(true);
    if(reignInterface&&fullFoundation)setSurvey("running");
  }

  function found() {
    if(!campaign||!founding||"error" in founding||!site||!foundationQuote(campaign,economy).available) return;
    const name=cityName.trim();
    if(name.length<2||places.some(city=>city.name.toLocaleLowerCase("pt-BR")===name.toLocaleLowerCase("pt-BR"))) {
      setMessage("Escolha um nome novo com pelo menos duas letras.");
      return;
    }
    const specialty=guidedRealm?foundingType:undefined;
    const governor=guidedRealm&&foundingGovernor&&freeGovernors.includes(foundingGovernor)?foundingGovernor:undefined;
    const record:Foundation={x:Math.floor(site.x),y:Math.floor(site.y),name,...foundationTerritory,...(specialty?{specialty}:{})};
    const city={...founding.city,name,specialty};
    const accepted=changeLayout(old=>{
      if(!old.campaign||old.campaign.foundations.some(item=>item.x===record.x&&item.y===record.y))return old;
      const eligibility=foundationQuote(old.campaign,realmEconomy(realmOf(old)));
      if(!eligibility.available)return old;
      const paid=spend(old.campaign,eligibility.cost);
      if(!paid) return old;
      const settlers=startingResidents();
      const founded=registerCity({...paid,foundations:[...paid.foundations,record],
        residents:foundationResidents(paid,city.id)},city.id,settlers.population);
      return {...old,pieces:founding.pieces,roads:[...old.roads,founding.road],
        council:governor?updatePolicy(old.council,city.id,{...defaultPolicy,governor},[...places,city]):old.council,
        campaign:governor?registerAppointment(inviteHero(founded,governor),city.id,governor):founded};
    },{...record,type:"found",governor});
    if(!accepted)return;
    if(crownContinuity&&foundationFromReign)openCrownPage("today");
    else openCity(city);
    setLimits(false);
    setMessage(name+" fundada e ligada por estrada.");
  }

  function advanceCouncil(action: "simulate"|"trade"|"ascend") {
    changeLayout(old=>{
      if(!old.campaign) return old;
      const realm=realmOf(old);
      if(action==="simulate") return isLaboratory||old.campaign.turnBased&&!shared&&!cooperation.active?{...old,campaign:simulateVisit(old.campaign,realm)}:old;
      if(action==="trade") return {...old,campaign:takeCouncilOffer(old.campaign)??old.campaign};
      const campaign=celebrateAscension(old.campaign,realmEconomy(realm),soloInfluence);
      return campaign===old.campaign?old:{...old,campaign};
    },action==="ascend"?{type:"ascend"}:action==="trade"?{type:"council-offer"}:undefined);
    if(action==="trade") feedback("dispatch");
  }

  function changeStage(piece: Piece, stage: Stage) {
    feedback("build",piece);
    setPieces(pieces.map(prior => prior === piece ? {
      ...prior, stage, appearanceStage:prior.appearanceStage ?? prior.stage ?? "developed",
    } : prior),campaign ? workCost(stage) : undefined,undefined,{...piece,type:"stage",stage});
  }

  function choose(next: Tool) {
    setDirectory(undefined);
    placementReturn.current={};
    if(guidedRealm&&urbanMode)setEditorOpen(false);
    setInspectedPiece(undefined);
    setTrayResult(undefined);
    setConstructionError("");
    setOpenInfluence(false);
    cancelFlight();
    returnToReign.current=false;
    if(reignHome)closeReignHome();
    setRoomTrail([]);
    setAdventurePanel(null);
    setCampaignOpen(false);
    setCourtOpen(false);
    setIdentityOpen(false);
    setCatalogOpen(false);
    setCatalogOrigin(undefined);
    setConstructionChoice(undefined);
    setLookingForSite(false);setSite(null);setSurvey("idle");setFoundationFromReign(false);
    setRoadMode(false);setRoadDraft(null);setDraftBridge(undefined);setSuggesting(false);setStartGate(null);
    setRoadPoint(null);setRoadSelected(null);setRoadAlert("");
    setUrbanMode(null);setUrbanPoints([]);setDrawStreet(false);
    setSelectedCity(null);
    setBuildOriginId(undefined);
    setArchitectureCity(null);
    setNeighborhoodPreview(undefined);
    setNeighborhoodLandmarks({});
    setTool(next);
    setDraftFacing(null);
    setDraftTurn(null);
    setHover(null);
    setTouchPreview(null);
    setMessage("");
    if (next !== "move") setSelected(null);
  }

  function closeReignHome() {
    setReignHome(false);
    const url=new URL(location.href);
    if(url.searchParams.get("vista")!=="reinado")return;
    url.searchParams.delete("vista");
    history.replaceState(history.state,"",url);
  }

  function enterReignRoom(open:()=>void) {
    open();
    returnToReign.current=Boolean(reignInterface);
  }

  function returnFromReignRoom() {
    if(!returnToReign.current)return;
    returnToReign.current=false;
    setReignHome(true);
  }

  function closeCouncil(){
    setCampaignOpen(false);
    returnFromReignRoom();
  }

  function openCrownPage(page:ReignHomePage,city?:City,backToTrade=false,fromMap=false){
    setCampaignOpen(false);
    setCourtOpen(false);
    setAdventurePanel(null);
    setArchitectureCity(null);
    setRoomTrail([]);
    setCitiesFromMap(fromMap);
    choose("select");
    setLimits(false);
    setEditorOpen(false);
    setCrownCityFocus(city?.id);
    setCrownCityFromTrade(backToTrade);
    setReignPage(page);
    setReignHome(true);
  }

  function showInfluence(){
    openCrownPage("today");
    setOpenInfluence(true);
  }

  function closeCatalog(){
    if(guidedRealm)setEditorOpen(false);
    if(catalogOrigin?.directory){
      choose("select");
      if(catalogOrigin.directory.home)setReignHome(true);
      else if(catalogOrigin.directory.mapCity)setSelectedCity(catalogOrigin.directory.mapCity);
      setDirectory({city:catalogOrigin.city.id});
    }else if(catalogOrigin)openCrownPage("cities",catalogOrigin.city,catalogOrigin.backToTrade);
    else if(trayOpen){
      const back=placementReturn.current;
      if(back.page)openCrownPage(back.page);
      else {
        choose("select");
        if(back.piece)setSelected(back.piece);
      }
    }else setCatalogOpen(false);
  }

  function changeRealmTab(page:ReignHomePage){
    openCrownPage(page);
  }

  function returnToCrownMap(){
    choose("select");
    setLimits(false);
    setEditorOpen(false);
  }

  function followFirstSteps(){
    if(firstSteps==="city"){
      finishFirstSteps();
      if(crownContinuity&&reignHome)openCrownPage("cities",places[0]);
      else openCity(places[0]);
      return;
    }
    if(!campaign25D){finishFirstSteps();openSection("build");return;}
    if(quickAvailable&&reignHome){offerConstruction(places[0],"house",true);return;}
    rememberFirstStep("house");
    setEditorOpen(!guidedRealm);setLimits(false);choose("house");
  }

  function openSection(section:ReignSection) {
    setEditorOpen(!guidedRealm&&section==="build"&&editorAvailable);
    if(section==="council"){if(guidedRealm)openCrownPage("court");else openCouncil();return;}
    if(section==="city"){openCity(selectedCity??places.find(city=>city.id===visitedCityId)??places[0]);return;}
    choose("select");
    setLimits(false);
    if(section==="book")setBookJourney(undefined);
    if(section==="book"||section==="expedition"||section==="diplomacy"){setAdventurePanel(section);return;}
    if(section==="court"){setCourtHero(undefined);setCourtOpen(true);return;}
    if(section==="build") {
      if(guidedRealm)openTray(cityAt(tileAt({x:width/2,y:height/2},getCamera(),width,height),places)??catalogCity,"house");
      else setCatalogOpen(true);
      return;
    }
    flyTo(shared?sharedOverview(width,height):valleyOverview(width,height));
  }

  function openLinkedRoom(section:"court"|"book"|"expedition",from:"council"|"expedition"){
    const backToReign=returnToReign.current;
    openSection(section);
    returnToReign.current=backToReign;
    setRoomTrail([...roomTrail,from]);
  }

  function closeLinkedRoom(){
    if(!returnRoom){
      setAdventurePanel(null);
      setCourtOpen(false);
      returnFromReignRoom();
      return;
    }
    const backToReign=returnToReign.current;
    if(returnRoom==="council")openCouncil(councilTab,councilProposal);
    else openSection("expedition");
    setRoomTrail(roomTrail.slice(0,-1));
    returnToReign.current=backToReign;
  }

  function selectCastle() {
    if(!castle)return;
    choose("select");
    setLimits(false);
    setSelected(castle);
    feedback("select",castle);
    const camera=focus({x:castle.x+2,y:castle.y+2},Math.min(.94,width/600,height/600));
    flyTo({...camera,y:camera.y-55});
  }

  const draftKind=tool==="move"?current?.kind:tool;
  const buildPreview=touchPreview&&editing?candidate(touchPreview):null;
  const displayPreview=buildPreview??(!trayOpen&&hover&&editing?candidate(hover):null);
  const rotateDraft=editing&&draftKind&&draftKind!=="select"&&
    (canTurn(draftKind)||Boolean(activeArtisan&&displayPreview&&hasFourViews(displayPreview))||
      activeArtisan&&!cooperation.active&&isBridgeKind(draftKind)&&(tool!=="move"||current?.adaptive));
  function rotatePreview(){
    setConstructionError("");
    const nextTurn=activeArtisan&&displayPreview&&hasFourViews(displayPreview)
      ? ((campaignSpriteTurn(displayPreview)+1)%4 as QuarterTurn)
      : undefined;
    const nextFacing=nextTurn===undefined
      ? ((draftFacing??(tool==="move"?current?.facing:0))===0?1:0)
      : nextTurn%2 as Piece["facing"];
    if(nextTurn!==undefined)setDraftTurn(nextTurn);
    if(activeArtisan&&displayPreview&&canPlaceFreely(displayPreview.kind)){
      const prior=displayPreview;
      const rotated:Piece={...prior,facing:nextFacing};
      const origin=inValley(()=>recenterFootprint(prior,footprint(prior),footprint(rotated)));
      if(touchPreview)setTouchPreview(origin);
      else setHover(origin);
    }
    setDraftFacing(nextFacing);
    feedback("turn",displayPreview??undefined);
    setMessage("");
  }
  const previewProblem=displayPreview?buildingError(displayPreview):"";
  const draftLabel=draftKind&&draftKind!=="select"?name[draftKind]:undefined;
  const draftHousing=campaign25D&&tool!=="move"&&draftKind&&draftKind!=="select"?
    housingCapacity(displayPreview??{kind:draftKind}):0;
  const draftPurpose=draftHousing?"+"+draftHousing+" vagas de moradia":
    campaign25D&&tool!=="move"&&draftKind&&draftKind!=="select"?commonWorkPurpose[draftKind]:undefined;
  const draftCity=campaign25D&&displayPreview?placementCity(displayPreview):undefined;
  const buildOrigin=buildOriginId?places.find(city=>city.id===buildOriginId):undefined;
  const draftPrice=displayPreview&&tool!=="move"?price(displayPreview):
    campaign&&tool!=="move"&&draftKind&&draftKind!=="select"?
      guidedRealm&&buildOrigin?price(newBuilding(draftKind,buildOrigin.center)):buildingCosts[draftKind]:undefined;
  const draftDiscount=guidedRealm&&draftKind&&draftKind!=="select"&&tool!=="move"&&
    getsDiscount((displayPreview?draftCity:buildOrigin)?.specialty,draftKind);
  const activeSection:ReignSection=adventurePanel??
    (courtOpen?"court":campaignOpen?"council":catalogOpen||editing||roadMode||editorOpen?"build":selectedCity||architectureCity?"city":"map");
  const crownNavigation=reignInterface==="coroa"&&!quiet&&!visit&&mapReady&&!reignHome&&!identityOpen&&!limits&&activeSection!=="build"&&!architectureCity;
  const crownRoom=crownNavigation&&Boolean(campaignOpen||courtOpen||adventurePanel);
  const isNative=Capacitor.isNativePlatform();
  const touchPlacement=guidedRealm||isNative||window.matchMedia("(pointer: coarse)").matches;
  const guidedPlacement=campaign25D&&touchPlacement&&firstSteps==="house"&&tool==="house";
  const canDropDraft=campaign25D&&!guidedRealm&&!guidedPlacement&&!cooperation.active;
  const manualCatalogPlacement=Boolean(crownManualReturn&&catalogOrigin&&editing&&tool!=="move");
  const placementBack=useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{
    if(manualCatalogPlacement)placementBack.current?.focus({preventScroll:true});
  },[manualCatalogPlacement]);
  const unchangedMove=guidedRealm&&tool==="move"&&current&&buildPreview&&samePlacement(buildPreview,current)
    &&buildPreview.facing===current.facing&&(buildPreview.turn??buildPreview.facing)===(current.turn??current.facing);
  function cancelPlacement(){
    if(guidedRealm){
      const back=placementReturn.current;
      setEditorOpen(false);
      if(back.page){openCrownPage(back.page);return;}
      if(back.catalog&&buildOrigin){reopenCityCatalog(buildOrigin);return;}
      choose("select");
      if(tool==="move")setSelected(current??null);
      else if(back.piece)setSelected(back.piece);
      return;
    }
    if(campaign25D&&touchPlacement&&buildPreview&&tool!=="move"){
      setTouchPreview(null);
      setHover(null);
      setMessage("");
      return;
    }
    if(crownManualReturn&&catalogOrigin&&buildOrigin?.id===catalogOrigin.city.id){
      reopenCityCatalog(buildOrigin);
      return;
    }
    if(campaign)choose("select");
    else setTouchPreview(null);
  }
  function reopenCityCatalog(city:City){
    const origin=crownManualReturn&&catalogOrigin?.city.id===city.id?catalogOrigin:undefined;
    choose("select");
    if(guidedRealm&&tool!=="select"&&tool!=="move"){
      const index=reignCatalog.findIndex(group=>group.kinds.includes(tool));
      if(index>=0)setCatalogGroup(index);
      setTool(tool);setBuildOriginId(city.id);
    }
    setCatalogOrigin(origin);
    if(!guidedRealm)setSelectedCity(city);
    setCatalogOpen(true);
  }
  const ReignNavigation=guidedRealm||isNative||compactTouch?MobileReignDock:ReignDock;
  const unifiedMap=reignInterface==="coroa";
  const crownAreaLinks=crownRoom||crownNavigation&&activeSection==="city";
  const interiorTab:ReignHomePage=courtOpen?"court":adventurePanel==="expedition"?"expedition":
    ascensionOpen?"legacy":adventurePanel==="book"?"council":adventurePanel==="diplomacy"||campaignOpen&&councilTab==="treasury"?"world":
    campaignOpen?"court":identityOpen?"today":"cities";
  const interior=guidedRealm&&!quiet&&!visit&&mapReady&&!reignHome&&!limits&&!editing&&!roadMode&&!catalogOpen&&
    !!(crownRoom||identityOpen||selectedCity||architectureCity||current);
  function visitSnapshot() {
    const labels=campaign?bookEntries(campaign,id=>places.find(place=>place.id===id)?.name??"Vale")
      .filter(entry=>campaign.adventure.highlights.includes(entry.id)).map(entry=>entry.label):[];
    return shareRealm(realm,identity,campaign?.adventure.title,labels);
  }

  function openVisit(guest:OpenVisit) {
    choose("select");
    setLimits(false);
    setVisit(guest);
    flyTo(focus(guest.places[0].center,.66));
  }

  function restoreReign(value:unknown) {
    try {
      const restored=readSavedLayout(value,true);
      if(!restored?.campaign)return false;
      setSelected(null);
      setLimits(false);
      previousReign.current={campaign:restored.campaign,council:restored.council};
      setMoment(null);
      setLayout(restored);
      flyTo(centerCamera(width,height));
      return true;
    } catch {
      return false;
    }
  }
  function openValleyOverview() {
    choose("select");
    setLimits(false);
    const overview=valleyOverview(width,height);
    if(!campaign25D||places.length<2||width<220||height<220){
      flyTo(overview);
      return;
    }
    const points=places.flatMap(city=>boundaryPoints(city.wall).map(cell=>project(cell.x,cell.y)));
    const left=Math.min(...points.map(point=>point.x));
    const right=Math.max(...points.map(point=>point.x));
    const top=Math.min(...points.map(point=>point.y));
    const bottom=Math.max(...points.map(point=>point.y));
    const zoom=Math.min(overview.zoom,(width-120)/(right-left),(height-136)/(bottom-top));
    flyTo({x:(left+right)/2,y:(top+bottom)/2-4/zoom,zoom});
  }

  const viewControls=<>
    {!quiet&&expanded&&!shared&&!visit&&<button type="button" className="icon-control" title="Visão geral do Vale" aria-label="Visão geral do Vale"
      onClick={openValleyOverview}><Route/></button>}
    {!quiet&&campaign25D&&!shared&&!visit&&<button type="button" className="icon-control"
      title="Perímetros das cidades" aria-label="Perímetros das cidades" aria-pressed={territoryOverlay}
      onClick={()=>setTerritoryOverlay(visible=>!visible)}><Scan/></button>}
    {!quiet&&shared&&<>
      <button type="button" className="icon-control" title="Visão geral do Vale" aria-label="Visão geral do Vale"
        onClick={()=>{choose("select");flyTo(sharedOverview(width,height));}}><Route/></button>
      <button type="button" className="icon-control" title="Meu império" aria-label="Meu império"
        onClick={()=>{choose("select");flyTo(focus(places[0].center,.57));}}><Castle/></button>
      <button type="button" className="icon-control" title="Trocar de Vale" aria-label="Trocar de Vale" onClick={onWorlds}><Flag/></button>
    </>}
    {!quiet&&!shared&&isGameplay&&!playtest&&!isLaboratory&&<a className="icon-control"
      href={campaign25D?`./vale-piloto.html?origem=${personalOwner?"conta":campaignQuery.get("vale")==="ampliado"?"ampliado":"25d"}`:"./vale-piloto.html"}
      title="Vales compartilhados" aria-label="Vales compartilhados"><Flag/></a>}
    {guidedRealm&&!quiet&&!shared&&<>
      <button type="button" className="icon-control" title="Encaixe fino" aria-label="Encaixe fino" aria-pressed={fineSnap}
        onClick={()=>setFineSnap(!fineSnap)}><Grid2X2/></button>
      <button type="button" className="icon-control" title="Selecionar pelo solo" aria-label="Selecionar pelo solo" aria-pressed={artisanGroundPick}
        onClick={()=>setArtisanGroundPick(!artisanGroundPick)}><Sprout/></button>
    </>}
    {!quiet && <button type="button" className="icon-control" aria-label="Luz do vale" aria-pressed={daylight}
      title="Luz do vale" onClick={() => setDaylight(!daylight)}><Sun /></button>}
    {!quiet && !Capacitor.isNativePlatform() && document.fullscreenEnabled && <button type="button" className="icon-control"
      aria-label={full ? "Sair da tela cheia" : "Tela cheia"} title={full ? "Sair da tela cheia" : "Tela cheia"}
      onClick={() => void toggleFullscreen()}>{full ? <Minimize2 /> : <Maximize2 />}</button>}
    <button type="button" className={quiet&&campaign25D?"icon-control reign-contemplation-return":"icon-control"} aria-pressed={quiet}
      aria-label={quiet ? "Mostrar interface" : "Contemplar"} title={quiet ? "Mostrar interface" : "Contemplar"}
      onClick={() => { setQuiet(!quiet); setMoment(null); setSettled(null); }}>{quiet ? <EyeOff /> : <Eye />}</button>
  </>;

  const announcement=!quiet && !visit && moment && !(guidedRealm&&moment.kind==="build"&&(current||editing)) && !(moment.kind==="build"&&selectedCity&&!editing) &&
    <div className="reign-moment" role="status" data-cue={moment.kind} key={moment.at}>
    {moment.kind==="ascension" ? <Crown aria-hidden="true"/> : moment.kind==="build"?<Hammer aria-hidden="true"/>:moment.kind==="dispatch" ?
      <ScrollText aria-hidden="true"/> : <Sparkles aria-hidden="true"/>}
    <div>{campaign25D&&moment.kind==="dispatch"&&<span className="reign-dispatch-heading">Despacho de {moment.detail??"seu governador"}</span>}
      {moment.detail&&(!campaign25D||moment.kind!=="dispatch")&&<small>{moment.detail}</small>}<strong>{moment.title}</strong></div>
  </div>;
  const choiceCost=constructionChoice&&price(newBuilding(constructionChoice.kind,constructionChoice.city.center));
  const currentReceipt=quickReceipt&&quickReceipt.piece!==dismissedReceipt&&(shared?
    shared.checkpoint?.mapUndo&&pieces.some(item=>item.kind===quickReceipt.piece.kind&&key(item)===key(quickReceipt.piece))&&
      !shared.checkpoint.mapUndo.pieces.some(item=>item.kind===quickReceipt.piece.kind&&key(item)===key(quickReceipt.piece)):
    pieces.includes(quickReceipt.piece)&&soloLayout.editUndo?.pieces===quickReceipt.base)?quickReceipt:undefined;
  function recordLegacy(cityId:City["id"]) {
    changeLayout(old=>old.campaign?{...old,campaign:dedicateLegacy(old.campaign,realmEconomy(realmOf(old)),cityId)}:old,
      {type:"legacy",city:cityId});
  }

  // Render the saved capital independently of the player's current map camera.
  const panorama=useMemo(()=> (node:HTMLCanvasElement|null)=>{
    if(!node||!art||(!shared&&(!artisan||!paintedScene))||!places[0])return;
    const ctx=node.getContext("2d",{alpha:false});
    if(!ctx)return;
    let frame=0;
    const draw=()=>{
      frame=0;
      const w=node.clientWidth,h=node.clientHeight;
      if(!w||!h)return;
      const ratio=Math.min(devicePixelRatio,1.6,1920/w);
      node.width=Math.round(w*ratio);
      node.height=Math.round(h*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      // Frame occupied land in the space between the live HUD and action cards.
      // This camera is independent of the player's map zoom and position.
      const panel=node.parentElement?.querySelector(".realm-overview");
      const frameBox=panel?.getBoundingClientRect();
      const badge=panel?.querySelector(".realm-power")?.getBoundingClientRect();
      const enter=panel?.querySelector(".enter-realm")?.getBoundingClientRect();
      const canvasBox=node.getBoundingClientRect();
      const portrait=window.matchMedia("(max-width:620px) and (orientation:portrait)").matches;
      const left=portrait?w*.05:Math.min(w*.48,badge?badge.right-canvasBox.left+6:w*.4);
      const right=w*.96;
      const top=portrait&&badge?badge.bottom-canvasBox.top+8:
        (frameBox?frameBox.top-canvasBox.top:h*.18)+(places.length>1?14:0);
      let bottom=portrait&&enter?enter.top-canvasBox.top-4:(frameBox?frameBox.bottom-canvasBox.top:h*.8)-4;
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      const include=(x:number,y:number,roof=0)=>{
        const p=project(x,y);
        minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
        minY=Math.min(minY,p.y-roof);maxY=Math.max(maxY,p.y);
      };
      for(const city of places)include(city.center.x,city.center.y);
      withValleyGeography(layout.valleySeed,()=>{
        for(const piece of pieces){
          if(piece.natural||!buildingRule(piece.kind)&&!isRoad(piece.kind))continue;
          const size=footprint(piece),x=piece.x+(piece.offset?.x??0),y=piece.y+(piece.offset?.y??0);
          include(x,y,piece.kind==="citadel"?100:isRoad(piece.kind)?0:44);
          include(x+size.x,y);include(x,y+size.y);include(x+size.x,y+size.y);
        }
        for(const road of roads)for(const p of resolveRoadPoints(road.points,anchors))include(p.x,p.y);
      });
      const fit=()=>Math.min(1.2,(right-left)/(maxX-minX+60),Math.max(48,bottom-top)/(maxY-minY+24));
      let zoom=fit();
      if(!portrait&&enter&&places.some(city=>{
        const p=project(city.center.x,city.center.y);
        const x=(left+right)/2+(p.x-(minX+maxX)/2)*zoom;
        const y=(top+bottom)/2+(p.y-(minY+maxY)/2)*zoom;
        return x+16>enter.left-canvasBox.left&&y+10>enter.top-canvasBox.top;
      })){
        bottom=enter.top-canvasBox.top-4;
        zoom=fit();
      }
      const view={width:w,height:h,moving:false,zoom,
        x:(minX+maxX)/2+(w-left-right)/(2*zoom),
        y:(minY+maxY)/2+(h-top-bottom)/(2*zoom)};
      if(shared&&sceneFor){
        const preview=sceneFor(view,w,h,{...shared,watch:()=>{}},pieces,places,neighbors,false,null);
        drawValley(ctx,w,h,view,art,preview.pieces,null,null,false,false,0,null,
          {routes:[],anchors,active:false,draft:null,selected:null,point:null,invalid:false},
          null,preview.places,preview.options);
      }else if(paintedScene&&artisan){
        const visible=paintedScene.visible(view);
        requestRegionalArt?.(visible,view);
        paintArtisan(ctx,view,paintedScene.world,visible,[],artisan,layout.urbanStreets,undefined,
          paintedScene.roads,true,paintedScene.visibleCourts);
      }
      if(places.length>1&&zoom<.23){
        // Small pennants stay readable at the scale of a whole province.
        ctx.save();
        ctx.shadowColor="#081b16";ctx.shadowBlur=3;
        for(const city of places){
          const p=project(city.center.x+.5,city.center.y+.5);
          const x=Math.round(w/2+(p.x-view.x)*zoom),y=Math.round(h/2+(p.y-view.y)*zoom)-4;
          ctx.beginPath();
          ctx.moveTo(x,y);ctx.lineTo(x,y-15);ctx.lineTo(x+12,y-15);
          ctx.lineTo(x+9,y-11);ctx.lineTo(x+12,y-7);ctx.lineTo(x,y-7);
          ctx.fillStyle=city.id==="capital"?"#ffba42":"#176b59";
          ctx.fill();
          ctx.strokeStyle="#ffe7a2";ctx.lineWidth=1.25;ctx.stroke();
        }
        ctx.restore();
      }
    };
    const refresh=()=>{if(!frame)frame=requestAnimationFrame(draw);};
    const observer=new ResizeObserver(refresh);
    observer.observe(node);
    const panel=node.parentElement?.querySelector(".realm-overview");
    if(panel)observer.observe(panel);
    refreshPanorama.current=refresh;
    draw();
    return ()=>{
      observer.disconnect();
      cancelAnimationFrame(frame);
      refreshPanorama.current=null;
    };
  },[artisan,paintedScene,places,requestRegionalArt,layout.urbanStreets,layout.valleySeed,pieces,roads,anchors,sceneFor,art,neighbors,shared?.regions]);
  const score=useMemo(()=>guidedRealm&&campaign?realmInfluence(campaign,economy):undefined,[guidedRealm,campaign,economy]);
  return <RealmStockContext.Provider value={score&&campaign&&network?{
    clock:campaign,onAdvance:campaign.turnBased&&!shared&&!cooperation.active?()=>advanceCouncil("simulate"):undefined,
    cityRequests:proposals.some(p=>isCityRequest(p.kind)),
    governmentCount:seats.reduce((n,s)=>n+crownMail(s).filter(m=>!m.saved).length,0),stock:campaign.stock,cities:network.cities,influence:score,onInfluence:showInfluence,
    onHousing:()=>openCrownPage("cities",network.cities.find(({status})=>status.population>=status.capacity)?.stats.city??places[0]),
  }:undefined}>
  <main className={campaign?"valley reign":"valley"} data-interior={interior||undefined} data-reign-interface={reignInterface} data-crown-edition={crownEdition||undefined} data-crown-refinement={crownRefinement||undefined} data-catalog-open={catalogOpen||undefined} data-crown-room={crownRoom||undefined} data-landscape-proof={isLandscapeProof||undefined} data-daylight={daylight} data-quiet={quiet}
    data-native={Capacitor.isNativePlatform()||undefined} data-compact-touch={compactTouch||undefined} data-artisan-campaign={campaign25D||undefined}
    aria-busy={!mapReady&&!artFailed}
    onPointerDownCapture={()=>{if(!renderAudit&&identity.sound) sound.unlock();}}
    onClickCapture={event=>{
      if((!isNative&&!campaign25D)||quiet||!mapReady||event.detail===0||!(event.target instanceof Element))return;
      const control=event.target.closest("button:not(:disabled),a[href]");
      if(!control||control.classList.contains("reign-dock-dismiss"))return;
      const serial=feedbackSerial.current;
      queueMicrotask(()=>{
        if(serial!==feedbackSerial.current)return;
        if(isNative||touchPlacement)reignTouch("select");
        if(campaign25D&&!renderAudit&&identity.sound)sound.play("select");
      });
    }}
    onKeyDownCapture={event=>{
      if(!renderAudit&&identity.sound&&(event.key==="Enter"||event.key===" "))sound.unlock();
      if(!campaign25D||quiet||event.key!=="Escape"||event.defaultPrevented||event.nativeEvent.isComposing)return;
      if(directory||event.target instanceof Element&&event.target.closest(".building-details,.specialty-sheet"))return;
      if(constructionChoice){setConstructionChoice(undefined);event.preventDefault();return;}
      if(event.currentTarget.querySelector(".map-options[open]"))return;
      if(returnRoom&&(courtOpen||adventurePanel==="expedition"||adventurePanel==="book"))closeLinkedRoom();
      else if(campaignOpen&&councilTab==="treasury"&&treasuryReturn)returnFromTreasury();
      else if(ascensionOpen||courtOpen||campaignOpen||identityOpen||(adventurePanel&&!shared&&!cooperation.active)){
        setCourtOpen(false);setCampaignOpen(false);setIdentityOpen(false);setAdventurePanel(null);
        returnFromReignRoom();
      }else if(architectureCity)closeArchitecture();
      else if(catalogOpen)closeCatalog();
      else if(selectedCity)setSelectedCity(null);
      else if(guidedRealm&&urbanMode)choose("select");
      else if(editing)cancelPlacement();
      else if(guidedRealm&&current)choose("select");
      else if(guidedRealm&&!reignHome&&!visit&&!limits&&!roadMode&&!current)openCrownPage("today");
      else return;
      event.preventDefault();
    }}>
    {!mapReady&&<div className="valley-opening" role="status">
      <CrestMark crest={identity.crest}/>
      <strong>{artFailed?"O Vale não pôde ser aberto":identity.name}</strong>
      {artFailed?<button type="button" onClick={()=>location.reload()}>Tentar novamente</button>:<span>Abrindo o Vale…</span>}
    </div>}
    {ascensionOpen&&campaign ? <AscensionScreen soloInfluence={soloInfluence} onInfluence={guidedRealm?showInfluence:undefined} state={campaign} economy={economy} art={art}
      navigation={guidedRealm?<RealmTabs active="legacy" onPage={changeRealmTab}/>:crownRoom&&<CrownShortcuts active={crownEdition?"legacy":undefined} onPage={openCrownPage} onMap={returnToCrownMap}/>}
      onReign={guidedRealm?()=>openCrownPage("today"):undefined}
      realmName={identity.name} announcement={announcement} onAscend={()=>advanceCouncil("ascend")} onLegacy={recordLegacy}
      onCouncil={()=>setCouncilTab("chronicle")} onClose={closeCouncil} onCity={campaign25D?openCity:undefined}
      onFound={campaign25D?crownContinuity?startFoundationSurvey:beginFoundation:undefined}
      onNeighborhoods={campaign25D?()=>openArchitecture(places[0]):undefined}/> : announcement}
    {campaign3D&&!shared&&<iframe ref={map3D} className="campaign-map3d"
      src="/lab-maquete-3d/export-luxo/campanha-render.html" title="Renderização 3D do Vale"
      aria-hidden="true" tabIndex={-1} style={{visibility:activeMap3D?"visible":"hidden"}}/>}
    <canvas ref={canvas} data-map3d={activeMap3D||undefined} data-map25d={activeArtisan||undefined}
      aria-label={activeMap3D?"Mapa 3D do Vale do Rio":activeArtisan?"Mapa artesanal do Vale do Rio":"Mapa isométrico do Vale do Rio"} onPointerDown={handleDown}
      onPointerMove={handleMove} onPointerUp={handleUp}
      onPointerCancel={event => { releasePointer(event.pointerId); cancelDraftDrag(event.pointerId); cancelUrbanGesture(); if(hover) setHover(null); }}
      onLostPointerCapture={event => {
        if(!releasePointer(event.pointerId))return;
        cancelDraftDrag(event.pointerId);
        cancelUrbanGesture();
      }}
      onPointerLeave={() => {if(hover) setHover(null);}} />
    {(ambientEnabled||cityActivity) && <canvas className="valley-ambient" data-city-activity={cityActivity||undefined} ref={ambientCanvas} aria-hidden="true"/>}
    {ambientEnabled && rotors.length>0 && <div className="valley-rotors" ref={rotorLayer} aria-hidden="true">
      {rotors.map(rotor => <span key={rotor.id} hidden><img src={art?.["mill-rotor"]?.url} alt="" draggable={false}/></span>)}
    </div>}
    {campaign&&!activeMap3D&&!campaign25D&&<div className="reign-river-lights" ref={lightLayer} aria-hidden="true">
      {riverLights.map((_,index)=><i key={index}/>)}
    </div>}
    {visit ? <header className="reign-header reign-visit-head">
      <div className="reign-brand"><CrestMark crest={visit.identity.crest}/><span><strong>{visit.identity.name}</strong>
        <small>{[visit.identity.sovereign,visit.title,"Visita"].filter(Boolean).join(" · ")}</small></span></div>
      <button type="button" onClick={()=>{setVisit(null);flyTo(centerCamera(width,height));}}>Voltar ao meu império</button>
    </header> : campaign&&!quiet ? <ReignHeader onReturn={guidedRealm?()=>openCrownPage("today"):undefined} ledger={guidedRealm&&!crownRoom&&!identityOpen&&!reignHome&&!constructionChoice} state={campaign} identity={identity} controls={viewControls}
      onTreasury={()=>openCouncil("treasury")} onIdentity={()=>{choose("select");setLimits(false);setIdentityOpen(true);}}/> :
    <header className="valley-top">
      {!quiet && <div className="valley-title"><h1>{isLaboratory ? "Laboratório do vale" : isGameplay ? "O primeiro reinado" : isLiveShowcase ? "Vale Vivo" : isTerritoryStudy ? "Escala do vale" : SHOWCASE ? "Vale do Rio · Mostra" : "Vale do Rio"}</h1><p className="portrait-hint">Vire a tela para ver mais do vale.</p></div>}
      <div className="valley-view">
        {!quiet&&!isGameplay&&<a className="valley-showcase-link" href="?jogar=1">Jogar o primeiro reinado</a>}
        {!quiet && isTerritoryStudy && !isLiveShowcase && <nav className="valley-study" aria-label="Comparar raio">
          {territoryStudies.map(increase => <a key={increase} className="valley-showcase-link"
            aria-current={territoryStudy === increase ? "page" : undefined}
            href={"?escala="+increase}>{increase ? "+"+increase+"%" : "Atual"}</a>)}
        </nav>}
        {!quiet && !isTerritoryStudy && !isGameplay && <a className="valley-showcase-link" href="?escala=25">Comparar escala</a>}
        {!quiet && !isGameplay && <a className="valley-showcase-link" href={SHOWCASE ? "?mostra=vale" : "?mostra=capital-maxima"}>
          {SHOWCASE ? "Voltar ao vale" : "Ver Capital Máxima"}
        </a>}
        {viewControls}
      </div>
    </header>}
    {!quiet && <>
      {(visit?.places??places).map(city=><button type="button" className="valley-city-label" key={city.id}
        ref={node=>{if(node) cityLabels.current.set(city.id,node);else cityLabels.current.delete(city.id);}}
        style={{left:0,top:0,display:"none"}}
        onClick={()=>visit?flyTo(focus(city.center,1.13)):openCity(city)}>{campaign&&(city.id==="capital"?<Castle aria-hidden="true"/>:<Flag aria-hidden="true"/>)}{city.name}</button>)}
      {shared&&neighbors.map(({slot,realm,city})=>{
        const id=slot+"|"+city.id;
        return <button type="button" className="valley-city-label" data-neighbor={slot} key={id}
          title={shared.state?.allies?.includes(slot)?"Império aliado":undefined} style={{left:0,top:0,display:"none"}} ref={node=>{if(node)sharedMarkers.current.set(id,node);else sharedMarkers.current.delete(id);}}
          onClick={()=>{choose("select");flyTo(focus(city.center,.58),{visitNeighbor:!auditLegacyNeighborFlight});}}>
          {shared.state?.allies?.includes(slot)?<Crown aria-hidden="true"/>:<Flag aria-hidden="true"/>}{city.id==="capital"?realm:city.name}</button>;
      })}
      {campaign&&!visit&&!quiet&&!(guidedRealm&&(editing||urbanMode))&&journeyIds.filter(id=>campaign.adventure.order?.mission===id||campaign.adventure.discoveries[id]||
        expeditionReady&&journeyUnlocked(campaign,id)).map(id=><button key={id}
        ref={node=>{if(node)ruinMarkers.current.set(id,node);else ruinMarkers.current.delete(id);}}
        className="valley-city-label reign-ruin-marker" type="button"
        onClick={()=>{openSection("expedition");setActiveJourney(id);}}>{journeys[id].name}</button>)}
      {!visit&&!quiet&&!editing&&!current&&!urbanMode&&exhibitions.map(({city,records})=><button key={city.id}
        ref={node=>{if(node)exhibitMarkers.current.set(city.id,node);else exhibitMarkers.current.delete(city.id);}}
        className="valley-city-label reign-ruin-marker" type="button"
        onClick={()=>{openSection("book");setBookJourney(records[0]);}}>{records.length>1?records.length+" descobertas em "+city.name:
          records[0]==="bridge"?"Marco da velha ponte":discoveries[campaign!.adventure.discoveries[records[0]]!.object].title}</button>)}
      {campaign&&!visit&&!interior&&(!unifiedMap||!crownRoom)&&!(crownContinuity&&lookingForSite)&&<ReignNavigation compactCrown={unifiedMap} active={activeSection} cities={places} current={selectedCity?.id??visitedCityId} diplomacy={!isLaboratory&&!playtest} directory={expanded}
        onCities={guidedRealm?()=>openCrownPage("cities",undefined,false,true):undefined} pendingCount={proposals.length}
        onReign={campaign25D&&!shared&&!guidedRealm?()=>openCrownPage("today"):undefined}
        onOpen={openSection} onFound={beginFoundation} onCity={id=>{const city=places.find(place=>place.id===id);if(city)openCity(city,{showJourney:true});}}/>}
      {interior&&!ascensionOpen&&<RealmTabs active={interiorTab} onPage={changeRealmTab}/>}
      {crownAreaLinks&&!ascensionOpen&&!guidedRealm&&<CrownShortcuts active={crownEdition?
        courtOpen?"court":adventurePanel==="book"||campaignOpen&&councilTab==="chronicle"?"legacy":
        adventurePanel==="expedition"?"expedition":campaignOpen||adventurePanel==="diplomacy"?"world":"cities":undefined} onPage={openCrownPage} onMap={crownRoom?returnToCrownMap:undefined}/>}
      {mapReady&&reignHome&&campaign&&network&&!quiet&&!visit&&<ReignHome onArmy={(city,order,count)=>changeLayout(old=>{
        if(!old.campaign)return old;
        const stats=realmEconomy(realmOf(old)).find(item=>item.city.id===city);
        if(!stats)return old;
        const next=orderArmy(old.campaign,{id:city,population:old.campaign.residents[city]?.population??0,
          barracks:stats.barracks,specialty:stats.city.specialty,connected:stats.connected,governor:stats.governor},order,count);
        return next===old.campaign?old:{...old,campaign:next};
      },{type:"army",city,order,count})} key={crownCityFocus} panorama={panorama} quickPrice={(city,kind)=>price(newBuilding(kind,city.center))!} soloInfluence={soloInfluence} openInfluence={openInfluence} page={reignPage} citiesFromMap={citiesFromMap} onPage={next=>{setCitiesFromMap(false);setReignPage(next);}}
        accountStatus={shared?undefined:personalOwner?personalStatus:"Salvar na conta"} onWorlds={shared?onWorlds:undefined}
        mode={reignInterface} artPreview={crownArt} artEdition={crownEdition} refined={crownRefinement} continuity={crownContinuity} firstSteps={firstSteps} onFirstSteps={followFirstSteps}
        castleLuxury={castle?.luxury} cityFocus={crownCityFocus} cityFromTrade={crownCityFromTrade}
        cityArt={kind=>pieceThumbnail(art,kind)}
        onGovernor={hero=>{enterReignRoom(()=>openSection("court"));setCourtHero(hero);}}
        onPeople={()=>setDirectory({city:"capital",section:"people"})}
        onWellbeing={city=>setDirectory({city:city.id,section:"overview",wellbeing:true})}
        onRecruit={crew=>changeLayout(old=>old.campaign?{...old,campaign:recruitCrew(old.campaign,realmOf(old),crew)}:old,{type:"crew",crew})}
        onRiver={decideAtRiver} seats={seats} onReply={answerCouncil} onOffice={city=>setDirectory({city:city.id,section:"government"})}
        replySync={shared}
        state={campaign} identity={identity} network={network} council={council} hasGarrison={garrisons(realm).length>0}
        forecastPolicy={(city,policy)=>{
          const before=economy.find(item=>item.city.id===city.id);
          const after=realmEconomy({...realm,council:updatePolicy(council,city.id,policy,places)}).find(item=>item.city.id===city.id);
          return before&&after?{before:mandateProspect(campaign,before),after:mandateProspect(campaign,after)}:undefined;
        }}
        onNeighborhoods={openArchitecture}
        neighborhoodOptions={city=>Object.entries({
          "Praça cívica":quoteUrbanInvestment(campaign,pieces,city,"civic"),
          "Bairro do mercado":quoteUrbanInvestment(campaign,pieces,city,"trade"),
          "Passeio dos jardins":quoteUrbanInvestment(campaign,pieces,city,"gardens"),
        }).filter(([,quote])=>quote.targets.length>0).map(([name])=>name)}
        onDiscovery={id=>{enterReignRoom(()=>openSection("book"));setBookJourney(id);}}
        onExplore={id=>{enterReignRoom(()=>openSection("expedition"));setActiveJourney(id);}}
        onQuickBuild={quickAvailable?(city,kind)=>offerConstruction(city,kind,true):undefined}
        projectBuilding={(city,kind)=>buildingInfluence(campaign,realm,economy,city,newBuilding(kind,city.center))}
        constructionReceipt={currentReceipt&&(!guidedRealm||reignPage==="today"||currentReceipt.page===reignPage)&&<div className="reign-quick-receipt">
          <strong role="status" aria-label={currentReceipt.title}>{guidedRealm?
            <>{name[currentReceipt.piece.kind]} <BuildingBenefits kind={currentReceipt.piece.kind} preview={currentReceipt.impact}
              production={currentReceipt.production}/></>:currentReceipt.title}</strong>
          <button type="button" onClick={undoMapEdit}>Desfazer construção</button>
          <button type="button" onClick={()=>{
            choose("select");
            if(guidedRealm)setMoment(null);
            setVisitedCityId(currentReceipt.city.id);
            setSelected(currentReceipt.piece);
            const size=inValley(()=>footprint(currentReceipt.piece));
            flyTo(focus({x:currentReceipt.piece.x+size.x/2,y:currentReceipt.piece.y+size.y/2},Math.min(.95,height/430)));
          }}>Ver no mapa</button>
          {crownContinuity&&<button type="button" aria-label="Fechar aviso" onClick={()=>setDismissedReceipt(currentReceipt.piece)}><X aria-hidden="true"/></button>}
        </div>}
        works={developmentAdvice(campaign,realm,economy)} proposals={proposals}
        onCities={(city,decisions)=>setDirectory({city:city?.id,section:decisions?"decisions":"overview"})}
        onClose={closeReignHome} onOpen={section=>enterReignRoom(()=>openSection(section))}
        onCouncil={tab=>enterReignRoom(()=>openCouncil(tab))} onCity={city=>openCity(city,{showJourney:true})}
        onProposal={proposal=>enterReignRoom(()=>openCouncil("proposals",proposal.cityId+":"+proposal.kind))}
        onBuild={(city,backToTrade)=>openCity(city,{showJourney:true,build:true,fromDirectory:crownContinuity&&reignPage==="cities",backToTrade})}
        onFound={startFoundationSurvey} onPolicy={changePolicy}/>}
      {visit&&<footer className="reign-footer reign-visit-bottom">
        <select aria-label="Cidade da visita" defaultValue="" onChange={event=>{
          const city=visit.places.find(place=>place.id===event.target.value);
          if(city)flyTo(focus(city.center,1.13));
        }}><option value="" disabled>Visitar cidade</option>{visit.places.map(city=><option value={city.id} key={city.id}>{city.name}</option>)}</select>
        {!!visit.highlights.length&&<details><summary>Marcos deste império</summary>
          <ul>{visit.highlights.map((highlight,i)=><li key={i}>{highlight}</li>)}</ul></details>}
      </footer>}
      {firstSteps&&!guidedRealm&&activeSection==="map"&&!identityOpen&&!lookingForSite&&<section className="reign-first-steps" aria-label="Primeiros passos">
        <p>{firstSteps==="house"?<><strong>Um lugar para chamar de seu</strong><br/>Construa uma casa para ampliar a moradia da Capital.</>:
          <><strong>Sua primeira obra</strong><br/>Visite a Capital e escolha o que fazer com as próximas reservas.</>}</p>
        <button type="button" onClick={followFirstSteps}>{firstSteps==="house"?"Construir uma casa":"Ver como a Capital cresceu"}</button>
        <button type="button" aria-label="Dispensar primeiros passos" onClick={finishFirstSteps}><X/></button>
      </section>}
      <nav className="valley-focus" aria-label="Câmera">
        {!campaign&&<div className="valley-places">
          <button type="button" onClick={() => { choose("select"); setLimits(false); flyTo(centerCamera(width,height)); }}>Vale</button>
          {(SHOWCASE ? showcaseChapters : places.map(city=>({city,label:city.name}))).map(({city,label}) =>
            <button type="button" key={city.id} onClick={()=>{
              if (SHOWCASE) { choose("select"); setLimits(false); flyTo(city.id === "capital" && capitalView ? capitalView : focus(city.center,.9)); }
              else openCity(city);
            }}>{MAXIMUM_CAPITAL && !isLiveShowcase && city.id === "capital" ? "Capital Máxima" : label}</button>)}
        </div>}
        <div className="valley-zoom">
          <button type="button" className="icon-control" aria-label="Afastar" title="Afastar"
            onClick={() => {cancelFlight();setCamera(camera=>({...camera,zoom:boundZoom(camera.zoom/1.25)}));}}><Minus /></button>
          <button type="button" className="icon-control" aria-label="Aproximar" title="Aproximar"
            onClick={() => {cancelFlight();setCamera(camera=>({...camera,zoom:boundZoom(camera.zoom*1.25)}));}}><Plus /></button>
        </div>
      </nav>
      {!visit&&<aside className={courtOpen||campaignOpen||adventurePanel||identityOpen?"valley-panel valley-hall-layer":
        selectedCity&&campaign&&!catalogOpen&&!architectureCity?"valley-panel valley-city-layer":"valley-panel"}
        data-room={ascensionOpen?undefined:courtOpen?"court":campaignOpen?councilTab:adventurePanel??(identityOpen?"identity":undefined)}>
        {campaign&&courtOpen&&<CourtPanel state={campaign} cities={places} council={council} initialGovernor={courtHero}
          onManageCity={unifiedMap?city=>openCrownPage("cities",city):undefined}
          onInvite={hero=>changeLayout(old=>old.campaign?{...old,campaign:inviteHero(old.campaign,hero)}:old,{type:"hire",hero})}
          onAssign={(hero,city)=>changePolicy(city,{...(council[city.id]??defaultPolicy),governor:hero})}
          onVisit={openCity} onClose={closeLinkedRoom} returnLabel={returnRoomLabel}/>}
        {campaign&&(adventurePanel==="expedition"||roomTrail.includes("expedition"))&&<ExpeditionsPanel guided={guidedRealm} refined={crownRefinement} state={campaign} realm={realm} origin={adventureOrigin}
          site={activeJourney} onSite={setActiveJourney}
          hidden={adventurePanel!=="expedition"} returnLabel={returnRoomLabel}
          onRecruit={crew=>changeLayout(old=>old.campaign?{...old,campaign:recruitCrew(old.campaign,realmOf(old),crew)}:old,{type:"crew",crew})}
          onLaunch={(mission,city,hero,crew,objective)=>{changeLayout(old=>old.campaign?{
            ...old,campaign:launchJourney(old.campaign,realmOf(old),mission,city,hero,crew,objective)}:old,{type:"launch",mission,city,hero,crew,objective});feedback("place");}}
          onChoose={choice=>{changeLayout(old=>old.campaign?{...old,campaign:chooseInField(old.campaign,choice)}:old,{type:"field",choice});feedback("place");}}
          onLocate={id=>{returnToReign.current=false;setRoomTrail([]);setAdventurePanel(null);flyTo(focus(expeditionSite(id),.8));}}
          onCourt={()=>openLinkedRoom("court","expedition")} onBook={id=>{openLinkedRoom("book","expedition");setBookJourney(id);}} onClose={closeLinkedRoom}/>}
        {campaign&&adventurePanel==="book"&&<ReignBook state={campaign} realm={realm} identity={identity} account={shared?undefined:cloud.account?.id}
          initialMission={bookJourney} onExhibitCity={id=>{
            const city=places.find(place=>place.id===id);
            if(!city)return;
            choose("select");
            setVisitedCityId(id);
            flyTo(focus(exhibitions.find(item=>item.city.id===id)?.piece??city.center,.95));
          }}
          onExhibit={(mission,id)=>changeLayout(old=>{
            if(!old.campaign)return old;
            const next=exhibitDiscovery(old.campaign,realmOf(old),mission,id);
            const found=next.adventure.discoveries[mission];
            return next!==old.campaign&&found?{...old,campaign:chronicleFact(next,{kind:"exhibit",city:id,hero:found.hero,object:found.object})}:old;
          },{type:"exhibit",mission,city:id})}
          onTitle={title=>changeLayout(old=>old.campaign&&(!title||reignTitles(old.campaign).includes(title))?{
            ...old,campaign:{...old.campaign,adventure:{...old.campaign.adventure,title:title||undefined}}}:old,{type:"title",title})}
          onHighlight={id=>changeLayout(old=>{
            if(!old.campaign)return old;
            const adventure=old.campaign.adventure;
            const highlights=adventure.highlights.includes(id)?adventure.highlights.filter(key=>key!==id):[...adventure.highlights,id].slice(-3);
            return {...old,campaign:{...old.campaign,adventure:{...adventure,highlights}}};
          },{type:"highlight",id})}
          onIdentity={()=>{choose("select");setIdentityOpen(true);}} world={shared?.world} onVisit={isLaboratory||playtest?undefined:()=>openSection("diplomacy")}
          returnLabel={returnRoomLabel} onClose={closeLinkedRoom}/>}
        {campaign&&adventurePanel==="diplomacy"&&(shared?<SharedDiplomacy game={shared} identity={identity} onWorlds={onWorlds??(()=>{})} onVisit={city=>{setAdventurePanel(null);flyTo(focus(city.center,.58));}} onClose={closeLinkedRoom}/>: <DiplomacyPanel cloudSync={cloud} cooperation={cooperation} snapshot={visitSnapshot} identity={identity}
          onVisit={openVisit} onWorldChange={()=>{setSelected(null);setTool("select");flyTo(centerCamera(width,height));}}
          onClose={closeLinkedRoom}/>)}
        {campaign&&expansionOpen&&<ExpansionPanel quote={foundationQuote(campaign,economy)} state={campaign} type={foundingType} onType={setFoundingType} onEconomy={()=>{setExpansionOpen(false);openCrownPage("world")}}
          onClose={()=>setExpansionOpen(false)} onContinue={()=>{setExpansionOpen(false);startFoundationSurvey()}}
          onPrepare={check=>{
            setExpansionOpen(false);
            const city=places.find(p=>p.id===check.city)??places[0];
            if(check.id==="housing")offerConstruction(city,"house",true);
            else if(check.id==="water")offerConstruction(city,"well",true);
            else if(check.id==="supply")offerConstruction(city,"crop",true);
            else if(check.id==="storage")offerConstruction(city,check.building??"granary",true);
            else if(check.id==="governor"||check.id==="council")openCrownPage("court");
            else if(check.id==="routes")openCouncil("network");
            else if(check.id==="colony"||check.id==="people")openCity(city);
            else openCrownPage("world");
          }}/>}
        {campaign&&identityOpen&&<IdentityPanel identity={identity} cities={places} onClose={()=>setIdentityOpen(false)}
          onSave={identity=>{changeLayout(old=>({...old,identity}),shared?{type:"identity",identity}:undefined);setIdentityOpen(false);setMessage("Identidade do império salva.");}}/>}
        {campaign&&campaignOpen&&councilTab!=="ascension"&&<CampaignPanel guided={guidedRealm} refined={crownRefinement} onGovernor={(hero,proposal)=>{openLinkedRoom("court","council");setCouncilProposal(proposal);setCourtHero(hero);}} state={campaign} economy={economy}
          initialProposal={councilProposal}
          sync={shared??(cooperation.active?legacyCooperation:undefined)}
          cityLimit={foundationCityLimit(expanded||Boolean(shared))}
          tab={councilTab} onTab={openCouncilTab}
          treasuryResource={treasuryReturn?.resource}
          treasuryBack={treasuryReturn?.origin?"Voltar às decisões":undefined}
          onReturnFromTreasury={treasuryReturn?returnFromTreasury:undefined}
          onReviewReserve={resource=>{setTreasuryReturn({tab:"proposals",resource});setCouncilTab("treasury");}}
          proposals={proposals} works={developmentAdvice(campaign,realm,economy)}
          castleLuxury={castle ? castle.luxury??"rustic" : undefined}
          onClose={closeCouncil}
          onCity={openCity}
          onExpedition={()=>openLinkedRoom("expedition","council")}
          onReserve={(resource,amount)=>changeLayout(old=>old.campaign?{...old,campaign:{...old.campaign,
            reserve:{...old.campaign.reserve,[resource]:amount}}}:old,{type:"reserve",resource,amount})}
          onApprove={approveDecision}
          onInvest={(target,cityId)=>{
            setCampaignOpen(false);
            if(target==="foundation")guidedRealm?startFoundationSurvey():beginFoundation();
            if(target==="castle"&&castle) {
              choose("select");
              setSelected(castle);
              flyTo(focus({x:castle.x+2,y:castle.y+2},.9));
            }
            if(target==="route") {
              const city=places.find(place=>place.id===cityId);
              toggleRoadMode();
              if(city){
                if(campaign25D&&!shared&&roads.some(road=>road.id===city.id))setRoadSelected(city.id);
                flyTo(focus(city.center,.52));
              }
            }
            if(target==="works") {
              const city=places.find(place=>place.id===cityId);
              if(city) {
                openCity(city,{build:guidedRealm,fromDirectory:guidedRealm});
                if(!guidedRealm&&(!campaign25D||shared)){
                  setCatalogGroup(0);
                  setCatalogOpen(true);
                }
              }
            }
          }}
          onSimulate={isLaboratory?()=>advanceCouncil("simulate"):undefined} onTrade={()=>advanceCouncil("trade")} />}
        {campaign&&limits&&lookingForSite&&<section className={`valley-object valley-foundation${campaign25D?" reign-foundation-charter":""}`}
          data-survey={fullFoundation?survey:undefined} aria-label="Fundar cidade">
          <header><Flag aria-hidden="true"/><div><h2>Fundar cidade</h2>
            <small>{configuringCity?(selectedSuggestion?selectedSuggestion.label+" · "+selectedSuggestion.length+" lotes de estrada":"Terreno livre · 440 lotes"):
              fullFoundation?"440 lotes por cidade":"Prefeitura, casa e estrada"}</small></div>
            {configuringCity&&<button type="button" className="change-site" onClick={()=>setSite(null)}>Trocar terreno</button>}
          </header>
          <ul className="reign-foundation-price" aria-label="Custo da fundação">
            <li><ResourceMark resource="food"/>{foundationCost.food} alimentos</li>
            <li><ResourceMark resource="materials"/>{foundationCost.materials} materiais</li>
            <li><ResourceMark resource="gold"/>{foundationCost.gold} ouro</li>
          </ul>
          {fullFoundation&&!configuringCity&&<div className="reign-foundation-survey">
            {survey==="idle"&&<button type="button" onClick={()=>setSurvey("running")}>Explorar terrenos</button>}
            {survey==="running"&&<p role="status">Procurando terrenos livres e ligações com o Vale…</p>}
            {survey==="done"&&(suggestedSites.length?<ol aria-label="Terrenos sugeridos">{suggestedSites.map(({cell,label,approach,length},index)=>
              <li key={key(cell)}><button type="button" aria-pressed={site?.x===cell.x&&site?.y===cell.y}
                aria-label={(reignInterface?label:"Terreno "+(index+1))+" · Ligação a "+approach+" · cerca de "+length+" lotes"}
                onClick={()=>{
                  setSite({...cell,radius:fullCityRadius});
                  const zoom=Math.min(.37,Math.max(.17,width/2250));
                  const point=focus(cell,zoom);
                  flyTo({...point,x:point.x+width*.12/zoom});
                }}>
                <strong>{reignInterface?label:"Terreno "+(index+1)}</strong>
                {reignInterface&&<small>{length} lotes de estrada</small>}
              </button></li>)}</ol>:<p>Explore outra margem ou escolha um ponto no mapa para consultar a reserva.</p>)}
          </div>}
          {!configuringCity&&<p className="reign-foundation-site" data-site={site?`${site.x},${site.y}`:undefined} data-valid={!!site&&!siteError} role="status">
            {!site?(fullFoundation?"Compare as sugestões ou toque no mapa para escolher outro terreno.":"Toque no mapa em terra firme, perto de uma estrada ou da ponte."):
              siteError||(selectedSuggestion?"Ligação a "+selectedSuggestion.approach+" · cerca de "+selectedSuggestion.length+" lotes de estrada.":"Área livre, com ligação à rede do Vale.")}
          </p>}
          {fullFoundation&&!site&&<p>{reignInterface&&survey==="done"&&suggestedSites.length?"As sugestões têm terra firme e espaço para 440 lotes. Compare a distância da ligação.":"A fundação inclui prefeitura, casa e estrada."}</p>}
          {network&&network.supply-network.demand<.96&&<p>O povoado começa com três moradores e usa cerca de 1 alimento/h.</p>}
          {site&&!siteError&&<label>Nome da cidade<input value={cityName} maxLength={32} enterKeyHint="done"
            onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.blur();}}}
            onChange={e=>setCityName(e.target.value)} /></label>}
          {configuringCity&&<div className="founding-profile">
            <SpecialtyButton city={cityName.trim()} value={foundingType} founding choose={setFoundingType}/>
            <select aria-label="Governador da nova cidade" value={foundingGovernor??""}
              onChange={event=>setFoundingGovernor(event.target.value?event.target.value as Governor:undefined)}>
              <option value="">Sem governador</option>
              {freeGovernors.map(hero=><option key={hero} value={hero}>{governorsFor(campaign)[hero].name}</option>)}
            </select>
            {foundingType&&<small>Tipo permanente após a fundação</small>}
          </div>}
          <div className="valley-actions">
            {(!guidedRealm||configuringCity)&&<button className="reign-foundation-confirm" type="button" disabled={!site||!!siteError||cityName.trim().length<2||!canPay(campaign.stock,foundationCost)}
              onClick={found}>Confirmar fundação</button>}
            <button type="button" onClick={()=>{choose("select");setLimits(false);if(foundationFromReign){setReignPage("today");setReignHome(true);}}}>
              {foundationFromReign&&!configuringCity?"Voltar ao Reinado":"Cancelar"}
            </button>
          </div>
        </section>}
        {!guidedRealm&&catalogOpen && <section className={campaign?"valley-catalog reign-build-catalog":"valley-catalog"} aria-label="Catálogo">
          <header><h2 aria-label={selectedCity?"Construir em "+selectedCity.name:undefined}>Construir
            {selectedCity&&<small className="reign-catalog-city" title={selectedCity.name}>{selectedCity.name}</small>}
          </h2><button ref={catalogBack} className="icon-control" type="button" aria-label={catalogOrigin?"Voltar a Cidades":"Fechar catálogo"}
            onClick={closeCatalog}>{catalogOrigin?<ChevronLeft aria-hidden="true"/>:<X aria-hidden="true"/>}</button></header>
          {campaign&&<div className="reign-catalog-shelf"><div className="valley-actions reign-build-categories" role="group" aria-label="Finalidade da construção">
            {reignCatalog.map((group,index)=><button key={group.label} type="button" aria-label={group.label} aria-pressed={index===catalogGroup}
              onClick={()=>setCatalogGroup(index)}>{crownEdition?compactCatalogLabels[index]:group.label}</button>)}
          </div></div>}
          {campaign&&catalogGroup>=3&&<div className="valley-actions reign-territory-actions">
            <button type="button" onClick={toggleRoadMode}><Route/>Estradas territoriais</button>
            <button type="button" onClick={()=>{choose("select");setLimits(true);}}>Limites</button>
          </div>}
          {(campaign?[reignCatalog[catalogGroup]]:catalog).map(group => <div className="valley-catalog-group" key={group.label}>
            {!campaign&&<h3>{group.label}</h3>}
            <div className="valley-catalog-tiles" role={campaign?"group":undefined} aria-label={campaign?group.label:undefined}>{(editorOpen&&group.label==="Terreno"?[...group.kinds,"garden","formal-garden","fountain"] as Kind[]:group.kinds).map(kind => {
              if (!campaign && kind === "citadel" && castle) return null;
              if(editorOpen&&isRoad(kind))return null;
              const image = pieceThumbnail(art,kind);
              const cost=campaign?buildingCosts[kind]:undefined;
              const unaffordable=!!campaign&&!!cost&&!canPay(campaign.stock,cost);
              const rule=buildingRule(kind);
              const area=footprint({kind,x:0,y:0,facing:0});
              const locked=!!campaign&&!buildingUnlocked(kind,campaign.rank);
              return <button type="button" key={kind} title={rule?.effect??buildingFunction[kind]} disabled={unaffordable||locked}
                onClick={()=>pickCatalogItem(kind)}
                aria-pressed={tool === kind}>
                {campaign?<><span className="reign-build-art">{image&&<img src={image} alt=""/>}</span>
                  <span className="reign-build-card">
                    <strong>{name[kind]}</strong>
                    {rule&&<span className="reign-build-purpose">{rule.effect.split(". ",1)[0]}</span>}
                    <span className="reign-build-meta">
                      {locked&&rule&&<span className="reign-build-requirement">Exige {luxuryLevels[rule.unlock]}</span>}
                      {unaffordable&&!locked&&<span className="reign-build-requirement">Tesouro insuficiente</span>}
                      <span aria-label={area.x+" por "+area.y+" lotes"}>{area.x} × {area.y}</span>
                          {cost&&kind!=="citadel"&&<span className="reign-build-price" aria-label={costLabel(cost)}>
                            {(Object.keys(resources) as Resource[]).filter(resource=>cost[resource]>0).map(resource=><span key={resource}>
                              <ResourceMark resource={resource}/>{cost[resource]}
                            </span>)}
                          </span>}
                    </span>
                  </span>
                </>:<>{image&&<img src={image} alt=""/>}<span>{name[kind]}</span></>}
              </button>;
            })}</div>
          </div>)}
        </section>}
        {limits && !(campaign&&lookingForSite) && <section className="valley-object valley-territory" aria-label="Limites territoriais">
          <div className="reign-panel-header"><h2>Território fixo</h2>{campaign&&<button type="button"
            aria-label="Fechar território" onClick={()=>setLimits(false)}><X/></button>}</div>
          <dl>{places.map(city => <div key={city.id}><dt>{city.name}</dt><dd>{occupiedLots&&`${occupiedLots.get(city.id)} / `}{territoryArea(city)} lotes
            {fullFoundation&&city.wall.radius<fullCityRadius&&" · reserva original"}</dd></div>)}</dl>
          <p>{occupiedLots?"Lotes ocupados / reserva máxima. A vila pode crescer dentro desse limite.":"Área total disponível desde a fundação."}</p>
          {isTerritoryStudy && <>
            <p>Raio {territoryStudy ? "+"+territoryStudy+"%" : "de referência"} em todas as cidades · lote de {lotMeters} × {lotMeters} m.</p>
            <p>Porta comum de referência · {doorHeightMeters.map(m=>m.toLocaleString("pt-BR")).join("–")} m</p>
          </>}
          <p>Corredor mínimo: {expanded?expandedCorridor:minimumCorridor} células.{places.length>1&&" Menor distância no vale: "+
            Math.min(...places.flatMap((city,i)=>places.slice(i+1).map(next=>reservationGap(city.wall,next.wall))))
              .toLocaleString("pt-BR",{maximumFractionDigits:1})+" células."}</p>
          <button type="button" aria-pressed={lookingForSite} onClick={()=>{
            setLookingForSite(!lookingForSite);setSite(null);
          }}>{campaign ? "Escolher local da nova cidade" : "Testar reserva de fundação"}</button>
          {lookingForSite && <p>{site
            ? siteError || "Há espaço para a reserva máxima e o corredor."
            : "Toque no mapa para testar uma reserva do tamanho da Vila do Sul."}</p>}
        </section>}
        {architectureCity && !catalogOpen && !limits && !roadMode && <ArchitecturePanel
          investments={neighborhoodInvestments}
          onClearPreview={()=>setNeighborhoodPreview(undefined)}
          onInvest={id=>investInNeighborhood(architectureCity,id)}
          onReview={reviewNeighborhood}
          onLandmark={(id,landmark)=>{
            const marker=neighborhoodInvestments?.[id].markers.find(item=>item.id===landmark);
            if(!marker)return;
            setNeighborhoodLandmarks(previous=>({...previous,[id]:landmark}));
            reviewNeighborhood(marker.anchor,id);
          }}
          architecture={architecture} city={architectureCity} places={places} rank={campaign?.rank}
          onCity={city=>openArchitecture(city,selectedCity)}
          onClose={campaign?closeArchitecture:undefined}
          onPreference={preference=>changeLayout(old=>({...old,architecture:{...old.architecture,
            preferences:{...old.architecture.preferences,[architectureCity.id]:preference}}}),shared?{type:"architecture",city:architectureCity.id,preference}:undefined)} />}
        {selectedCity && !architectureCity && !catalogOpen && !limits && <CityPanel state={campaign??undefined} people={campaign?.people} guided={guidedRealm} key={selectedCity.id} city={selectedCity} crest={campaign?identity.crest:undefined}
          profile={guidedRealm&&selectedEconomy?townTypes[townType(selectedEconomy)]:undefined}
          onDecisions={guidedRealm?()=>setDirectory({city:selectedCity.id,section:"decisions"}):undefined}
          pendingCount={proposals.filter(entry=>entry.cityId===selectedCity.id).length}
          links={cityLinks} onNetwork={campaign?()=>openCouncil("network"):undefined}
          chronicle={campaign?onReturn=><CityChronicle city={selectedCity} cities={places} state={campaign} onReturn={onReturn}/>:undefined}
          onClose={campaign?()=>setSelectedCity(null):undefined}
          latest={latestDecision?decisionTitle(latestDecision.kind)+" · Dia "+(Math.floor(latestDecision.at/24)+1):undefined}
          policy={council[selectedCity.id] ?? defaultPolicy} council={council} busy={campaign?.adventure.order?.hero}
          life={campaign&&selectedEconomy ? cityStatus(campaign,selectedEconomy) : undefined} rank={campaign?.rank}
          planning={campaign25D&&campaign&&selectedEconomy?{
            stock:campaign.stock,market:selectedEconomy.market,onSelect:kind=>offerConstruction(selectedCity,kind),
            price:kind=>price(newBuilding(kind,selectedCity.center)),
          }:undefined}
          legacy={campaign?.legacyCities.includes(selectedCity.id)}
          report={cityReport(selectedCity,pieces,council[selectedCity.id] ?? defaultPolicy)}
          onChange={policy => changePolicy(selectedCity,policy)} onBuild={() => guidedRealm?openTray(selectedCity,"house"):setCatalogOpen(true)}
          onArchitecture={()=>openArchitecture(selectedCity,selectedCity)}
          onCastle={selectedCity.id === "capital" && castle ? selectCastle : undefined} />}
        {editorOpen&&!guidedRealm&&!roadMode&&!catalogOpen&&!guidedPlacement&&!manualCatalogPlacement&&<nav className="reign-editor-tools" aria-label="Ferramentas de construção">
          {activeArtisan&&<button type="button" aria-pressed={fineSnap} onClick={()=>setFineSnap(!fineSnap)}>Encaixe fino</button>}
          {activeArtisan&&<button type="button" aria-pressed={artisanGroundPick} onClick={()=>setArtisanGroundPick(!artisanGroundPick)}>Selecionar pelo solo</button>}
          <button type="button" onClick={()=>{choose("select");if(catalogGroup===reignCatalog.length-1)setCatalogGroup(0);setCatalogOpen(true);}}>
            {isNative&&<Hammer aria-hidden="true"/>}Peças</button>
          <button type="button" aria-pressed={urbanMode==="street"} onClick={()=>{choose("select");setUrbanMode("street");setUrbanMaterial("road");setUrbanOperation("paint");}}>
            {isNative&&<Route aria-hidden="true"/>}Rua</button>
          <button type="button" aria-pressed={urbanMode==="surface"} onClick={()=>{choose("select");setUrbanMode("surface");setUrbanMaterial("grass");setUrbanOperation("paint");}}>
            {isNative&&<Grid2X2 aria-hidden="true"/>}Pavimento</button>
          <button type="button" onClick={()=>{choose("select");setCatalogGroup(reignCatalog.length-1);setCatalogOpen(true);}}>
            {isNative&&<Sprout aria-hidden="true"/>}Decorar</button>
          <button type="button" aria-label="Ligação territorial" onClick={()=>{choose("select");setRoadMode(true);setSuggesting(!shared);}}>
            {isNative&&<Flag aria-hidden="true"/>}{isNative?"Ligações":"Ligação territorial"}</button>
          <button type="button" disabled={cooperation.active?!cooperation.checkpoint?.mapUndo:!soloLayout.editUndo} onClick={undoMapEdit}>
            {isNative&&<Undo2 aria-hidden="true"/>}Desfazer</button>
          <button type="button" onClick={()=>{choose("select");setEditorOpen(false);}}>{isNative&&<X aria-hidden="true"/>}Sair</button>
        </nav>}
        {urbanMode&&<section data-guided={guidedRealm||undefined} className="valley-object reign-urban-editor" aria-label={curvedStreet?"Traçado de rua":urbanMode==="street"?"Ruas em lote":"Pavimento decorativo"}>
          {guidedRealm?<header>
            <button type="button" aria-pressed={urbanMode==="street"} onClick={()=>{setUrbanMode("street");setUrbanPoints([]);setUrbanMaterial("road");setUrbanOperation("paint");}}>Rua</button>
            <button type="button" aria-pressed={urbanMode==="surface"} onClick={()=>{setUrbanMode("surface");setUrbanPoints([]);setUrbanMaterial("grass");setUrbanOperation("paint");}}>Pavimento</button>
            <button type="button" aria-label="Desfazer" onClick={undoMapEdit} disabled={!soloLayout.editUndo}><Undo2/></button>
            <button type="button" aria-label="Fechar ruas e pavimento" onClick={()=>choose("select")}><X/></button>
          </header>:<h2>{urbanMode==="street"?"Rua":"Pavimento"}</h2>}
          <div className="valley-actions">
            <label>{!guidedRealm&&"Material "}<select aria-label="Material" value={urbanMaterial} onChange={event=>{setUrbanMaterial(event.target.value as UrbanMaterial);setUrbanOperation("paint");}}>
              {(Object.entries(urbanMaterials) as [UrbanMaterial,string][]).filter(([id])=>urbanMode==="street"?id!=="grass":id!=="road")
                .map(([id,label])=><option key={id} value={id} disabled={!!campaign&&!urbanUnlocked(id,campaign.rank)}>
                  {label}{campaign&&!urbanUnlocked(id,campaign.rank)?" · "+luxuryLevels[urbanUnlock[id]]:""}</option>)}
            </select></label>
            <button type="button" aria-pressed={drawStreet} onClick={()=>setDrawStreet(!drawStreet)}>
              {guidedRealm?"Arrastar":urbanMode==="street"?"Desenhar ao arrastar":"Marcar ao arrastar"}</button>
            <button type="button" aria-pressed={urbanOperation==="erase"} onClick={()=>setUrbanOperation(urbanOperation==="erase"?"paint":"erase")}>{guidedRealm?"Apagar":"Apagar trecho"}</button>
          </div>
          {campaign&&urbanOperation==="paint"&&!urbanUnlocked(urbanMaterial,campaign.rank)&&<p>Disponível em {luxuryLevels[urbanUnlock[urbanMaterial]]}.</p>}
          <p>{urbanPlan?urbanPlan.error||urbanPlan.count+" lotes · "+costLabel(urbanPlan.cost):
            urbanMode==="street"?(drawStreet?"Arraste para traçar. Use dois dedos para mover ou aproximar.":"Toque no início e nos pontos do percurso."):
              drawStreet?"Arraste de um canto ao outro.":"Marque os dois cantos da área."}</p>
          {urbanPlan&&!urbanPlan.error&&campaign&&!canPay(campaign.stock,urbanPlan.cost)&&<p>Tesouro insuficiente.</p>}
          <div className="valley-actions">
            <button type="button" onClick={()=>setUrbanPoints([])} disabled={!urbanPoints.length}>Limpar prévia</button>
            <button className="reign-primary" type="button" onClick={applyUrbanEdit} disabled={!urbanPlan||!!urbanPlan.error||!campaign||!canPay(campaign.stock,urbanPlan.cost)||urbanOperation==="paint"&&!urbanUnlocked(urbanMaterial,campaign.rank)}>Aplicar trecho</button>
          </div>
        </section>}
        {roadMode && <section className="valley-object valley-road-panel" aria-label="Estradas territoriais">
          <div className="reign-panel-header"><h2>Estradas</h2>{campaign&&<button type="button"
            aria-label="Fechar estradas" onClick={toggleRoadMode}><X/></button>}</div>
          {!shared&&!roadDraft && <div className="valley-actions">
            {editorAvailable&&<button type="button" aria-pressed={suggesting} onClick={()=>{setSuggesting(true);setStartGate(null);setRoadAlert("");}}>Ligar portões</button>}
            {suggesting&&<button type="button" onClick={()=>{setSuggesting(false);setStartGate(null);setRoadAlert("");}}>Selecionar estrada</button>}
            <button type="button" onClick={()=>{
              setSuggesting(false);setStartGate(null);setRoadDraft({id:crypto.randomUUID(),points:[],material:"earth"});setRoadPoint(null);setRoadAlert("");
            }}>Traçar estrada</button>
            {selectedRoad && <button type="button" onClick={()=>{
              setSuggesting(false);setStartGate(null);setRoadDraft({...selectedRoad,points:[...selectedRoad.points]});setRoadPoint(null);
            }}>Editar traçado</button>}
          </div>}
          {suggesting&&<label>{shared?(startGate?"Cidade de destino":"Cidade de partida"):(startGate?"Portão de destino":"Portão de partida")}
            <select value="" onChange={event=>{const gate=anchors[Number(event.target.value)];if(event.target.value&&gate)chooseGate(gate);}}>
              <option value="" disabled>Escolher portão</option>
              {anchors.map((gate,i)=>gate.gate&&gate.gate!==startGate?.gate?<option key={i} value={i}>
                {places.find(city=>city.id===gate.gate)?.name} · Portão {anchors.slice(0,i+1).filter(a=>a.gate===gate.gate).length}
              </option>:null)}
            </select>
          </label>}
          {(shared||campaign25D)&&!roadDraft&&<div className="valley-actions">{shared&&<button type="button" onClick={()=>{setSuggesting(true);setStartGate(null);}}>Ligar minhas cidades</button>}<label>Via do império<select value={roadSelected??""}
            onChange={event=>setRoadSelected(event.target.value||null)}><option value="">Escolher ligação</option>
            {roads.map((road,index)=>{
              const gates=[...new Set(road.points.flatMap(point=>point.gate?[point.gate]:[]))];
              const endpoints=gates.map(id=>places.find(city=>city.id===id)?.name).filter(Boolean);
              return <option key={road.id} value={road.id}>{endpoints.join(" ↔ ")||"Ligação "+(index+1)}</option>;
            })}
          </select></label>{shared&&<button type="button" onClick={()=>openSection("diplomacy")}>Ligar a outro império</button>}</div>}
          {!roadDraft && !selectedRoad && !suggesting && <p>{shared?"Selecione uma via para melhorar o pavimento.":"Selecione uma estrada no mapa ou trace outra."}</p>}
          {roadDraft && <>
            <p>Total da ligação · {costLabel(routeCost(roads.find(road=>road.id===roadDraft.id)?.material??"earth",roadDraft.material))}</p>
            {draftBridge&&bridgeCost&&<p>Inclui ponte de madeira · {costLabel(bridgeCost)}</p>}
            <p>{shared?"Toque no mapa para incluir curvas entre as duas cidades.":roadPoint===null ? "Marque pontos no mapa. Os portões e as pontes encaixam ao tocar perto." : "Marque a nova posição do ponto."}</p>
            {!!roadDraft.points.length && <div className="valley-actions valley-road-points">{roadDraft.points.map((_,i)=>
              <button key={i} type="button" aria-label={"Mover ponto "+(i+1)} disabled={!!shared&&(i===0||i===roadDraft.points.length-1)} aria-pressed={roadPoint===i}
                onClick={()=>setRoadPoint(roadPoint===i?null:i)}>{i+1}</button>)}</div>}
            <div className="valley-actions">
              <button type="button" onClick={saveRoad} disabled={roadDraft.points.length<2}>Salvar estrada</button>
              <button type="button" onClick={()=>{setRoadDraft(null);setDraftBridge(undefined);setRoadPoint(null);setRoadAlert("");}}>Cancelar</button>
              {roadDraft.points.length>(shared?2:0) && <button type="button" onClick={()=>{
                setRoadDraft({...roadDraft,points:shared?[...roadDraft.points.slice(0,-2),roadDraft.points.at(-1)!]:roadDraft.points.slice(0,-1)});setRoadPoint(null);
              }}>Retirar último ponto</button>}
            </div>
          </>}
          {(roadDraft || selectedRoad) && <fieldset className="valley-stages">
            <legend>Pavimento</legend>
            {campaign&&<p>Cascalho e pavimentos superiores aumentam a renda comercial de cidades conectadas.</p>}
            <div className="valley-actions">{(Object.entries(roadMaterials) as [RoadMaterial,string][]).map(([id,label])=>{
              const before=roads.find(road=>road.id===(roadDraft??selectedRoad)?.id)?.material??"earth";
              const price=routeCost(before,id);
              const locked=!!campaign&&id!==before&&luxuryOrder.indexOf(campaign.rank)<luxuryOrder.indexOf(roadUnlock[id]);
              return <button type="button" key={id} disabled={locked||!!campaign&&!canPay(campaign.stock,price)}
                aria-pressed={(roadDraft??selectedRoad)?.material===id} onClick={()=>changeRoadMaterial(id)}>
                {label}{campaign&&<small>{locked?luxuryLevels[roadUnlock[id]]:costLabel(price)}</small>}
              </button>;
            })}</div>
          </fieldset>}
          {!shared&&selectedRoad && !roadDraft && <button type="button" onClick={()=>{
            changeLayout(old=>({...old,roads:old.roads.filter(r=>r.id!==selectedRoad.id)}),{type:"delete-road",id:selectedRoad.id}); setRoadSelected(null);
          }}>Remover estrada</button>}
          {(roadAlert || draftError) && <p role="alert">{roadAlert || draftError}</p>}
          {!shared&&!roadDraft && selectedRoad && inValley(()=>roadError(selectedRoad,pieces,anchors,places)) &&
            <p>Este trecho precisa ser reconectado.</p>}
        </section>}
        {current && tool!=="move" && !architectureCity && !catalogOpen && !limits && !roadMode && <BuildingPanel guided={guidedRealm}
          orientation={selectedSprites?campaignSpriteView(current,selectedSprites):undefined}
          rotateBridge={activeArtisan&&!cooperation.active&&isBridgeKind(current.kind)&&current.adaptive}
          key={key(current)} piece={current} art={art} state={campaign} city={cityAt(current,places)?.name}
          ascent={campaign&&current.kind==="citadel"?ascensionQuote(campaign,economy,soloInfluence):undefined}
          moving={false} lotMeters={isTerritoryStudy?lotMeters:undefined}
          onClose={()=>choose("select")} onMove={()=>{
            choose("move");
            setDraftFacing(current.facing);setDraftTurn(current.turn??null);
            if(guidedRealm)setTouchPreview({x:current.x,y:current.y,offset:current.offset});
          }}
          onDuplicate={current.kind!=="grass"&&current.kind!=="citadel"&&!isBridgeKind(current.kind)?()=>{
            if(guidedRealm)openTray(placementCity(current)??catalogCity,current.kind,false,false,current);
            else choose(current.kind);
            setDraftFacing(current.facing);setDraftTurn(current.turn??null);
            if(guidedRealm)placementReturn.current={piece:current};
            else setMessage("Escolha um lote para a nova peça. Vale o custo normal de construção.");
          }:undefined}
          onRotate={()=>{
            const nextTurn=selectedSprites?((campaignSpriteTurn(current,selectedSprites)+1)%4 as QuarterTurn):undefined;
            let rotated:Piece={...current,
              facing:nextTurn===undefined?(current.facing===0?1:0):(nextTurn%2 as Piece["facing"]),
              ...(nextTurn!==undefined?{turn:nextTurn}:{})};
            if(activeArtisan&&!cooperation.active&&canPlaceFreely(current.kind)){
              rotated={...rotated,...inValley(()=>recenterFootprint(current,footprint(current),footprint(rotated)))};
              const reason=inValley(()=>validateBuilding(rotated,current));
              if(reason){feedback("blocked",current);setMessage(reason);return;}
              const land=inValley(()=>placementLand(rotated,pieces.filter(piece=>piece!==current)));
              if(setPieces([...land,rotated],undefined,undefined,{...current,type:"move",to:rotated,facing:rotated.facing})){
                setSelected(rotated);feedback("turn",rotated);
                setMessage(nextTurn!==undefined?"Orientação "+nextTurn*90+"°.":"Construção girada.");
              }
              return;
            }
            const others=pieces.filter(piece=>piece!==current);
            const reason=inValley(()=>territoryError(rotated,others,places))||
              (wouldDisconnect([...others,rotated])?"O giro bloqueia uma estrada territorial.":"");
            if(reason){feedback("blocked",current);setMessage(reason);return;}
            feedback("turn",current);
            setPieces(pieces.map(piece=>piece===current?rotated:piece),undefined,undefined,{...current,type:"move",to:rotated,facing:rotated.facing});
            setMessage(isBridgeKind(current.kind)?"Eixo da ponte ajustado.":rotated.facing===1?"Entrada à direita.":"Entrada à esquerda.");
          }}
          onRemove={()=>{
            const next=pieces.filter(piece=>piece!==current);
            if(wouldDisconnect(next)){setMessage("Remova ou redirecione a estrada territorial ligada a esta peça.");return;}
            feedback("move");setRemoved(current);
            setPieces(next,undefined,undefined,{...current,type:"remove"});choose("select");setMessage("Peça removida.");
          }}
          onStage={stage=>changeStage(current,stage)}
          onLuxury={luxury=>{
            feedback("luxury",current);
            changeLayout(old=>{
              const finished=refinishBuilding(old.pieces,current,luxury,old.campaign);
              return finished?{...old,...finished}:old;
            },{...current,type:"luxury",luxury});
          }}
          onOrnament={ornament=>setPieces(pieces.map(piece=>piece===current?{...piece,ornament}:piece),undefined,
            undefined,{...current,type:"ornament",ornament})}
          onAscension={()=>openCouncil("ascension")}
          onExpedition={()=>{setAdventureOrigin(cityAt(current,places)?.id);openSection("expedition");}}/>}
        {editing&&!trayOpen&&(campaign||buildPreview)&&<section className={campaign?"valley-confirm reign-placement":"valley-actions valley-confirm"}
          aria-label="Posicionamento" data-guided={guidedRealm||undefined} data-catalog-placement={manualCatalogPlacement||undefined} data-touch-placement={touchPlacement||undefined}>
          {campaign&&draftLabel&&<div className="reign-placement-copy">
            <strong>{tool==="move"&&!guidedRealm?"Mover "+draftLabel:draftLabel}{draftPrice&&(guidedRealm?<ResourceCost cost={draftPrice} stock={campaign.stock}
              materialRebate={draftDiscount?materialDiscount:undefined}/>:" · "+costLabel(draftPrice))}</strong>
            {guidedRealm&&draftKind&&draftKind!=="select"&&tool!=="move"&&buildingRule(draftKind)?
              <BuildingBenefits kind={draftKind}/>:draftPurpose&&<small className="reign-placement-effect">{draftPurpose}</small>}
            <small role="status" data-invalid={Boolean(previewProblem)}>
              {guidedRealm?(previewProblem||(!buildPreview?"Toque em um lote":unchangedMove?"Arraste ou toque em outro lote":"Arraste para ajustar")):displayPreview?(previewProblem||((draftCity?"Lote em "+draftCity.name:"Lote disponível")+
                (canDropDraft&&touchPlacement?" · arraste para soltar":""))):
                buildOrigin?"Escolha um lote em "+buildOrigin.name:"Escolha um lote no mapa"}
            </small>
          </div>}
          <div className="reign-placement-actions">
            {manualCatalogPlacement&&!guidedRealm&&activeArtisan&&<button type="button" aria-label="Encaixe fino" title="Encaixe fino"
              aria-pressed={fineSnap} onClick={()=>setFineSnap(!fineSnap)}><Grid2X2 aria-hidden="true"/></button>}
            {buildOrigin&&tool!=="move"&&(guidedRealm||!crownManualReturn||!catalogOrigin||buildPreview)&&<button type="button" className="reign-placement-catalog" aria-label="Trocar obra" title="Trocar obra"
              onClick={()=>reopenCityCatalog(buildOrigin)}><Grid2X2 aria-hidden="true"/>{guidedRealm&&"Trocar"}</button>}
            {campaign&&rotateDraft&&<button type="button" onClick={rotatePreview} title="Girar" aria-label="Girar prévia"><RotateCw aria-hidden="true"/>{guidedRealm?"Girar":!campaign25D&&(touchPlacement?"Girar":"Girar prévia")}</button>}
            <button ref={placementBack} type="button" aria-label={guidedRealm?"Cancelar posicionamento":crownManualReturn&&catalogOrigin&&!buildPreview?"Voltar ao catálogo":
              touchPlacement?(buildPreview?"Cancelar posicionamento":"Sair do posicionamento"):undefined} onClick={cancelPlacement}>
              {!guidedRealm&&crownManualReturn&&catalogOrigin&&!buildPreview?<ChevronLeft aria-hidden="true"/>:
                guidedRealm?<><X aria-hidden="true"/>Cancelar</>:touchPlacement?<X aria-hidden="true"/>:campaign&&!buildPreview?"Selecionar":"Cancelar"}
            </button>
            {(buildPreview||(touchPlacement&&campaign))&&<button type="button" className="reign-primary" disabled={!buildPreview||Boolean(previewProblem)||!!unchangedMove}
              onClick={() => {if(buildPreview)place(buildPreview);}}>{touchPlacement&&<Check aria-hidden="true"/>}Posicionar</button>}
          </div>
        </section>}
        {!crownRoom&&!lookingForSite&&!editorOpen&&soloLayout.editUndo&&!cooperation.active&&!current&&tool==="select"&&!catalogOpen&&!roadMode&&
          <button type="button" onClick={undoMapEdit}><Undo2/>Desfazer edição</button>}
        {removed && ((cooperation.active&&!editorAvailable)||!campaign) && tool === "select" && !current && !catalogOpen && <button type="button" onClick={() => {
          const reason = inValley(()=>territoryError(removed,pieces,places)) ||
            (wouldDisconnect([...pieces,removed]) ? "O local agora faz parte de uma estrada territorial." : "");
          if (reason) { setMessage(reason); return; }
          setPieces([...pieces,removed],undefined,undefined,{...removed,type:"undo"}); setRemoved(null); setMessage("Peça restaurada.");
        }}><Undo2 />Desfazer remoção</button>}
        {!campaign&&<nav className="valley-actions valley-tools" aria-label="Edição">
          <button type="button" className="icon-control" aria-label="Selecionar" title="Selecionar"
            onClick={() => choose("select")} aria-pressed={tool === "select"}><MousePointer2 /></button>
          <button type="button" className="icon-control" aria-label="Estradas territoriais" title="Estradas territoriais"
            aria-pressed={roadMode} onClick={toggleRoadMode}><Route /></button>
          <button type="button" className="icon-control" aria-label="Arquitetura do império" title="Arquitetura do império"
            aria-pressed={Boolean(architectureCity)} onClick={()=>architectureCity ? setArchitectureCity(null) :
              openArchitecture(selectedCity ?? cities[0])}><Landmark /></button>
          <button type="button" aria-expanded={limits} onClick={() => { setCampaignOpen(false);setRoadMode(false); setRoadDraft(null); setArchitectureCity(null); setCatalogOpen(false); setLimits(!limits); }}>Limites</button>
          <button type="button" aria-expanded={catalogOpen} aria-label="Construir"
            onClick={() => { setCampaignOpen(false);setRoadMode(false); setRoadDraft(null); setArchitectureCity(null); setLimits(false); setCatalogOpen(!catalogOpen); }}><Hammer />
            {tool === "select" || tool === "move" ? "Construir" : name[tool]}</button>
        </nav>}
        <p role="status">{artFailed ? "As peças do vale não carregaram. Reabra esta tela." : !art ? "Carregando o vale…" :
          saveUnavailable ? "Salvamento local indisponível." : cooperation.active&&cooperation.message&&
          !(campaignOpen&&cooperation.message===(shared??legacyCooperation).decisionError) ? cooperation.message : message ||
          (!campaign&&buildPreview?(previewProblem||"Confira o lote e toque em Posicionar."):"")}</p>
      </aside>}
    </>}
    {trayOpen&&inspectedPiece&&<BuildingDetails kind={inspectedPiece.kind} piece={inspectedPiece}
      city={placementCity(inspectedPiece)?.name} image={pieceThumbnail(art,inspectedPiece.kind)}
      close={()=>setInspectedPiece(undefined)}/>}
    {trayOpen&&!quiet&&campaign&&tool!=="select"&&tool!=="move"&&<RealmCatalog kind={tool} groups={reignCatalog} index={catalogGroup}
      onGroup={index=>{
        setCatalogGroup(index);
        const items=reignCatalog[index].kinds;
        selectTrayKind(index===0?"house":items.find(item=>buildingUnlocked(item,campaign.rank)&&item!=="citadel")??items[0]);
      }}
      city={catalogCity.name} specialty={catalogCity.specialty} quota={kind=>{
        const district=districtFor(kind);return district?{used:districtUsage(catalogCity,district,pieces),max:districtLimit(catalogCity,district)}:undefined;
      }} state={campaign} shared={!!shared}
      price={kind=>price(newBuilding(kind,catalogCity.center))}
      influenceGain={kind=>buildingInfluence(campaign,realm,economy,catalogCity,newBuilding(kind,catalogCity.center))}
      thumbnail={kind=>pieceThumbnail(art,kind)} onPick={selectTrayKind} onClose={closeCatalog}
      onRoad={toggleRoadMode} onStreets={()=>{
        choose("select");setEditorOpen(true);setUrbanMode("street");setUrbanMaterial("road");setUrbanOperation("paint");
      }} onLimits={()=>{choose("select");setLimits(true);}} castle={!!castle}
      onCastle={selectCastle} onUnlock={()=>openCrownPage("legacy")}
      onQuick={()=>commitTray(true)} onPlace={()=>commitTray(false)} onRotate={rotateDraft?rotatePreview:undefined}
      hasLot={!!buildPreview} problem={constructionError||previewProblem||""} placed={trayResult}
      onUndo={currentReceipt?()=>{undoMapEdit();trayClick.current=0;setTrayResult("Construção desfeita");setConstructionError("");}:undefined}/>}
    {directory&&guidedRealm&&campaign&&network&&<CityDirectory seats={seats} onReply={answerCouncil} replySync={shared}
      onResident={orderResident} residentError={shared?.decisionError} focus={directory} state={campaign} network={network} council={council}
      onClose={()=>setDirectory(undefined)} onPage={changeRealmTab}
      onPolicy={changePolicy} onFound={startFoundationSurvey}
      onReserve={(city,resource)=>{
        openCouncil("treasury");
        setTreasuryReturn({tab:"proposals",resource,origin:{city:city.id,home:reignHome,mapCity:selectedCity??null}});
      }}
      onRename={(city,name)=>{
        const next={...identity,cityNames:{...identity.cityNames,[city.id]:name}};
        changeLayout(old=>({...old,identity:next}),shared?{type:"identity",identity:next}:undefined);
      }}
      onSpecialize={(city,specialty)=>changeLayout(old=>{
        if(!old.campaign||city.id==="capital")return old;
        const foundations=specialize(old.campaign.foundations,city.id,specialty);
        return foundations===old.campaign.foundations?old:{...old,campaign:{...old.campaign,foundations}};
      },{type:"specialize",city:city.id,specialty})}
      onVisit={city=>openCity(city,{showJourney:true})}
      onBuild={city=>openCity(city,{build:true,fromDirectory:true})}/>}
    {constructionChoice&&campaign&&<ConstructionChoice title={name[constructionChoice.kind]} city={constructionChoice.city.name}
      compact={guidedRealm?{kind:constructionChoice.kind,price:choiceCost,stock:campaign.stock,specialty:constructionChoice.city.specialty,
        preview:buildingInfluence(campaign,realm,economy,constructionChoice.city,newBuilding(constructionChoice.kind,constructionChoice.city.center))}:undefined}
      effect={buildingRule(constructionChoice.kind)?.effect} cost={choiceCost?costLabel(choiceCost):"Sem custo"}
      image={pieceThumbnail(art,constructionChoice.kind)} error={constructionError}
      affordable={!choiceCost||canPay(campaign.stock,choiceCost)}
      onQuick={confirmQuickConstruction} onClose={()=>setConstructionChoice(undefined)}
      onManual={()=>planCityBuilding(constructionChoice.city,constructionChoice.kind)}/>}
  </main></RealmStockContext.Provider>;
}

const mainRoot=document.getElementById("imperio");

async function mountReign(root:HTMLElement) {
  if(!privateCrown&&campaign25D&&!playtest&&!largo&&campaignQuery.get("perfil")==="conta"){
    try{
      const owner=(await getSupabaseBrowserClient().auth.getSession()).data.session?.user.id;
      if(!owner)throw Error("Sem sessão");
      const saved=readSave(memberKey(owner));
      if(!saved&&campaignQuery.get("novo")==="1"&&!await readCloud(owner)){
        link(owner,0,"");
      }else if(!readSavedLayout(saved,true))throw Error("Sem partida");
      personalOwner=owner;
      SAVE_KEY=memberKey(owner);
    }catch{
      location.replace("./conta.html");
      return;
    }
  }
  if(capitalPlaytest&&!localStorage.getItem(SAVE_KEY)){
    try {
      const response=await fetch("./prototype/playtest-capital/"+capitalPlaytest+".json");
      if(!response.ok)throw new Error("Cenário indisponível");
      const initial=await response.json();
      if(!readSavedLayout(initial,true))throw new Error("Cenário inválido");
      localStorage.setItem(SAVE_KEY,JSON.stringify({...initial,campaign:{...initial.campaign,settledAt:Date.now()}}));
    }catch{
      root.textContent="Não foi possível abrir este cenário. Volte à seleção de playtest e tente novamente.";
      return;
    }
  }
  createRoot(root).render(renderAudit ? <Profiler id="Vale" onRender={(_,__,duration)=>{
    if(diagnosticMode&&renderAudit.commits.length>=4096)renderAudit.commits.splice(0,1024);
    renderAudit.commits.push({at:performance.now(),duration});
  }}><Imperio /></Profiler> : <Imperio />);
}

if(mainRoot)void mountReign(mainRoot);
