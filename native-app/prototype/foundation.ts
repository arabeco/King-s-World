import { extendedValleySize, seedHash, type ValleySeed } from "./valleyGeography";
import { boundaryPoints, cities, contains, foundedCity, foundingSiteError, withinWall, type City, type Foundation } from "./cities";
import { roadAnchors, roadError, sampleRoad, type RoadPoint, type TerritoryRoad } from "./territorialRoads";
import { SIZE, activeLakes, cellsOf, crossingSpan, withValleyGeography, inMap, inPond, isBridgeKind, isNaturalVegetation, isRoad, isRiver, isSurface, key, placementError, riverBank, type Cell, type Piece } from "./valley";

const directions: Cell[] = [{x:0,y:1},{x:1,y:0},{x:0,y:-1},{x:-1,y:0}];
const center = (cell: Cell) => ({x:cell.x+.5,y:cell.y+.5});
const roadTile = (cell: Cell): Piece => ({...cell,kind:"road",facing:0});
export const maxSettlements=5;
export const foundationCityLimit=(expanded:boolean)=>expanded?maxSettlements:maxSettlements+1;

export function campaignPlaces(foundations: Foundation[]) {
  const places=[cities[0]];
  for(const record of foundations) {
    const city=foundedCity(record);
    if(!foundingSiteError(city.wall,places.map(p=>p.wall))) places.push(city);
  }
  return places;
}

const water=(p:Cell)=>inPond(p.x,p.y)||(p.x>riverBank(p.y,-1)&&p.x<riverBank(p.y,1));
const flooded=(city:City)=>boundaryPoints(city.wall).some(water)||water(city.wall)||activeLakes().some(lake=>withinWall(city.wall,lake.x,lake.y));

export function upgradeFoundations(foundations:Foundation[],pieces:Piece[],roads:TerritoryRoad[]){
  if(!foundations.some(record=>record.territory!=="full"))return foundations;
  let records=foundations;
  for(const record of foundations){
    if(record.territory==="full")continue;
    const legacy=foundedCity(record);
    const full={...record,territory:"full" as const};
    const enlarged=foundedCity(full);
    const places=campaignPlaces(records);
    if(!places.some(city=>city.id===legacy.id)||flooded(enlarged)||
      foundingSiteError(enlarged.wall,places.filter(city=>city.id!==legacy.id).map(city=>city.wall)))continue;
    if(pieces.some(piece=>!isNaturalVegetation(piece)&&cellsOf(piece).some(cell=>
      contains(enlarged.bounds,cell)&&!contains(legacy.bounds,cell))))continue;
    const proposed=places.map(city=>city.id===legacy.id?enlarged:city);
    const priorAnchors=roadAnchors(pieces,places),nextAnchors=roadAnchors(pieces,proposed);
    if(roads.some(road=>{
      const before=sampleRoad(road.points,priorAnchors),after=sampleRoad(road.points,nextAnchors);
      return before.length!==after.length||before.some((point,index)=>point.x!==after[index].x||point.y!==after[index].y)||
        !roadError(road,pieces,priorAnchors,places)&&Boolean(roadError(road,pieces,nextAnchors,proposed));
    }))continue;
    records=records.map(item=>item===record?full:item);
  }
  return records;
}

export function campaignOpening(valleySeed?:ValleySeed) {
  return withValleyGeography(valleySeed,()=>startingValley(valleySeed));
}

function startingValley(valleySeed?:ValleySeed) {
  const pieces: Piece[] = [
    {x:8,y:10,kind:"citadel",facing:0,stage:"rustic",luxury:"rustic"},
    {x:15,y:10,kind:"hall",facing:0,stage:"rustic",luxury:"rustic"},
    {x:15,y:14,kind:"house",facing:0,stage:"rustic",luxury:"rustic"},
    {x:17,y:14,kind:"house",facing:1,stage:"rustic",luxury:"rustic"},
    {x:19,y:14,kind:"house",facing:0,stage:"rustic",luxury:"rustic"},
    {x:16,y:18,kind:"crop",facing:0},
    {x:18,y:18,kind:"crop",facing:0},
    {x:18,y:12,kind:"forge",facing:0,stage:"rustic"},
    {x:14,y:18,kind:"market",facing:1},
    {x:15,y:15,kind:"garden",facing:0},
    {x:19,y:11,kind:"granary",facing:0},
    {x:28,y:16,kind:"stone-bridge",facing:0},
  ];
  for(let x=13;x<=27;x++) pieces.push(roadTile({x,y:16}));
  for(let y=17;y<=28;y++) pieces.push(roadTile({x:13,y}));
  const scenery = [
    [4,22],[6,17],[8,27],[8,31],[13,34],[19,29],[22,24],[23,34],[25,42],
    [34,11],[36,23],[35,36],[41,29],[48,30],[50,37],[51,21],[37,40],[45,48],[11,49],
  ];
  for(const [index,[x,y]] of scenery.entries()) {
    const piece: Piece={x,y,kind:index%5===0?"outcrop":index%3===0?"tree":"conifers",facing:0,
      ...(index%5!==0?{natural:true}:{})};
    if(!placementError(piece,pieces)) pieces.push(piece);
  }
  if(valleySeed){
    const climate=seedHash(valleySeed.seed), capital=cities[0].wall;
    for(let y=1;y<=13;y++)for(let x=1;x<=28;x++){
      // Grove on the north slope, outside the buildable reserve and the east bridge and south approaches.
      if(withinWall({...capital,radius:capital.radius+1},x+.5,y+.5))continue;
      const ridge=6+2.8*Math.sin(x*.23+climate%13);
      const clearing=Math.max(0,Math.cos(x*.44+y*.28+climate%11));
      const draw=seedHash(valleySeed.seed+":"+x+":"+y)%100;
      const density=96-Math.abs(y-ridge)*17-clearing*32;
      if(draw>=density)continue;
      const kind=draw<13?"shrub":draw<38?"tree":"conifers";
      const piece={kind,x,y,facing:draw%2 as 0|1,natural:true as const} as Piece;
      if(!placementError(piece,pieces))pieces.push(piece);
    }
  }
  if(valleySeed?.version===2){
    const hash=seedHash(valleySeed.seed);
    const middle={x:48+(hash%12),y:42+((hash>>>8)%11)};
    const density=[.4,.68,.24][hash%3];
    const radius=6+((hash>>>13)%4);
    for(let x=middle.x-radius;x<=middle.x+radius;x++)for(let y=middle.y-radius;y<=middle.y+radius;y++){
      const offset=Math.hypot(x-middle.x,(y-middle.y)*1.2);
      if(offset>=radius||y<38)continue;
      const draw=seedHash(valleySeed.seed+":forest:"+x+":"+y)%100;
      const clearing=Math.cos(x*.31+y*.42+hash%31)>.72;
      if(clearing||draw>100*density*(1-offset/radius))continue;
      const kind=draw%5===0?"shrub":draw%2===0?"tree":"conifers";
      const plant:Piece={x,y,kind,natural:true,facing:0};
      if(!placementError(plant,pieces))pieces.push(plant);
    }
  }
  return {pieces,roads:[] as TerritoryRoad[],valleySeed};
}

function gateApproach(origin: Cell,dir: Cell,radius: number) {
  const line: Piece[]=[];
  for(let i=0;i<=Math.ceil(radius+.5);i++) {
    line.push(roadTile({x:origin.x+dir.x*i,y:origin.y+dir.y*i}));
  }
  return line;
}

function compactPath(path: Cell[]) {
  return path.filter((cell,i)=>!i||i===path.length-1||
    (path[i-1].x!==path[i+1].x&&path[i-1].y!==path[i+1].y)).map(center);
}

function walk(start: Cell,finish: Cell,free: (p: Cell)=>boolean) {
  const path: Cell[]=[start];
  const parent=new Map<string,Cell|null>([[key(start),null]]);
  for(let i=0;i<path.length;i++) {
    const here=path[i];
    if(key(here)===key(finish)) {
      const route: Cell[]=[];
      for(let at: Cell|null=here;at;at=parent.get(key(at))??null) route.unshift(at);
      return compactPath(route);
    }
    for(const dir of directions) {
      const n={x:here.x+dir.x,y:here.y+dir.y};
      if(parent.has(key(n))||!free(n)) continue;
      parent.set(key(n),here);
      path.push(n);
    }
  }
  return null;
}

function fromGate(gate: RoadPoint,city: City,free:(p: Cell)=>boolean) {
  const cell={x:Math.floor(gate.x),y:Math.floor(gate.y)};
  return [cell,...directions.map(dir=>({x:cell.x+dir.x,y:cell.y+dir.y}))]
    .filter(candidate=>free(candidate)&&!withinWall(city.wall,center(candidate).x,center(candidate).y))
    .sort((a,b)=>Math.hypot(a.x+.5-gate.x,a.y+.5-gate.y)-Math.hypot(b.x+.5-gate.x,b.y+.5-gate.y))[0];
}

function simplifyFoundationRoad(road:TerritoryRoad,isClear:(candidate:TerritoryRoad)=>boolean) {
  let current=road;
  for(let i=current.points.length-3;i>1;i--){
    const candidate={...current,points:current.points.filter((_,index)=>index!==i)};
    if(isClear(candidate))current=candidate;
  }
  return current;
}

export function foundationPieces({x,y}:Cell):Piece[]{
  return [
    {x:x+1,y:y+1,kind:"hall",facing:0,stage:"rustic",luxury:"rustic"},
    {x:x-2,y:y-2,kind:"house",facing:0,stage:"rustic",luxury:"rustic"},
  ];
}

export function planFoundation(record: Foundation,places: City[],pieces: Piece[],roads: TerritoryRoad[]):
  {error:string} | {city:City;pieces:Piece[];road:TerritoryRoad} {
  if(places.length>=foundationCityLimit(SIZE===extendedValleySize))
    return {error:SIZE===extendedValleySize?"Este império já tem cinco cidades.":"O vale desta prova comporta a capital e até cinco fundações."};
  const city=foundedCity(record);
  const reserved=foundingSiteError(city.wall,places.map(c=>c.wall));
  if(reserved) return {error:reserved};
  if(flooded(city)) {
    return {error:"Reserve toda a área da cidade em terra firme."};
  }
  if(pieces.some(piece=>(record.territory!=="full"||!isNaturalVegetation(piece))&&cellsOf(piece).some(cell=>{
    const p=center(cell);
    return withinWall(city.wall,p.x,p.y);
  }))) return {error:"Escolha uma reserva livre de construções e obstáculos."};
  const existingAnchors=roadAnchors(pieces,places);
  if(roads.some(road=>sampleRoad(road.points,existingAnchors).some(p=>withinWall(city.wall,p.x,p.y)))) {
    return {error:"Deixe as estradas existentes fora da nova reserva."};
  }
  const nextPlaces=[...places,city];
  const {x,y}=record;
  const starter=foundationPieces(record);
  const occupied=new Set(pieces.filter(p=>!isRoad(p.kind)&&!isSurface(p)&&!isBridgeKind(p.kind)&&p.kind!=="flowers").flatMap(cellsOf).map(key));
  const bridgeTiles=new Set(pieces.filter(p=>isBridgeKind(p.kind)).flatMap(cellsOf).map(key));
  const free=(p: Cell)=>{
    const c=center(p);
    return inMap(p)&&!occupied.has(key(p))&&(!isRiver(p)||bridgeTiles.has(key(p)))&&!inPond(c.x,c.y)&&
      !nextPlaces.some(place=>withinWall(place.wall,c.x,c.y));
  };
  const priorGates=existingAnchors.flatMap(gate=>{
    const owner=places.find(c=>c.id===gate.gate);
    const cell=owner&&fromGate(gate,owner,free);
    return cell?[{gate,cell}]:[];
  }).sort((a,b)=>Math.hypot(a.cell.x-x,a.cell.y-y)-Math.hypot(b.cell.x-x,b.cell.y-y));

  for(const dir of directions) {
    const approach=gateApproach(record,dir,city.wall.radius);
    const additions=[...starter,...approach];
    const plots=new Set(additions.flatMap(cellsOf).map(key));
    const site=record.territory==="full"?pieces.filter(piece=>!isNaturalVegetation(piece)||
      !cellsOf(piece).some(cell=>plots.has(key(cell)))):pieces;
    if(starter.some(p=>!cellsOf(p).every(cell=>contains(city.bounds,cell)))||
      additions.some((p,i)=>placementError(p,[...site,...additions.slice(0,i)]))) continue;
    const nextPieces=[...site,...additions];
    const anchors=roadAnchors(nextPieces,nextPlaces);
    const entry=anchors.find(a=>a.gate===city.id);
    const end=entry&&fromGate(entry,city,free);
    if(!entry||!end) continue;
    for(const start of priorGates) {
      const controls=walk(start.cell,end,free);
      if(!controls||controls.length>30) continue;
      const road: TerritoryRoad={id:city.id,material:"earth",points:[start.gate,...controls,entry]};
      const isClear=(candidate:TerritoryRoad)=>!roadError(candidate,nextPieces,anchors,nextPlaces);
      if(isClear(road)) return {city,pieces:nextPieces,
        road:record.territory==="full"?simplifyFoundationRoad(road,isClear):road};
    }
  }
  return {error:"Não encontrei uma ligação até um portão. Experimente um local perto da estrada ou da ponte."};
}

export function planGateRoute(from:RoadPoint,to:RoadPoint,places:City[],pieces:Piece[],id:string) {
  const origin=places.find(city=>city.id===from.gate);
  const target=places.find(city=>city.id===to.gate);
  if(!origin||!target||origin===target)return;
  const occupied=new Set(pieces.filter(piece=>!isRoad(piece.kind)&&!isSurface(piece)&&!isBridgeKind(piece.kind)&&piece.kind!=="flowers").flatMap(cellsOf).map(key));
  const tryRoute=(bridge?:Piece)=>{
    const all=bridge?[...pieces,bridge]:pieces;
    const wetCrossings=new Set(all.filter(piece=>isBridgeKind(piece.kind)).flatMap(cellsOf).map(key));
    const free=(cell:Cell)=>{
      const p=center(cell);
      return inMap(cell)&&!occupied.has(key(cell))&&(!isRiver(cell)||wetCrossings.has(key(cell)))&&
        !inPond(p.x,p.y)&&!places.some(city=>withinWall(city.wall,p.x,p.y));
    };
    const start=fromGate(from,origin,free),finish=fromGate(to,target,free);
    if(!start||!finish)return;
    const controls=walk(start,finish,free);
    if(!controls||controls.length>30)return;
    const route:TerritoryRoad={id,material:"earth",points:[from,...controls,to]};
    if(!roadError(route,all,roadAnchors(all,places),places))return {road:route,bridge};
  };
  const existing=tryRoute();
  if(existing)return existing;
  const rows=Array.from({length:SIZE},(_,y)=>y).sort((a,b)=>Math.abs(a-(from.y+to.y)/2)-Math.abs(b-(from.y+to.y)/2));
  const candidates:Piece[]=[];
  for(const y of rows){
    const left=riverBank(y+.5,-1),right=riverBank(y+.5,1);
    candidates.push({x:Math.ceil(left-.5)-1,y,kind:"bridge",facing:0,adaptive:true});
    for(let x=Math.floor(left)-1;x<=Math.ceil(right)+1;x++){
      if(isRiver({x,y:y+1}))candidates.push({x,y,kind:"bridge",facing:1,adaptive:true});
    }
  }
  const middle=center({x:(from.x+to.x)/2-.5,y:(from.y+to.y)/2-.5});
  candidates.sort((a,b)=>Math.hypot(a.x-middle.x,a.y-middle.y)-Math.hypot(b.x-middle.x,b.y-middle.y));
  for(const bridge of candidates){
    if(crossingSpan(bridge,bridge.facing)===undefined||placementError(bridge,pieces)||
        cellsOf(bridge).some(cell=>places.some(city=>withinWall(city.wall,cell.x+.5,cell.y+.5))))continue;
    const proposal=tryRoute(bridge);
    if(proposal)return proposal;
  }
}
