import { contains, territoryArea, type City } from "./cities";
import { cellsOf, key, project, type Cell, type Piece } from "./valley";
import { sharedCity, sharedValleyGeography, WORLD_WIDTH, WORLD_HEIGHT, REGION_SIZE } from "./sharedValleyGeography";
export { WORLD_WIDTH, WORLD_HEIGHT, REGION_SIZE } from "./sharedValleyGeography";
const names = ["Aurora", "Monte Azul", "Solis", "Vale das Nuvens", "Rivermar", "Cedral", "São Luar", "Vila Âmbar", "Ponte Nova", "Flor do Vale"];
const colors = ["#e6aa56", "#a9caeb", "#deb887", "#c0abd0", "#8edbc8", "#c5d87b", "#f2d59b", "#e0a395", "#8bd5e4", "#e7c7dd"];
export function makeSharedValley(seed: string) {
  let geography=sharedValleyGeography(seed);
  if(geography.seats.some((_,i)=>geography.seatsFor(i,[]).length<5))geography=sharedValleyGeography(seed,1);
  const {unit,wet,growth}=geography;
  const realms=names.map((name,i)=>{
    const places=geography.seatsFor(i,[]).map(({x,y},j)=>sharedCity(x,y,j?name+" · "+["Bosque","Campos","Mercado","Ribeira"][j-1]:name,j===0));
    if(places.length!==5)throw new Error("Não foi possível reservar cinco cidades em "+name);
    return {name,color:colors[i],places};
  });

  function makeDistrict(city: City, realm: number, capital: boolean) {
    const built: Piece[] = [], roads: Piece[] = [];
    const used = new Set<string>();
    const center = city.center;
    const add = (piece: Piece, target = built) => {
      const cells = cellsOf(piece);
      if(cells.some(cell=>!contains(city.bounds,cell)||used.has(key(cell)))) return;
      cells.forEach(cell=>used.add(key(cell)));
      target.push(piece);
    };
    const luxury: Piece["luxury"] = (["imperial","prosperous","royal","noble","rustic"] as const)[realm%5];
    if(capital) add({x:center.x-4,y:center.y-4,kind:"citadel",facing:0,luxury});
    const plots: Cell[] = [];
    for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++) for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++) {
      if(!contains(city.bounds,{x,y}))continue;
      if((x-center.x)%4===1||(y-center.y)%4===1||x===center.x+1||y===center.y+1) {
        add({x,y,kind:realm%4===0?"inlaid-stone":realm%3===0?"road":"stone",facing:0},roads);
      } else plots.push({x,y});
    }
    plots.sort((a,b)=>unit(a.x,a.y,5)-unit(b.x,b.y,5));
    for(const [index,plot] of plots.entries()) {
      if(built.length>=(capital?122:100)) break;
      const kind = (capital && index%13===0) ? "market" : index%19===0 ? "forge" : index%9===0 ? "mill" : index%3===0 ? "house" : "townhouse";
      add({...plot,kind,facing:index%2===0?0:1,luxury});
    }
    return {city, realm, buildings:built, roads, capacity:territoryArea(city)};
  }
  const districts = realms.flatMap(({places}, i)=>places.map((city, j)=>makeDistrict(city,i,j===0)));
  const regions = new Map<string, { pieces: Piece[]; realm: number }[]>();
  function index(piece: Piece, realm: number) {
    const id = key({x:Math.floor(piece.x/REGION_SIZE),y:Math.floor(piece.y/REGION_SIZE)});
    let entries = regions.get(id);
    if(!entries) regions.set(id,entries=[]);
    let entry=entries.find(item=>item.realm===realm);
    if(!entry) entries.push(entry={realm,pieces:[]});
    entry.pieces.push(piece);
  }
  for(const district of districts) {
    for(const piece of [...district.buildings,...district.roads]) index(piece,district.realm);
  }
  for(let y=2;y<WORLD_HEIGHT;y+=2) for(let x=2;x<WORLD_WIDTH;x+=2) {
    if(unit(x,y,1)>Math.max(.014,(growth(x,y)-.26)*.71)) continue;
    const tx=x+unit(x,y,2)*1.65, ty=y+unit(x,y,3)*1.65;
    if(wet(tx,ty,.5)) continue;
    const district = districts.find(({city})=> Math.hypot(tx-city.wall.x,ty-city.wall.y)<city.wall.radius+1.1);
    const value=unit(x,y,4);
    index({x:tx,y:ty,kind:value<.13?"shrub":value<.38?"conifers":"tree",facing:0,natural:true}, district ? -2-district.realm : -1);
  }
  return {...geography, realms, districts, regions};
}

export type SharedValley = ReturnType<typeof makeSharedValley>;

export function cityInView(city: City, area: {left:number;right:number;top:number;bottom:number}, margin=220) {
  const point=project(city.wall.x,city.wall.y);
  const wide=city.wall.radius*51+margin, high=city.wall.radius*26+margin;
  return point.x+wide>=area.left && point.x-wide<=area.right && point.y+high>=area.top && point.y-high<=area.bottom;
}
