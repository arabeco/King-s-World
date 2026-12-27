import { isUrbanProof } from "./territoryStudy";
import { cities, withinWall, type City } from "./cities";
import { boundaryModules } from "./boundaryModel";
import { cellsOf, footprint, expandLegacyPoint, inPond, isBridgeKind, isRoad, isSurface, key, riverBank, SIZE, type Cell, type Piece } from "./valley";
import { footprintBounds } from "./placementGeometry";

export const roadMaterials = { earth: "Terra", gravel: "Cascalho", stone: "Pedra", imperial: "Imperial" } as const;
export type RoadMaterial = keyof typeof roadMaterials;
export type RoadPoint = Cell & { gate?: City["id"]; bridge?: "west" | "east" };
export type TerritoryRoad = { id: string; points: RoadPoint[]; material: RoadMaterial };
export const roadWidth: Record<RoadMaterial,number> = isUrbanProof
  ? {earth:.52,gravel:.60,stone:.72,imperial:.82}
  : {earth:.48,gravel:.52,stone:.56,imperial:.62};

export const distanceTo = (a: Cell,b: Cell) => Math.hypot(a.x-b.x,a.y-b.y);
const lerp = (a: Cell,b: Cell,t: number): Cell => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const inside = ({x,y}: Cell) => x>=0 && y>=0 && x<SIZE && y<SIZE;
export const samePoint = (a: RoadPoint,b: RoadPoint) =>
  a.x===b.x && a.y===b.y && a.gate===b.gate && a.bridge===b.bridge;

export function roadAnchors(pieces: Piece[],places = cities): RoadPoint[] {
  const gates = boundaryModules(pieces,places).flatMap(module => module.entrance ? [module.entrance] : []);
  const bridges = pieces.filter(piece => isBridgeKind(piece.kind)).flatMap((piece): RoadPoint[] => [
    {x:piece.x+(piece.adaptive&&piece.facing?.5:.32),y:piece.y+(piece.adaptive&&piece.facing?.32:.5),bridge:"west"},
    {x:piece.x+(piece.adaptive&&piece.facing?.5:footprint(piece).x-.32),
      y:piece.y+(piece.adaptive&&piece.facing?footprint(piece).y-.32:.5),bridge:"east"},
  ]);
  return [...gates,...bridges];
}

export function resolveRoadPoints(points: RoadPoint[], anchors: RoadPoint[]) {
  return points.map(point => {
    if (!point.gate && !point.bridge) return point;
    const matching = anchors.filter(a => point.gate ? a.gate===point.gate : a.bridge===point.bridge);
    return nearestRoadPoint(point,matching,3) ?? point;
  });
}

const samples = new WeakMap<RoadPoint[], WeakMap<RoadPoint[], Cell[]>>();

// Interpolate through the controls so a branch meets the original road at the shared point.
export function sampleRoad(points: RoadPoint[], anchors: RoadPoint[]) {
  let cache = samples.get(points);
  if (!cache) { cache = new WeakMap(); samples.set(points,cache); }
  const cached = cache.get(anchors);
  if (cached) return cached;
  const resolved = resolveRoadPoints(points,anchors);
  const sampled: Cell[] = resolved[0] ? [resolved[0]] : [];
  for (let i=1;i<resolved.length;i++) {
    const a=resolved[i-1], b=resolved[i];
    const length=distanceTo(a,b);
    const left=resolved[i-2], right=resolved[i+1];
    const amount=Math.min(.18,length*.24);
    const tangent = (p: Cell,q: Cell) => {
      const len=distanceTo(p,q)||1;
      return {x:(q.x-p.x)/len*amount,y:(q.y-p.y)/len*amount};
    };
    // Gate and bridge leads use the incoming segment. Free control points use the average heading.
    const t0=tangent(left && !a.gate && !a.bridge ? left : a,b);
    const t1=tangent(a,right && !b.gate && !b.bridge ? right : b);
    const p0={x:a.x+t0.x,y:a.y+t0.y}, p1={x:b.x-t1.x,y:b.y-t1.y};
    const steps=Math.max(2,Math.ceil(length/.14));
    for (let j=1;j<=steps;j++) {
      const t=j/steps;
      sampled.push(lerp(lerp(lerp(a,p0,t),lerp(p0,p1,t),t),lerp(lerp(p0,p1,t),lerp(p1,b,t),t),t));
    }
  }
  cache.set(anchors,sampled);
  return sampled;
}

export function roadError(route: TerritoryRoad, pieces: Piece[], anchors: RoadPoint[],places = cities) {
  if (route.points.length<2) return "Marque pelo menos dois pontos.";
  const obstacles=pieces.filter(p=>!isRoad(p.kind)&&!isSurface(p)&&!isBridgeKind(p.kind)&&p.kind!=="flowers");
  const inGrid=(piece:Piece)=>Number.isInteger(piece.x)&&Number.isInteger(piece.y);
  const filled=new Set(obstacles.filter(inGrid).flatMap(cellsOf).map(key));
  const placed=obstacles.filter(piece=>!inGrid(piece)).map(piece=>footprintBounds(piece,footprint(piece)));
  const bridges=pieces.filter(p=>isBridgeKind(p.kind));
  const points=resolveRoadPoints(route.points,anchors);
  if (points.some(p=>(p.gate||p.bridge)&&!anchors.some(a=>samePoint(a,p)))) {
    return "Reconecte este trecho a um portão ou ponte.";
  }
  const gates=points.filter(p=>p.gate&&anchors.some(a=>samePoint(a,p)));
  const water = (p: Cell) => p.x>riverBank(p.y,-1)&&p.x<riverBank(p.y,1) || inPond(p.x,p.y);
  for (const point of sampleRoad(route.points,anchors)) {
    if (!inside(point)) return "Mantenha a estrada dentro do vale.";
    if (water(point) && !bridges.some(p=>p.adaptive&&p.facing
        ?point.y>=p.y&&point.y<=p.y+footprint(p).y&&Math.abs(point.x-p.x-.5)<=.27
        :point.x>=p.x&&point.x<=p.x+footprint(p).x&&Math.abs(point.y-p.y-.5)<=.27)) {
      return "Atravesse a água pelo centro de uma ponte.";
    }
    if(filled.has(key({x:Math.floor(point.x),y:Math.floor(point.y)}))||
      placed.some(area=>point.x>=area.left&&point.x<area.right&&point.y>=area.top&&point.y<area.bottom))
      return "Contorne a vegetação, as rochas e as construções.";
    for (const city of places) {
      const circle=city.wall;
      if (withinWall(circle,point.x,point.y) &&
        !gates.some(g=>g.gate===city.id&&distanceTo(point,g)<.78)) return "Use um portão para conectar à cidade.";
    }
  }
  return "";
}

const previousRoads: TerritoryRoad[] = [
  {id:"bridge-link",material:"gravel",points:[
    {x:16.7,y:16.5,gate:"capital"}, {x:20.9,y:16.5,gate:"vale-verde"},
  ]},
  {id:"south-link",material:"earth",points:[
    {x:7.5,y:23.8,gate:"capital"}, {x:7.84,y:25.9}, {x:7.5,y:27.7,gate:"vila-do-sul"},
  ]},
  {id:"grove-branch",material:"earth",points:[
    {x:7.84,y:25.9}, {x:8.2,y:25.4}, {x:9.65,y:25.4}, {x:10.8,y:25.8}, {x:11.7,y:26.2},
  ]},
];

const initialRoads: TerritoryRoad[] = [
  {id:"bridge-link",material:"gravel",points:[
    {x:16.7,y:16.5,gate:"capital"}, {x:20.4,y:16.5}, {x:23.8,y:17.4},
    {x:26.3,y:16.65}, {x:28.9,y:16.5,gate:"vale-verde"},
  ]},
  {id:"south-link",material:"earth",points:[
    {x:7.5,y:23.8,gate:"capital"}, {x:7.85,y:27.2}, {x:8.15,y:29.75},
    {x:7.15,y:33.8}, {x:7.5,y:36.7,gate:"vila-do-sul"},
  ]},
  {id:"grove-branch",material:"earth",points:[
    {x:8.15,y:29.75}, {x:9.4,y:30.15}, {x:11.6,y:30.4}, {x:13.5,y:30.15},
  ]},
];

export function expandLegacyRoads(value: unknown): TerritoryRoad[] {
  if (!Array.isArray(value)) return initialRoads;
  return readRoads(value).map(road => {
    const source=previousRoads.find(r=>r.id===road.id&&r.points.length===road.points.length&&
      r.points.every((point,i)=>samePoint(point,road.points[i])));
    const replacement=source && initialRoads.find(r=>r.id===source.id);
    if (replacement) return {...replacement,material:road.material};
    return {...road,points:road.points.map(p=>{
      if (p.gate==="vale-verde") return {...p,x:p.x+8};
      if (p.gate==="vila-do-sul") return {...p,y:p.y+9};
      if (p.bridge||p.gate==="capital") return p;
      return expandLegacyPoint(p);
    })};
  });
}

export function gridRoadVisible(piece: Piece, anchors: RoadPoint[],places = cities) {
  if (!isRoad(piece.kind)) return true;
  const point = {x:piece.x+.5,y:piece.y+.5};
  return places.some(city=>withinWall(city.wall,point.x,point.y)) ||
    anchors.some(anchor=>distanceTo(anchor,point)<.9);
}

export function readRoads(value: unknown,places = cities): TerritoryRoad[] {
  if (!Array.isArray(value)) return initialRoads;
  const ids = new Set<string>();
  return value.slice(0,64).filter((r): r is TerritoryRoad => {
    if (!r||typeof r.id!=="string"||ids.has(r.id)||!Object.hasOwn(roadMaterials,r.material)||
      !Array.isArray(r.points)||r.points.length<2||r.points.length>32) return false;
    const valid=r.points.every((p: RoadPoint)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&inside(p)&&
      (p.gate===undefined||places.some(c=>c.id===p.gate))&&(p.bridge===undefined||p.bridge==="west"||p.bridge==="east"));
    if (valid) ids.add(r.id);
    return valid;
  });
}

export function nearestRoadPoint(point: Cell, candidates: RoadPoint[], maxDistance: number) {
  let best: RoadPoint | undefined;
  for (const candidate of candidates) {
    const distance=distanceTo(point,candidate);
    if (distance<maxDistance) { maxDistance=distance; best=candidate; }
  }
  return best;
}
