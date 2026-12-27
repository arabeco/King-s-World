import { extendedValley, extendedValleySize, publishedGeography, type ValleySeed } from "./valleyGeography";
import { lakeEdge, type ValleyLake } from "./sharedValleyWater";
import { isGameplay, isTerritoryStudy, isUrbanProof, previewGeography, riverShift, urbanProjectionHeight } from "./territoryStudy";
import { buildingRule, extraBuilding, extraBuildings, type NewBuildingKind } from "./buildingCatalog";
import { footprintBounds, footprintsOverlap, lotsTouched } from "./placementGeometry";

export type Cell = { x: number; y: number };
export type Kind = NewBuildingKind | "grass" | "house" | "townhouse" | "mill" | "forge" | "hall" | "tree" | "crop" | "road" | "stone" | "bridge" | "stone-bridge" | "shrub" | "rock" | "fountain" | "stall" | "garden" | "flowers" | "granary" | "library" | "market" | "infirmary" | "orchard" | "monument" | "outcrop" | "conifers" | "palace" | "citadel" | "cathedral" | "guildhall" | "noblehouse" | "marble-fountain" | "bronze-statue" | "formal-garden" | "cypress" | "water-garden" | "marble" | "inlaid-stone";
export type Stage = "rustic" | "developed" | "prosperous";
export const stages: Record<Stage, string> = { rustic: "Rústico", developed: "Desenvolvido", prosperous: "Próspero" };
export const ornaments = { plain: "Sem estandarte", teal: "Verde-azulado", wine: "Vinho" } as const;
export type Ornament = keyof typeof ornaments;
export const luxuryLevels = {
  rustic: "Rústico", prosperous: "Próspero", noble: "Nobre", royal: "Real", imperial: "Imperial",
} as const;
export type Luxury = keyof typeof luxuryLevels;
export const hasLuxuryArt = (kind: Kind) => kind === "house" || kind === "hall" || kind === "citadel";
export const supportsLuxury = (kind: Kind) => !!buildingRule(kind);
export type QuarterTurn = 0|1|2|3;
export type Piece = Cell & { kind: Kind; facing: 0 | 1; stage?: Stage; appearanceStage?: Stage; ornament?: Ornament; luxury?: Luxury; natural?: true; surface?: true; adaptive?: true; offset?:Cell; turn?:QuarterTurn };
export type Camera = { x: number; y: number; zoom: number };

const legacyMapSize = isTerritoryStudy || isGameplay ? 66 : 48;
export const valleySize=(seed?:ValleySeed)=>seed?.version===3?extendedValleySize:legacyMapSize;
export let SIZE = legacyMapSize;

export function expandLegacyPoint<T extends Cell>(point: T): T {
  if (point.x>=20) return { ...point,x:point.x+8 };
  if (point.y>=26) return { ...point,y:point.y+9 };
  return point;
}

// The extra surface cells are short approaches at the new gates.
export const extendedApproaches: Piece[] = [
  {x:26,y:16,kind:"road",facing:0}, {x:27,y:16,kind:"road",facing:0},
  {x:7,y:34,kind:"road",facing:0},
];
export const HALF_WIDTH = 36;
export const HALF_HEIGHT = urbanProjectionHeight;
export const bridgeSpan = isUrbanProof ? 6 : 4;
export const name = {
  ...Object.fromEntries(Object.entries(extraBuildings).map(([id,entry])=>[id,entry.name])),
  house: "Casa rural", townhouse: "Casa urbana", mill: "Moinho", forge: "Forja", hall: "Prefeitura",
  grass: "Grama", tree: "Carvalho", crop: "Fazenda", road: "Caminho de terra", stone: "Calçamento", bridge: "Ponte de madeira", "stone-bridge": "Ponte de pedra",
  granary: "Celeiro", library: "Biblioteca", market: "Mercado", infirmary: "Enfermaria",
  orchard: "Pomar", monument: "Monumento", outcrop: "Afloramento rochoso", conifers: "Pinheiros",
  marble:"Lajes de mármore", "inlaid-stone":"Calçada com embutidos",
  palace:"Palácio", citadel:"Castelo Real", cathedral:"Catedral", guildhall:"Casa das guildas", noblehouse:"Mansão",
  "marble-fountain":"Fonte de mármore", "bronze-statue":"Monumento equestre", "formal-garden":"Jardim formal",
  cypress:"Cipreste", "water-garden":"Lago natural",
  shrub: "Arbusto", rock: "Pedras", fountain: "Fonte", stall: "Banca de mercado", garden: "Jardim", flowers: "Flores silvestres",
} as Record<Kind,string>;
export const hasStageArt = (kind: Kind) => ["house", "townhouse", "mill", "forge", "hall"].includes(kind);
export const hasDevelopment = (kind: Kind) => hasStageArt(kind)||!!buildingRule(kind)?.develop;
export const canTurn = (kind: Kind) => !!extraBuilding(kind)||hasStageArt(kind) || ["granary", "library", "market", "infirmary", "palace", "citadel", "cathedral", "guildhall", "noblehouse"].includes(kind);
export const isBridgeKind = (kind: Kind) => kind === "bridge" || kind === "stone-bridge";
export const isSurface = (piece: Piece) => piece.surface===true && (piece.kind==="grass" || piece.kind==="stone" || piece.kind==="marble" || piece.kind==="inlaid-stone");
export const isRoad = (kind: Kind) => kind === "road" || kind === "stone" || kind === "marble" || kind === "inlaid-stone";
export const canPlaceFreely = (kind:Kind) => !isRoad(kind)&&!isBridgeKind(kind);

type Seed = [Kind, number, number, (0 | 1)?];
const townhouses: Cell[] = [
  ...[8, 9, 10, 11, 12].map(x => ({ x, y: 10 })),
  ...[8, 9, 10, 13].map(x => ({ x, y: 12 })),
  { x: 8, y: 14 }, { x: 9, y: 15 }, { x: 8, y: 17 }, { x: 9, y: 18 },
  ...[11, 12, 13].map(x => ({ x, y: 18 })),
  ...[8, 9, 10, 11].map(x => ({ x, y: 21 })),
  { x: 11, y: 9 }, { x: 13, y: 19 },
  { x: 24, y: 14 }, { x: 26, y: 19 }, { x: 30, y: 15 },
];
const cottages: Cell[] = [
  ...[10, 13, 17, 19].flatMap(y => [5, 6].map(x => ({ x, y: x === 5 && y === 10 ? 11 : y }))),
  ...[17, 18].map(y => ({ x: 22, y })),
  { x: 24, y: 15 }, { x: 25, y: 15 },
  ...[25, 26, 28].map(x => ({ x, y: 14 })),
  ...[24, 25, 26, 28].map(x => ({ x, y: 17 })),
  { x: 24, y: 19 },
];

const structural: Seed[] = [
  ["hall", 11, 12], ["forge", 8, 18, 1], ["forge", 27, 18, 1],
  ["mill", 25, 21], ["mill", 30, 21, 1], ["bridge", 16, 16],
  ["house", 8, 26], ["house", 9, 27, 1], ["house", 11, 28], ["house", 8, 30, 1], ["stall", 9, 29],
  ["fountain", 11, 15], ["stall", 10, 14], ["stall", 12, 17],
  ["stall", 26, 15], ["garden", 10, 17], ["garden", 13, 14],
  ["garden", 12, 19], ["garden", 26, 12], ["garden", 27, 17],
  ["crop", 24, 23], ["crop", 27, 22], ["crop", 26, 25], ["crop", 30, 17],
  ["tree", 3, 10], ["tree", 5, 8], ["tree", 10, 8], ["tree", 13, 8],
  ["tree", 13, 22], ["tree", 9, 23], ["tree", 15, 23], ["tree", 4, 20], ["tree", 6, 23],
  ["tree", 21, 12], ["tree", 22, 21], ["tree", 30, 11], ["tree", 31, 13],
  ["tree", 8, 27], ["tree", 10, 26], ["shrub", 10, 29], ["flowers", 9, 30],
  ["tree", 4, 24], ["tree", 6, 24], ["tree", 10, 24], ["tree", 12, 24], ["tree", 14, 25],
  ["tree", 13, 27], ["tree", 14, 28], ["tree", 5, 29], ["tree", 5, 31], ["tree", 12, 32],
  ["tree", 31, 19], ["tree", 23, 25], ["tree", 28, 25], ["tree", 32, 25],
  ["shrub", 4, 9], ["shrub", 5, 12], ["shrub", 8, 8], ["shrub", 9, 13],
  ["shrub", 15, 11], ["shrub", 15, 17], ["shrub", 17, 22], ["shrub", 21, 20],
  ["shrub", 28, 21], ["shrub", 31, 21], ["shrub", 32, 22],
  ["rock", 5, 26], ["rock", 13, 29], ["rock", 15, 25], ["rock", 4, 13], ["rock", 15, 13], ["rock", 15, 21], ["rock", 21, 18], ["rock", 32, 20],
  ["flowers", 6, 27], ["flowers", 10, 30], ["flowers", 4, 17], ["flowers", 8, 22], ["flowers", 14, 23], ["flowers", 21, 14], ["flowers", 26, 24],
];

const surface = new Map<string, Piece>();
function pave(x: number, y: number, kind: "road" | "stone") {
  surface.set(key({ x, y }), { x, y, kind, facing: 0 });
}
for (let x = 4; x <= 15; x++) pave(x, 16, "stone");
for (let y = 9; y <= 22; y++) for (const x of [7, 14]) pave(x, y, "stone");
for (let x = 7; x <= 14; x++) for (const y of [11, 20]) pave(x, y, "stone");
for (let y = 14; y <= 17; y++) for (let x = 10; x <= 13; x++) pave(x, y, "stone");
for (let x = 20; x <= 31; x++) pave(x, 16, "road");
for (let y = 12; y <= 23; y++) pave(23, y, "road");
for (let y = 13; y <= 20; y++) pave(29, y, "road");
for (let x = 23; x <= 29; x++) for (const y of [13, 20]) pave(x, y, "road");
for (let y = 20; y <= 25; y++) pave(29, y, "road");
for (let y = 23; y <= 30; y++) pave(7, y, "road");
for (let x = 8; x <= 10; x++) pave(x, 28, "road");
for (const [kind, x, y] of structural) if (kind === "fountain" || kind === "stall" || kind === "garden") surface.delete(key({ x, y }));

export const startingPieces: Piece[] = [
  ...townhouses.map((cell): Piece => ({ ...cell, kind: "townhouse", facing: (cell.x + cell.y) % 2 ? 1 : 0,
    stage: cell.x < 15 && (cell.x + cell.y) % 3 === 0 ? "prosperous" : "developed" })),
  ...cottages.map((cell): Piece => ({ ...cell, kind: "house", facing: (cell.x + cell.y) % 2 ? 1 : 0,
    stage: (cell.x + cell.y) % 3 === 0 ? "developed" : "rustic" })),
  ...structural.map(([kind, x, y, facing = 0]): Piece => {
    const stage = !canTurn(kind) ? undefined : kind === "hall" ? "prosperous" : y > 24 ? "rustic" : "developed";
    return { kind, x, y, facing, stage };
  }),
  ...surface.values(),
].map(expandLegacyPoint).concat(extendedApproaches);

export function key({ x, y }: Cell) { return x + "," + y; }
export const inMap = ({ x, y }: Cell) => x >= 0 && x < SIZE && y >= 0 && y < SIZE;

export function footprint(piece:Piece): Cell {
  const {kind,facing}=piece;
  const extra=extraBuilding(kind);
  if(extra) {
    const [x,y]=extra.size;
    return facing?{x:y,y:x}:{x,y};
  }
  if (isBridgeKind(kind)) {
    const span=piece.adaptive||isUrbanProof?crossingSpan(piece,piece.adaptive?facing:0)??bridgeSpan:bridgeSpan;
    return piece.adaptive&&facing?{x:1,y:span}:{x:span,y:1};
  }
  if (kind === "palace") return {x:3,y:3};
  if (kind === "citadel") return {x:5,y:5};
  if (kind === "water-garden") return {x:4,y:3};
  if (kind === "cathedral") return facing ? {x:3,y:2} : {x:2,y:3};
  if (["hall", "crop", "orchard", "market", "outcrop", "marble-fountain", "formal-garden"].includes(kind)) return { x: 2, y: 2 };
  if (kind === "forge" || kind === "guildhall" || kind === "granary" || kind === "library" || kind === "infirmary") return facing ? { x: 1, y: 2 } : { x: 2, y: 1 };
  return { x: 1, y: 1 };
}

export function cellsOf(piece: Piece) {
  return lotsTouched(footprintBounds(piece,footprint(piece)));
}

export function riverBank(y: number, side: -1 | 1) {
  const g=previewGeography;
  const along=y-16.5;
  if(geography){
    // Leave the founding crossing and its approaches compatible with the starting town.
    const blend=Math.max(0,Math.min(1,(Math.abs(along)-1.5)/6));
    const center=18.15+riverShift+(1-blend)*(1.25*Math.sin(along*.33)+.24*Math.sin(along*.82))+
      blend*(geography.drift*Math.sin(along*.28+geography.phase)+1.45*Math.sin(along*.12-geography.phase));
    const half=.87+(geography.width-.87)*blend+.13*Math.cos(y*.71)+blend*.18*Math.sin(y*.42+geography.phase);
    const clearance=Math.max(0,Math.min(1,(30-y)/4));
    const approach=Math.max(0,26.8+half-center)*clearance;
    const expanded=landscape?.river(y);
    const blendOut=Math.max(0,Math.min(1,(y-23)/23));
    const transition=expanded?blendOut*blendOut*(3-2*blendOut):0;
    const bank=center+approach+side*half;
    return bank+(expanded?transition*(expanded.center+side*expanded.half-bank):0)+.07*Math.sin(y*4.2+side);
  }
  const center=18.15+riverShift+(g?g.meander*(Math.sin(along*g.rhythm+g.phase)-Math.sin(g.phase)):
    1.25*Math.sin(along*.33))+.24*Math.sin(along*.82);
  const halfWidth=previewGeography?.riverHalf ?? (isUrbanProof?1.88+.24*Math.cos((y-16.5)*.31):.87);
  return center + side * (halfWidth + 0.12 * Math.cos(y * 0.71)) + 0.07 * Math.sin(y * 4.2 + side);
}

export function isRiver({ x, y }: Cell) {
  return x + 0.5 > riverBank(y + 0.5, -1) && x + 0.5 < riverBank(y + 0.5, 1);
}

export function crossingSpan(cell:Cell,facing:0|1=0) {
  if(!inMap(cell)||isRiver(cell))return;
  for(let step=1;step<=10;step++){
    const next={x:cell.x+(facing?0:step),y:cell.y+(facing?step:0)};
    if(!inMap(next))return;
    if(!isRiver(next))return step>1?step+1:undefined;
  }
}

export const isLandscapeDecoration=(kind:Kind)=>["tree","conifers","shrub","rock","outcrop","cypress","flowers","water-garden"].includes(kind);
export const isNaturalVegetation=(piece:Piece)=>piece.natural===true&&["tree","shrub","conifers","flowers"].includes(piece.kind);

const originalPond = previewGeography?.lake ?? { x:37.7+riverShift, y:isTerritoryStudy || isGameplay ? 3.2 : 5.2, rx:4.1, ry:2.85 };

export let pond=originalPond;
let geography:ReturnType<typeof publishedGeography>|undefined;
let landscape:ReturnType<typeof extendedValley>|undefined;
const expandedCache=new WeakMap<ValleySeed,ReturnType<typeof extendedValley>>();
export let geographyKey="";
const geographyCache=new WeakMap<ValleySeed,ReturnType<typeof publishedGeography>>();
export function withValleyGeography<T>(seed:ValleySeed|undefined, work:()=>T):T {
  const prior=geography,priorPond=pond,priorKey=geographyKey,priorSize=SIZE,priorLandscape=landscape;
  if(seed&&seed.version>=2){
    geography=geographyCache.get(seed)??publishedGeography(seed);
    geographyCache.set(seed,geography);
    geographyKey=seed.version+":"+seed.seed;
  }else{
    geography=undefined;
    geographyKey="";
  }
  landscape=undefined;
  if(seed?.version===3){
    landscape=expandedCache.get(seed)??extendedValley(seed);
    expandedCache.set(seed,landscape);
  }
  SIZE=valleySize(seed);
  pond=landscape?.lakes[0]??geography?.lake??originalPond;
  try{return work();}
  finally{geography=prior;pond=priorPond;geographyKey=priorKey;SIZE=priorSize;landscape=priorLandscape;}
}

export const activeLakes=():ValleyLake[]=>landscape?.lakes??[{...pond,phase:0,ragged:0}];

export function inPond(x: number, y: number) {
  if(landscape)return landscape.lakes.some(lake=>{
    const dx=(x-lake.x)/lake.rx,dy=(y-lake.y)/lake.ry;
    return Math.hypot(dx,dy)<=lakeEdge(lake,Math.atan2(dy,dx));
  });
  return ((x-pond.x)/pond.rx)**2 + ((y-pond.y)/pond.ry)**2 <= 1;
}

export const forestEdges: Piece[] = [
  [3,4,"conifers"],[5,5,"conifers"],[4,6,"outcrop"],[2,7,"conifers"],
  [9,3,"outcrop"],[11,4,"conifers"],[12,5,"conifers"],[8,6,"rock"],
  [23,4,"conifers"],[25,5,"conifers"],[31,9,"conifers"],[33,8,"outcrop"],
  [32,3,"conifers"],[35,4,"conifers"],[34,11,"conifers"],[34,13,"conifers"],
  [15,28,"conifers"],[15,30,"outcrop"],[17,32,"conifers"],[11,34,"conifers"],
  [22,31,"conifers"],[24,32,"conifers"],[25,34,"outcrop"],
].map(([x,y,kind]): Piece => expandLegacyPoint({ x:x as number, y:y as number, kind:kind as Kind, facing:0 }));
export const corridorScenery: Piece[] = [
  [22,20,"tree"],[23,21,"conifers"],[24,19,"tree"],[25,20,"shrub"],
  [23,13,"tree"],[21,9,"conifers"],[25,10,"outcrop"],[26,13,"flowers"],
  [10,29,"tree"],[11,31,"conifers"],[12,32,"outcrop"],[9,34,"flowers"],
  [3,30,"conifers"],[4,33,"tree"],[13,37,"tree"],[16,31,"rock"],
].map(([x,y,kind]): Piece => ({x:x as number,y:y as number,kind:kind as Kind,facing:0}));

export function placementError(piece: Piece, pieces: Piece[], allowPond = false) {
  const bounds=footprintBounds(piece,footprint(piece));
  if(!inMap(piece)||bounds.right>SIZE||bounds.bottom>SIZE)return "Escolha um local dentro do vale.";
  const cells = cellsOf(piece);
  const wet = cells.map(isRiver);
  if (isBridgeKind(piece.kind)) {
    if ((piece.adaptive&&!crossingSpan(piece,piece.facing)) || wet[0] || wet.at(-1) || wet.slice(1,-1).some(value=>!value)) return "A ponte precisa apoiar as duas pontas em terra.";
  } else if(!Number.isInteger(piece.x)||!Number.isInteger(piece.y)){
    const depth=bounds.bottom-bounds.top;
    const steps=Math.ceil(depth*8);
    for(let row=0;row<=steps;row++){
      const y=bounds.top+depth*row/steps;
      if(bounds.right>riverBank(y,-1)&&bounds.left<riverBank(y,1))return "Escolha um local em terra.";
    }
    if(!allowPond&&activeLakes().some(lake=>inPond(
      Math.max(bounds.left,Math.min(lake.x,bounds.right)),Math.max(bounds.top,Math.min(lake.y,bounds.bottom)))))
      return "Escolha um local em terra.";
  } else if(wet.some(Boolean)||(!allowPond&&cells.some(({x,y})=>inPond(x+.5,y+.5))))return "Escolha um local em terra.";
  const surface=isSurface(piece);
  return pieces.some(prior=>isSurface(prior)===surface&&footprintsOverlap(bounds,footprintBounds(prior,footprint(prior))))
    ? "Este espaço já está ocupado." : "";
}

export function constructionSiteError(piece: Piece,pieces: Piece[]) {
  const site=buildingRule(piece.kind)?.site;
  if(!site) return "";
  const cells=cellsOf(piece);
  if(site==="river") return cells.some(({x,y})=>Math.abs(x+.5-(riverBank(y+.5,-1)+riverBank(y+.5,1))/2)<=4)
    ? "" : "O porto precisa de um lote próximo ao rio.";
  const habitat=site==="forest"?["tree","conifers"]:["rock","outcrop"];
  return pieces.some(feature=>habitat.includes(feature.kind)&&cells.some(cell=>Math.hypot(cell.x-feature.x,cell.y-feature.y)<=5))
    ? "" : site==="forest"?"A serraria precisa de árvores num raio de 5 lotes.":"A pedreira precisa de rochas num raio de 5 lotes.";
}

export function project(x: number, y: number): Cell {
  return { x: (x - y) * HALF_WIDTH, y: (x + y) * HALF_HEIGHT };
}

export function worldPoint(point: Cell, camera: Camera, width: number, height: number): Cell {
  return {
    x: (point.x - width / 2) / camera.zoom + camera.x,
    y: (point.y - height / 2) / camera.zoom + camera.y,
  };
}

export function mapPoint(point: Cell, camera: Camera, width: number, height: number): Cell {
  const world = worldPoint(point, camera, width, height);
  const horizontal = world.x / HALF_WIDTH, vertical = world.y / HALF_HEIGHT;
  return { x:(vertical + horizontal)/2, y:(vertical - horizontal)/2 };
}
export function tileAt(point: Cell, camera: Camera, width: number, height: number): Cell {
  const {x,y} = mapPoint(point,camera,width,height);
  return {x:Math.floor(x),y:Math.floor(y)};
}

export function focus(cell: Cell, zoom: number): Camera {
  return { ...project(cell.x + 0.5, cell.y + 0.5), zoom };
}

export function centerCamera(width: number, height: number): Camera {
  if (isGameplay) return focus({x:23,y:20},Math.max(.18,Math.min(width/2100,height/1400)));
  if (isTerritoryStudy) return {x:146,y:902,zoom:Math.max(.12,Math.min(width/3550,height/1780))};
  return focus({ x: 19, y: 23 }, Math.max(0.24, Math.min(width / 2350, height / 1380, 1.05)));
}
