import { boundaryPoints, cities, contains, withinWall, type City } from "./cities";
import { cellsOf, isBridgeKind, isRoad, key, project, type Cell, type Piece, type Stage, type Luxury } from "./valley";

export type BoundaryStyle = "fence" | "palisade" | "wall";
export type BoundaryModule = Cell & {
  dx: number;
  dy: number;
  style: BoundaryStyle;
  kind: "span" | "gate" | "corner";
  depth: number;
  entrance?: Cell & { gate: City["id"] };
  ceremonial?: boolean;
};

const defaultStyles: Partial<Record<City["id"], BoundaryStyle>> = {
  capital: "wall", "vale-verde": "palisade", "vila-do-sul": "fence",
};
const stageStyles: Record<Stage, BoundaryStyle> = { rustic: "fence", developed: "palisade", prosperous: "wall" };
const luxuryStyles: Record<Luxury, BoundaryStyle> = { rustic: "fence", prosperous: "palisade", noble: "wall", royal: "wall", imperial: "wall" };

const cache = new WeakMap<Piece[], {places:City[];modules:BoundaryModule[]}>();

export function boundaryModules(pieces: Piece[],places = cities, sharedEntrances?:readonly Cell[]) {
  const cached = cache.get(pieces);
  if (!sharedEntrances && cached?.places === places) return cached.modules;

  const roads = new Set(pieces.filter(p => isRoad(p.kind) && !p.surface || isBridgeKind(p.kind)).flatMap(cellsOf).map(key));
  const modules: BoundaryModule[] = [];
  for (const city of places) {
    const bounds = city.bounds;
    const hall = pieces.find(p => p.kind === "hall" && contains(bounds, p) && cellsOf(p).every(cell => contains(bounds, cell)));
    const style = hall?.luxury ? luxuryStyles[hall.luxury] :
      hall ? stageStyles[hall.appearanceStage ?? hall.stage ?? "developed"] : defaultStyles[city.id] ?? "fence";
    const circle = city.wall;
    const outline = boundaryPoints(circle);
    const ceremonialCastle = pieces.some(p => p.kind === "citadel" && contains(bounds,p) &&
      (p.luxury === "royal" || p.luxury === "imperial"));
    const gates = new Map<number, NonNullable<BoundaryModule["entrance"]>>();
    for (const cell of roads) {
      const [x, y] = cell.split(",").map(Number);
      if (!withinWall(circle, x+.5, y+.5)) continue;
      for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1]]) {
        if (!roads.has(key({ x:x+dx, y:y+dy })) || withinWall(circle, x+dx+.5, y+dy+.5)) continue;
        let low = 0, high = 1;
        for (let pass = 0; pass < 9; pass++) {
          const t = (low+high)/2;
          if (withinWall(circle, x+.5+dx*t, y+.5+dy*t)) low = t; else high = t;
        }
        let closest = 0, distance = Infinity;
        for (let i = 0; i < outline.length; i++) {
          const a = outline[i], b = outline[(i+1)%outline.length];
          const candidate = Math.hypot((a.x+b.x)/2-x-.5-dx*low, (a.y+b.y)/2-y-.5-dy*low);
          if (candidate < distance) { closest = i; distance = candidate; }
        }
        gates.set(closest,{x:x+.5+dx*low,y:y+.5+dy*low,gate:city.id});
      }
    }
    for(const entry of sharedEntrances??[]){
      if(Math.abs(Math.hypot(entry.x-circle.x,entry.y-circle.y)-circle.radius)>.25)continue;
      const angle=(Math.atan2(entry.y-circle.y,entry.x-circle.x)+2*Math.PI)%(2*Math.PI);
      const index=Math.floor(angle/(2*Math.PI)*outline.length);
      gates.set(index,{...entry,gate:city.id});
    }
    outline.forEach((point, i) => {
      const next = outline[(i+1)%outline.length];
      const a = project(point.x,point.y), b = project(next.x,next.y);
      modules.push({ ...point, dx: b.x-a.x, dy: b.y-a.y, style,
        kind: gates.has(i) ? "gate" : "span", entrance:gates.get(i),
        ceremonial: ceremonialCastle && gates.has(i) && city.id==="capital" && Math.abs(point.y-16.5)<1.1 && point.x>city.center.x,
        depth: (point.x+point.y+next.x+next.y)/2 });
      if (i%(style === "wall" ? 8 : 9) === 0 && !gates.has(i) && !gates.has((i+outline.length-1)%outline.length)) {
        modules.push({ ...point, dx: 0, dy: 0, style, kind: "corner", depth: point.x+point.y });
      }
    });
  }
  modules.sort((a,b)=>a.depth-b.depth);
  if(!sharedEntrances)cache.set(pieces,{places,modules});
  return modules;
}

export function boundaryOpacity(zoom: number, managing: boolean) {
  return managing ? 0 : Math.max(0, Math.min(1, (1.12 - zoom) / .32));
}
