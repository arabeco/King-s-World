import type { Specialty } from "./cityType";
import { isGameplay, isUrbanProof, shiftCityPoint, studyFactor } from "./territoryStudy";
import { SIZE, canTurn, constructionSiteError, footprint, isNaturalVegetation, placementError, type Cell, type Kind, type Piece } from "./valley";
import { footprintBounds, footprintInsideCircle, footprintsOverlap } from "./placementGeometry";
import { extendedValleySize } from "./valleyGeography";

type Bounds = { min: Cell; max: Cell; circle?: WallCircle };
export type WallCircle = Cell & { radius: number };

export type City = {
  specialty?:Specialty;
  id: "capital" | "vale-verde" | "vila-do-sul" | `cidade-${number}-${number}`;
  name: string;
  center: Cell;
  labelAt: Cell;
  governor: { id: string; name: string } | null;
  satisfaction: number | null;
  population: number | null;
  development: "Vila" | "Cidade";
  focus: string;
  profile: string;
  bounds: Bounds;
  wall: WallCircle;
};

function territory(x: number, y: number, radius: number, circular=isUrbanProof) {
  const wall={x,y,radius};
  const half = circular ? radius : radius / Math.SQRT2 - .12;
  return {
    wall,
    bounds: {
      min: { x:Math.ceil(x-half), y:Math.ceil(y-half) },
      max: { x:Math.floor(x+half)-1, y:Math.floor(y+half)-1 },
      ...(circular?{circle:wall}:{}),
    },
  };
}

const baseCities: City[] = [
  {
    id: "capital", name: "Capital", center: { x: 11, y: 15 }, labelAt: { x: 10, y: 13 },
    governor: null, satisfaction: null, population: null, development: "Cidade", profile: "Cidade mercantil", focus: "Comércio e artesanato",
    ...territory(8, 15, 10.15),
  },
  {
    id: "vale-verde", name: "Vale Verde", center: { x: 35, y: 18 }, labelAt: { x: 33, y: 15 },
    governor: null, satisfaction: null, population: null, development: "Vila", profile: "Aldeia agrícola", focus: "Agricultura e moagem",
    ...territory(36.5, 19.5, 9.5),
  },
  {
    id: "vila-do-sul", name: "Vila do Sul", center: { x: 9, y: 37 }, labelAt: { x: 8, y: 35 },
    governor: null, satisfaction: null, population: null, development: "Vila", profile: "Aldeia florestal", focus: "Madeira e abastecimento",
    ...territory(9.5, 40.5, 5.25),
  },
];

export const fullCityRadius = 12.6875;

export const cities = baseCities.map(city => {
  const reserve = shiftCityPoint(city.wall, city.id);
  const capital = isGameplay&&city.id==="capital";
  return { ...city, center:shiftCityPoint(city.center,city.id), labelAt:shiftCityPoint(city.labelAt,city.id),
    ...territory(reserve.x,reserve.y,capital?fullCityRadius:reserve.radius*studyFactor,isUrbanProof||capital) };
});

export const minimumCorridor = 7;
export const expandedCorridor = 12;
export type Foundation = Cell & {name:string;territory?:"full";specialty?:Specialty};
export const settlementRadius = 5.25*1.25;
export function foundedCity({x,y,name,specialty,territory:reserve}: Foundation): City {
  return {
    id:`cidade-${x}-${y}`, name, ...(specialty?{specialty}:{}),center:{x,y}, labelAt:{x,y},
    governor:null, satisfaction:null, population:null, development:"Vila",
    focus:"Abastecimento", profile:"Assentamento fundado",
    ...(reserve==="full"?territory(x,y,fullCityRadius,true):territory(x+.5,y+.5,settlementRadius)),
  };
}

export function reservationGap(a: WallCircle,b: WallCircle) {
  return Math.hypot(a.x-b.x,a.y-b.y)-a.radius-b.radius;
}

export function foundingSiteError(site: WallCircle, reserved = cities.map(city=>city.wall)) {
  if (![site.x,site.y,site.radius].every(Number.isFinite) || site.radius<=0) return "Defina uma reserva máxima válida.";
  if (site.x-site.radius<0 || site.y-site.radius<0 || site.x+site.radius>SIZE || site.y+site.radius>SIZE) {
    return "Toda a reserva máxima precisa caber no vale.";
  }
  if (reserved.some(area=>reservationGap(site,area)<(SIZE===extendedValleySize?expandedCorridor:minimumCorridor))) {
    return "Preserve a distância mínima entre os perímetros das cidades.";
  }
  return "";
}

export function withinWall(circle: WallCircle, x: number, y: number) {
  return (x-circle.x)**2 + (y-circle.y)**2 <= circle.radius**2;
}

export function contains({ min,max,circle }: Bounds, { x,y }: Cell) {
  if(x<min.x||x>max.x||y<min.y||y>max.y)return false;
  if(!circle)return true;
  return footprintInsideCircle(footprintBounds({x,y},{x:1,y:1}),circle,circle.radius-.16);
}

function containsPiece({min,max,circle}:Bounds,piece:Piece){
  const bounds=footprintBounds(piece,footprint(piece));
  return bounds.left>=min.x&&bounds.top>=min.y&&bounds.right<=max.x+1&&bounds.bottom<=max.y+1&&
    (!circle||footprintInsideCircle(bounds,circle,circle.radius-.16));
}

export function boundaryPoints({ x,y,radius }: WallCircle): Cell[] {
  const count = Math.ceil(2 * Math.PI * radius);
  return Array.from({ length:count }, (_,i) => {
    const angle = 2 * Math.PI * i / count;
    return { x:x+Math.cos(angle)*radius, y:y+Math.sin(angle)*radius };
  });
}

export function cityAt(cell: Cell,places = cities) {
  return places.find(city => contains(city.bounds, cell));
}

export function territoryArea(city: City) {
  const { min, max } = city.bounds;
  if(!city.bounds.circle)return (max.x-min.x+1)*(max.y-min.y+1);
  let count=0;
  for(let y=min.y;y<=max.y;y++) for(let x=min.x;x<=max.x;x++) if(contains(city.bounds,{x,y}))count++;
  return count;
}

const belongsToCity = (kind: Kind) => canTurn(kind) || kind === "crop" || kind === "stall" ||
  kind === "garden" || kind === "fountain" || kind === "orchard" || kind === "monument" ||
  kind === "marble-fountain" || kind === "bronze-statue" || kind === "formal-garden";

export function isCapitalCastleSite(piece: Piece) {
  return containsPiece(cities[0].bounds,piece);
}

export function territoryError(piece: Piece, pieces: Piece[],places = cities) {
  if (piece.kind === "citadel") {
    if (!isCapitalCastleSite(piece)) return "O Castelo Real só pode ocupar lotes da capital.";
    if (pieces.some(prior => prior.kind === "citadel")) return "A capital já tem seu Castelo Real.";
  }
  const collision = placementError(piece, pieces);
  if (collision || !belongsToCity(piece.kind)) return collision;
  const city = places.find(city=>containsPiece(city.bounds,piece));
  if (!city) {
    const candidate=cityAt(piece,places);
    return (candidate?.bounds.circle||isUrbanProof||isGameplay)?"Toda a construção precisa ficar dentro da muralha.":"Construa no quadrado da cidade, dentro da muralha.";
  }
  return constructionSiteError(piece,pieces);
}

export function clearNaturalGrowth(piece:Piece,pieces:Piece[],places:City[]) {
  if(["tree","shrub","flowers","conifers","cypress","rock","outcrop"].includes(piece.kind))return pieces;
  const city=cityAt(piece,places);
  if(!city)return pieces;
  const bounds=footprintBounds(piece,footprint(piece));
  return pieces.filter(prior=>!isNaturalVegetation(prior)||!contains(city.bounds,prior)||
    !footprintsOverlap(bounds,footprintBounds(prior,footprint(prior))));
}

export function fitSavedCorner(piece: Piece, pieces: Piece[]) {
  if (!territoryError(piece, [])) return piece;
  const nearest = [...cities].sort((a,b) => {
    const distance = ({ x,y }: Cell) => Math.hypot(piece.x+.5-x,piece.y+.5-y);
    return distance(a.wall)-distance(b.wall);
  })[0];
  const bounds = nearest.bounds;
  const others = pieces.filter(other => other !== piece);
  const alternatives: Piece[] = [];
  for (let x = bounds.min.x; x <= bounds.max.x; x++) for (let y = bounds.min.y; y <= bounds.max.y; y++) {
    alternatives.push({ ...piece, x,y });
  }
  alternatives.sort((a,b) => Math.hypot(a.x-piece.x,a.y-piece.y) - Math.hypot(b.x-piece.x,b.y-piece.y));
  return alternatives.find(candidate => !territoryError(candidate, others)) ?? piece;
}

