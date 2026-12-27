import { sharedWater } from "./sharedValleyWater";
import { contains, fullCityRadius, minimumCorridor, reservationGap, type City } from "./cities";
import { seedHash, valleyRegionSize, woodlandField } from "./valleyGeography";
import { key, type Cell } from "./valley";

export const WORLD_WIDTH = 520;
export const WORLD_HEIGHT = 300;
export const REGION_SIZE = valleyRegionSize;
export const SHARED_CITY_RADIUS = fullCityRadius;
export const SHARED_GEOGRAPHY_VERSION = 2;
export const SHARED_CITY_LIMIT = 5;

export const insideSharedValley = ({x,y}: Cell) => x>=0 && x<WORLD_WIDTH && y>=0 && y<WORLD_HEIGHT;
export const sharedRegion = ({x,y}:Cell) => key({x:Math.floor(x/REGION_SIZE),y:Math.floor(y/REGION_SIZE)});
export function sharedCity(x:number,y:number,name:string,capital=false):City {
  const wall={x,y,radius:SHARED_CITY_RADIUS};
  const r=Math.ceil(wall.radius);
  return {id:capital?"capital":`cidade-${x}-${y}`,name,center:{x,y},labelAt:{x,y},wall,
    governor:null,satisfaction:null,population:null,development:capital?"Cidade":"Vila",
    profile:capital?"Capital":"Assentamento fundado",focus:"Abastecimento",
    bounds:{min:{x:x-r,y:y-r},max:{x:x+r-1,y:y+r-1},circle:wall}};
}

export function sharedValleyGeography(seed: string,version=SHARED_GEOGRAPHY_VERSION) {
  const phase = seedHash(seed)/4294967296*Math.PI*2;
  const unit = (x:number,y:number,salt:number) => {
    const n=Math.sin(x*127.1+y*311.7+salt*71.9+phase*73.1)*43758.5453;
    return n-Math.floor(n);
  };
  const water=sharedWater(version,phase,WORLD_WIDTH,unit);
  const {river,lakes,streams,wet}=water;
  const growth=(x:number,y:number)=>{
    if(version===1)return .5+.21*Math.sin(x/22+y/19+phase)+.15*Math.cos(x/16-y/10)+.10*Math.sin(y/9+x/25+phase);
    return woodlandField(x,y,phase);
  };
  const seats=Array.from({length:10},(_,i)=>{
    const x=52+i%5*104, y=i<5?65:235;
    return {x:x+Math.round(unit(x,y,11)*17-8),y:y+Math.round(unit(x,y,12)*27-13)};
  });
  function siteIsDry(x:number,y:number) {
    const r=SHARED_CITY_RADIUS;
    for(let dx=-r;dx<=r;dx+=.75){
      const wx=x+dx;
      const reach=Math.sqrt(r*r-dx*dx)+.7;
      if(streams.some(stream=>wx>=stream.start-2&&wx<=stream.end+2&&Math.abs(y-stream.axis(wx))<=reach+stream.half(wx)+1.8))return false;
      for(const lake of lakes) {
        const section=1-((wx-lake.x)/(lake.rx*(1+lake.ragged)+1.8))**2;
        if(section>=0&&Math.abs(y-lake.y)<=reach+(lake.ry*(1+lake.ragged)+1.8)*Math.sqrt(section))return false;
      }
    }
    return true;
  }
  function ownsPoint(slot:number,point:Cell,margin=0) {
    const seat=seats[slot];

    if(!seat || point.x<margin || point.x>WORLD_WIDTH-margin||point.y<margin||point.y>WORLD_HEIGHT-margin)return false;
    const d=(point.x-seat.x)**2+(point.y-seat.y)**2;
    return seats.every((other,i)=>i===slot||
      ((point.x-other.x)**2+(point.y-other.y)**2-d)/(2*Math.hypot(other.x-seat.x,other.y-seat.y))>=margin);
  }
  const siteInSeat=(slot:number,cell:Cell)=>ownsPoint(slot,cell,SHARED_CITY_RADIUS+minimumCorridor/2+.1);
  const drySamples=new Map<number,Cell[]>();
  function samples(slot:number) {
    const cached=drySamples.get(slot);
    if(cached)return cached;
    const seat=seats[slot];
    const points:Cell[]=[];
    for(let y=seat.y-83;y<=seat.y+83;y+=3)for(let x=seat.x-60;x<=seat.x+60;x+=3) {
      if(siteInSeat(slot,{x,y})&&siteIsDry(x,y))points.push({x,y});
    }
    points.sort((a,b)=>score(a)-score(b));
    drySamples.set(slot,points);
    return points;
    function score({x,y}:Cell) {
      return Math.abs(y-river(x))*.065+Math.abs(y-seat.y)*.08+
        Math.hypot(x-seat.x,y-seat.y)*.04+growth(x,y)*3+unit(x,y,14)*3;
    }
  }
  function seatsFor(slot:number,existing:City[],target=SHARED_CITY_LIMIT):Cell[] {
    const found:City[]=[];
    const candidates=samples(slot);
    // Spread the reference sites by choosing the most separated dry option after the first.
    while(existing.length+found.length<target) {
      const taken=[...existing,...found];
      let best:City|undefined, bestScore=-Infinity;
      for(const [index,point] of candidates.entries()){
        const city=sharedCity(point.x,point.y,"");
        const gap=taken.reduce((min,prior)=>Math.min(min,reservationGap(prior.wall,city.wall)),Infinity);
        if(gap<minimumCorridor)continue;
        const grade=taken.length?Math.min(gap,17)-index*.013:-index;
        if(grade>bestScore){best=city;bestScore=grade;}
        if(!taken.length)break;
      }
      if(!best)break;
      found.push(best);
    }
    return found.map(city=>city.center);
  }
  function canFound(slot:number,cell:Cell,existing:City[]) {
    if(existing.length>=SHARED_CITY_LIMIT)return "Este império já tem cinco cidades.";
    if(!siteInSeat(slot,cell)||!siteIsDry(cell.x,cell.y))return "Escolha terra firme com espaço para a cidade dentro da sua reserva.";
    const candidate=sharedCity(cell.x,cell.y,"");
    if(existing.some(prior=>reservationGap(prior.wall,candidate.wall)<minimumCorridor))return "Deixe um corredor natural entre as cidades.";
    if(existing.length+1+seatsFor(slot,[...existing,candidate]).length<SHARED_CITY_LIMIT)return "Esta posição compromete o espaço para as cinco cidades. Experimente um local próximo.";
    return "";
  }
  function naturalInRegion(rx:number,ry:number): (Cell & {kind:"shrub"|"conifers"|"tree"|"rock"|"flowers";facing:0;natural:true})[] {
    const result:ReturnType<typeof naturalInRegion>=[];
    for(let y=Math.max(2,ry*REGION_SIZE);y<Math.min(WORLD_HEIGHT,(ry+1)*REGION_SIZE);y+=2)
      for(let x=Math.max(2,rx*REGION_SIZE);x<Math.min(WORLD_WIDTH,(rx+1)*REGION_SIZE);x+=2) {
        const tx=x+unit(x,y,2)*1.65,ty=y+unit(x,y,3)*1.65;
        if(wet(tx,ty,.5))continue;
        const bank=wet(tx,ty,2.6), crowd=unit(x,y,1), plant=unit(x,y,4);
        if(crowd>Math.max(bank ? .30 : .018,(growth(x,y)-.26)*.71))continue;
        const kind=bank?(plant<.38?"rock":plant<.83?"flowers":"tree"):
          plant<.04?"rock":plant<.10?"flowers":plant<.22?"shrub":plant<.46?"conifers":"tree";
        result.push({x:tx,y:ty,kind,facing:0,natural:true});
      }
    return result;
  }
  return {seed,version,unit,...water,growth,seats,siteInSeat,ownsPoint,seatsFor,canFound,naturalInRegion};
}
export type SharedGeography = ReturnType<typeof sharedValleyGeography>;

export function sharedCityFor(cell:Cell,cities:City[]) {
  return cities.find(city=>contains(city.bounds,cell));
}
