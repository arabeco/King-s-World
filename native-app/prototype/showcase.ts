import { cities, cityAt, contains, territoryError } from "./cities";
import { buildingRule } from "./buildingCatalog";
import { planFoundation } from "./foundation";
import { roadAnchors, roadError, sampleRoad, type TerritoryRoad } from "./territorialRoads";
import { isEnvironmentProof, isLandscapeProof, isLiveShowcase, isTerritoryStudy, isUrbanProof, previewGeography, previewSeed, riverShift, shiftCityPoint } from "./territoryStudy";
import { cellsOf, crossingSpan, riverBank, footprint, isBridgeKind, luxuryLevels, type Kind, type Luxury, type Piece } from "./valley";
import { seedHash } from "./valleyGeography";
import { type Architecture } from "./architecture";

const [capital, verde, sul]=cities;
const comparisonTier = isLiveShowcase && typeof window !== "undefined"
  ? new URLSearchParams(window.location.search).get("luxo")
  : null;
export const capitalLuxury = comparisonTier && Object.hasOwn(luxuryLevels, comparisonTier)
  ? comparisonTier as Luxury
  : undefined;

export const showcaseArchitecture: Architecture = {
  preferences:{
    capital:capitalLuxury ?? "imperial",
    "vale-verde":"prosperous",
    "vila-do-sul":"rustic",
  },
};

export const showcaseChapters = [
  { city:sul, label:"Fundação" },
  { city:verde, label:"Prosperidade" },
  { city:capital, label:capitalLuxury ? luxuryLevels[capitalLuxury] : "Esplendor · Dia 100" },
];

type ShowcasePieceOptions = Partial<Pick<Piece,"facing"|"stage"|"luxury"|"ornament">>;
type AddPiece = (kind: Kind,x: number,y: number,extra?: ShowcasePieceOptions) => void;
type Pavement = "road" | "stone" | "marble" | "inlaid-stone";
type Plot = [Kind,number,number,(0|1)?];

function buildMaximumCapital(
  add: AddPiece,
  street: (kind: Pavement,startX: number,endX: number,y: number) => void,
  avenue: (kind: Pavement,x: number,startY: number,endY: number) => void,
) {
  // Rear crown, civic square and three neighborhoods share the bridge approach.
  const monuments: Plot[] = [
    ["citadel",2,10], ["palace",2,17,1], ["cathedral",13,9],
    ["hall",9,9], ["library",8,11], ["infirmary",11,11,1],
    ["marble-fountain",9,14], ["bronze-statue",8,13], ["bronze-statue",11,17],
    ["formal-garden",8,17], ["formal-garden",10,20], ["garden",6,15],
    ["guildhall",12,17,1], ["market",13,19], ["guildhall",8,20],
    ["stall",12,19], ["stall",12,21], ["stall",14,18], ["fountain",13,17],
  ];
  for (const [kind,x,y,facing=0] of monuments) {
    add(kind,x,y,{facing,stage:"prosperous",
      ...(kind==="citadel" ? {luxury:"imperial"} : {}),
      ...(kind==="hall" ? {luxury:"imperial",ornament:"teal"} : {})});
  }

  street("inlaid-stone",7,15,16);
  avenue("inlaid-stone",7,12,16);
  avenue("stone",7,8,11);
  avenue("stone",7,17,21);
  street("stone",8,14,12);
  avenue("stone",12,8,11);
  street("stone",1,6,16);
  street("stone",5,11,19);
  avenue("stone",13,13,16);
  for (const y of [13,14,15,17,18]) street("marble",8,11,y);

  const estates: Plot[] = [
    ["noblehouse",5,17,1], ["house",6,17], ["townhouse",6,18,1],
    ["house",1,18], ["noblehouse",1,20], ["townhouse",2,20,1],
    ["noblehouse",3,20], ["house",5,20,1], ["townhouse",5,21], ["noblehouse",6,21,1],
    ["house",8,8,1], ["noblehouse",10,8], ["townhouse",11,8,1],
    ["noblehouse",11,9], ["house",11,10,1],
    ["noblehouse",12,13], ["townhouse",12,14,1], ["house",12,15],
    ["noblehouse",14,13,1], ["house",14,14], ["townhouse",14,15,1],
    ["house",1,11], ["townhouse",1,13,1], ["house",1,15,1],
    ["townhouse",3,15], ["noblehouse",4,15,1], ["townhouse",5,15],
    ["house",4,8,1], ["townhouse",2,9,1], ["noblehouse",5,9], ["house",6,9,1],
    ["noblehouse",13,21], ["townhouse",14,21,1],
  ];
  for (const [kind,x,y,facing=0] of estates) {
    add(kind,x,y,{facing,stage:"prosperous",
      ...(kind==="house" ? {luxury:(x+y)%3===0 ? "imperial" : (x+y)%3===1 ? "royal" : "noble"} : {})});
  }
  for (const [x,y] of [[3,8],[6,8],[1,10],[1,14],[2,15],[4,20],[5,18],[8,9],[10,11],[14,8],[13,18],[7,22]]) {
    if (!isTerritoryStudy || y!==22) add("cypress",x,y);
  }
  for (const [x,y] of [[9,8],[3,9],[6,20],[8,10],[11,13],[12,20]]) add("garden",x,y);
  add("tree",2,21);
  add("fountain",4,21);
}

export function showcaseLayout(base: Piece[], roads: TerritoryRoad[], maximumCapital = false) {
  let district = capital.id as typeof cities[number]["id"];
  const pieces=base.filter(piece=>!cellsOf(piece).some(cell=>cities.some(city=>contains(city.bounds,cell))))
    .map(piece=>isBridgeKind(piece.kind)?{...piece,kind:"stone-bridge" as const}:piece);
  const add=(kind: Kind,x: number,y: number,extra: ShowcasePieceOptions={})=>{
    const point = shiftCityPoint({x,y},district);
    const item: Piece={kind,...point,facing:0,...extra};
    if (!territoryError(item,pieces)) pieces.push(item);
  };
  const street=(kind: Pavement,start: number,end: number,y: number)=>{
    for(let x=start;x<=end;x++) add(kind,x,y);
  };
  const avenue=(kind: Pavement,x: number,start: number,end: number)=>{
    for(let y=start;y<=end;y++) add(kind,x,y);
  };

  if (maximumCapital) {
    buildMaximumCapital(add,street,avenue);
  } else {
    // The bridge and royal gate look down the same axis as the palace entrance.
    add("palace",4,15,{facing:1,stage:"prosperous"});
    add("cathedral",13,9,{stage:"prosperous"});
    add("hall",12,19,{stage:"prosperous",luxury:"imperial",ornament:"teal"});
    add("library",11,8,{stage:"prosperous"});
    add("guildhall",2,12,{stage:"prosperous"});
    add("guildhall",2,18,{facing:1,stage:"prosperous"});
    add("market",2,14,{stage:"prosperous"});
    add("market",10,8,{facing:1,stage:"developed"});
    add("formal-garden",7,13);
    add("formal-garden",7,18);
    add("marble-fountain",9,14);
    add("bronze-statue",12,15);add("bronze-statue",12,17);
    add("fountain",10,18);add("garden",11,18);
    for (const [x,y] of [[7,15],[7,17],[13,15],[13,17],[12,13],[14,12],[3,13],[4,18]]) add("cypress",x,y);
    add("stall",4,12);add("stall",4,14);add("stall",1,15);

    street("inlaid-stone",7,15,16);
    for (const y of [13,14,15,17,18,19]) street("marble",7,12,y);
    for (const y of [11,20]) street("stone",1,14,y);
    avenue("stone",5,8,14);
    avenue("stone",5,18,21);
    avenue("stone",7,20,22);
    avenue("marble",12,9,13);
    street("stone",2,4,13);
    avenue("stone",13,12,19);
    avenue("stone",1,16,20);

    const estates = [
      [1,8],[2,8],[3,8],[4,8],[1,9],[2,9],[3,9],[4,9],[1,10],[2,10],[3,10],[4,10],
      [6,8],[7,8],[8,8],[9,8],[6,9],[7,9],[8,9],[9,9],[6,10],[7,10],[8,10],[9,10],[10,10],[11,10],
      [1,12],[1,13],[1,14],[4,13],[6,12],[6,13],[6,14],[7,12],[8,12],[9,12],[10,12],[11,12],
      [14,8],[13,8],[14,13],[14,14],[14,15],[14,17],[14,18],[14,19],
      [2,16],[3,16],[2,17],[3,17],[3,18],[4,19],[6,18],[6,19],
      [1,21],[2,21],[3,21],[4,21],[6,21],[8,21],[9,21],[10,21],[11,21],[12,21],[13,21],[14,21],
    ];
    for (const [x,y] of estates) {
      const facing=(x+y)%2 as 0|1;
      if (x>=6 && y<=12) add("noblehouse",x,y,{facing,stage:"prosperous"});
      else if ((x+y)%4===0) add("house",x,y,{facing,stage:"prosperous",luxury:"noble"});
      else if ((x*2+y)%6===0) add("house",x,y,{facing,stage:"prosperous",luxury:"imperial"});
      else add("townhouse",x,y,{facing,stage:"prosperous"});
    }
  }

  district=verde.id;
  // Prosperity has a market center and agricultural edges.
  add("hall",37,13,{stage:"developed",luxury:"prosperous"});
  add("market",36,17,{stage:"developed"});
  add("granary",39,16,{facing:1});add("forge",35,14,{facing:1});
  add("mill",40,19);add("mill",41,22,{facing:1});
  add("crop",35,23);add("crop",38,23);add("orchard",31,23);
  add("fountain",35,18);add("garden",38,18);add("stall",38,17);
  street("stone",30,42,16);avenue("road",34,13,23);
  street("road",31,42,21);avenue("road",39,18,23);
  for (const [x,y] of [[31,13],[32,13],[33,14],[32,15],[33,17],[32,18],[31,19],[33,20],
    [36,14],[38,15],[40,14],[41,15],[40,17],[42,17],[41,19],[42,20],[32,22],[33,22],[37,20]]) {
    add((x+y)%3===0?"townhouse":"house",x,y,{facing:(x+y)%2 as 0|1,stage:"developed",...((x+y)%3===0 ? {} : {luxury:"prosperous"})});
  }

  district=sul.id;
  // Foundation leaves the greater part of its fixed territory open.
  avenue("road",7,37,41); street("road",7,10,40);
  for (const [x,y] of [[8,38],[10,38],[9,41],[11,41]]) {
    add("house",x,y,{facing:(x+y)%2 as 0|1,stage:"rustic",luxury:"rustic"});
  }
  add("tree",11,39);add("garden",10,40);add("stall",8,39);

  if (isTerritoryStudy) return pieces;

  const landmarks: [Kind,number,number][] = [
    ["water-garden",22,29],["outcrop",20,28],["rock",22,27],["tree",21,30],
    ["conifers",20,31],["tree",21,33],["tree",24,33],["shrub",25,32],["flowers",25,28],
    ["outcrop",27,30],["conifers",28,31],["tree",29,32],["conifers",30,34],["flowers",27,33],
    ["tree",23,12],["conifers",24,11],["tree",22,10],["shrub",25,12],
    ["flowers",25,20],["tree",24,21],["conifers",23,22],["shrub",22,21],
    ["tree",12,35],["conifers",13,34],["shrub",14,34],["flowers",14,36],["rock",12,33],
    ["flowers",18,34],["flowers",19,35],["shrub",20,35],["tree",21,36],["rock",22,37],
  ];
  for (const [kind,x,y] of landmarks) {
    const before=pieces.length;
    add(kind,x,y);
    if (pieces.length>before && roads.some(road=>roadError(road,pieces,roadAnchors(pieces)))) pieces.pop();
  }
  return pieces;
}

function buildUrbanDistricts(pieces:Piece[],add:(...args:Parameters<AddPiece>)=>boolean) {
  const {min,max}=capital.bounds;
  const occupied=new Set(pieces.flatMap(cellsOf).map(cell=>cell.x+","+cell.y));
  for(let y=min.y;y<=max.y;y++) for(let x=min.x;x<=max.x;x++){
    if(!contains(capital.bounds,{x,y}))continue;
    const bankWest=x<=8 && (y===11||y===18);
    const bankEast=x>=19 && (y===11||y===20);
    const cross=y===6||y===24||x===6||x===23;
    if((bankWest||bankEast||cross)&&!occupied.has(x+","+y)&&add("stone",x,y))occupied.add(x+","+y);
  }
  for(const [kind,x,y] of [
    ["plaza",17,22],["fountain",18,24],["formal-garden",10,23],["garden",21,8],
    ["bronze-statue",22,19],["palace",7,6],["tavern",21,21],["market",19,8],
  ] as const) {
    if(cellsOf({kind,x,y,facing:0}).every(cell=>contains(capital.bounds,cell)))add(kind,x,y,{luxury:"noble"});
  }
  const occupiedAfter=new Set(pieces.flatMap(cellsOf).map(cell=>cell.x+","+cell.y));
  for(let y=min.y;y<=max.y;y++) for(let x=min.x;x<=max.x;x++){
    if(!contains(capital.bounds,{x,y})||occupiedAfter.has(x+","+y))continue;
    const edge=Math.hypot(x+.5-capital.wall.x,y+.5-capital.wall.y);
    if(edge<7.8)continue;
    const seed=(x*37+y*71)%41;
    if((x+y)%13===0)continue;
    const kind=seed<8?"garden":seed<12?"cypress":seed<25?"house":"townhouse";
    const luxury=kind==="cypress"?undefined:seed%3===0?"royal":seed%3===1?"prosperous":"noble";
    add(kind,x,y,{facing:(x+y)%2 as 0|1,luxury});
  }
}

export function territoryStudyLayout(living=false) {
  const landing=Array.from({length:7},(_,i)=>riverShift+13+i).find(x=>crossingSpan({x,y:16}));
  const bridge: Piece = {kind:"stone-bridge",x:isUrbanProof?landing??16+riverShift:16+riverShift,y:16,facing:0,...(isEnvironmentProof?{luxury:"imperial" as const}:{})};
  const pieces = showcaseLayout([bridge],[],true);
  const extendRoad = (x: number,y: number,kind: "road"|"stone"|"inlaid-stone") => {
    const placed: Piece = {x,y,kind,facing:0};
    if (!territoryError(placed,pieces)) pieces.push(placed);
  };

  const eastEnds = (circle: typeof capital.wall,y: number) => {
    const run = Math.sqrt(circle.radius**2-(y-circle.y)**2);
    return {west:circle.x-run,east:circle.x+run};
  };
  const southEnds = (circle: typeof capital.wall,x: number) => {
    const run = Math.sqrt(circle.radius**2-(x-circle.x)**2);
    return {north:circle.y-run,south:circle.y+run};
  };
  const eastGate = eastEnds(capital.wall,16.5).east;
  const westGate = eastEnds(verde.wall,16.5).west;
  for (let x=shiftCityPoint({x:15,y:16},capital.id).x; x<=Math.floor(eastGate+.5); x++) extendRoad(x,16,"inlaid-stone");
  for (let x=Math.floor(westGate-.5); x<=shiftCityPoint({x:30,y:16},verde.id).x; x++) extendRoad(x,16,"stone");

  const southX = shiftCityPoint({x:7,y:22},capital.id).x;
  const southGate = southEnds(capital.wall,southX+.5).south;
  const northGate = southEnds(sul.wall,southX+.5).north;
  for (let y=22; y<=Math.floor(southGate+.5); y++) extendRoad(southX,y,"stone");
  for (let y=Math.floor(northGate-.5); y<=shiftCityPoint({x:7,y:37},sul.id).y; y++) extendRoad(southX,y,"road");

  const roads: TerritoryRoad[] = [
    {id:"bridge-link",material:"stone",points:[
      {x:eastGate,y:16.5,gate:capital.id}, {x:bridge.x+.32,y:16.5,bridge:"west"},
      {x:bridge.x+footprint(bridge).x-.32,y:16.5,bridge:"east"}, {x:westGate,y:16.5,gate:verde.id},
    ]},
    {id:"south-link",material:"earth",points:[
      {x:southX+.5,y:southGate,gate:capital.id},{x:southX+1.3,y:(southGate+northGate)/2},
      {x:southX+.5,y:northGate,gate:sul.id},
    ]},
  ];
  const scenes: [Kind,number,number][] = [
    ["conifers",3,14],["outcrop",4,20],["tree",7,6],["conifers",12,4],["rock",22,7],
    ["conifers",22,31],["outcrop",21,33],["tree",23,35],["flowers",24,33],["tree",18,34],
    ["water-garden",35,34],["conifers",40,34],["outcrop",41,38],["tree",38,37],["tree",34,40],
    ["conifers",43,6],["outcrop",39,9],["conifers",34,22],["tree",36,25],["shrub",19,43],
    ["conifers",22,47],["tree",8,44],["conifers",39,30],["outcrop",38,29],
  ];
  for (const [kind,x,y] of scenes) {
    const scenery: Piece = {kind,x,y,facing:0};
    if (territoryError(scenery,pieces) || cellsOf(scenery).some(cell=>cities.some(city=>contains(city.bounds,cell)))) continue;
    const withScenery = [...pieces,scenery];
    if (roads.every(road=>!roadError(road,withScenery,roadAnchors(withScenery)))) pieces.push(scenery);
  }
  if(living) {
    // Keep only the original roads that were valid before adding the new pieces.
    const connected=roads.filter(road=>!roadError(road,pieces,roadAnchors(pieces)));
    const add=(kind:Kind,x:number,y:number,options:ShowcasePieceOptions={})=>{
      const piece:Piece={kind,x,y,facing:0,...options};
      if(territoryError(piece,pieces))return false;
      const next=[...pieces,piece], anchors=roadAnchors(next);
      if(connected.some(road=>roadError(road,next,anchors)))return false;
      pieces.push(piece);return true;
    };
    for(const [cx,cy,rx,ry] of (previewSeed?[]:[[8,7,4,3],[20,8,4,5],[18,32,5,3],[39,29,5,4],[44,8,4,4],[27,43,5,4],[7,48,4,3],
      [13,4,6,4],[27,8,4,5],[28,26,6,3],[33,39,5,4],[46,39,5,4],[15,49,6,3]])){
      for(let y=cy-ry;y<=cy+ry;y+=2)for(let x=cx-rx;x<=cx+rx;x+=2){
        const wave=Math.sin(x*5.2+y*9.3);
        if(((x-cx)/rx)**2+((y-cy)/ry)**2>.95+wave*.24)continue;
        if(cities.some(city=>Math.hypot(x+.5-city.wall.x,y+.5-city.wall.y)<city.wall.radius+.25))continue;
        const kind=wave<-.43?"shrub":wave>.18?"tree":"conifers";
        add(kind,x,y,{facing:wave>0?1:0});
      }
    }
    for(const [x,y] of [[20,25],[21,25],[24,32],[27,34],[42,28],[41,30],[10,48],[36,33]]) add("flowers",x,y);
    const fillDistrict=(city:typeof capital,kinds:Kind[],score:(x:number,y:number)=>number,luxury?:Luxury)=>{
      const {min,max}=city.bounds;
      const lots=[];
      for(let y=min.y;y<=max.y;y++)for(let x=min.x;x<=max.x;x++)lots.push({x,y});
      lots.sort((a,b)=>score(b.x,b.y)-score(a.x,a.y));
      for(const kind of kinds)lots.some(({x,y})=>add(kind,x,y,{facing:(x+y)%2 as 0|1,...(luxury&&buildingRule(kind)?{luxury}:{})}));
    };
    for (const [x,y] of [[3,7],[4,7],[5,7],[6,7],[7,7],[9,7],[10,7],[11,7],[12,7],[12,8]]) add("stone",x,y);
    for (const [x,y] of [[1,7],[2,7],[6,6],[8,7],[10,6],[11,6],[13,7]]) {
      add((x+y)%3===0?"stall":"garden",x,y);
    }
    fillDistrict(capital,["bank","embassy","university","theater","plaza","watchtower","townhouse","house","garden","market","stall","stall","mill"],
      (x,y)=>y*2+x);
    for (const [x,y] of [[44,20],[45,20],[46,20],[47,20],[48,20],[49,20],[50,20],[51,20],[52,20]]) add("road",x,y);
    fillDistrict(verde,["warehouse","hospital","temple","tavern","well","barracks","house","garden","crop","orchard","granary"],
      (x,y)=>x+y);
    // The capital's gardens border the civic walks. The village clears only the land it uses.
    for (const [x,y] of [[7,10],[9,11],[10,10],[11,11],[9,18],[11,18],[12,19],[13,20],[14,22],[16,22],
      [17,22],[18,22],[19,22],[20,20],[21,17],[16,8],[17,8],[18,8]]) {
      add((x+y)%3===0?"cypress":"garden",x,y);
    }
    for (const [x,y] of [[43,19],[43,22],[44,22],[45,24],[47,25]]) {
      add((x+y)%2===0?"orchard":"garden",x,y);
    }
    fillDistrict(sul,["well","tavern","crop"],(x,y)=>x+y);
    for (const [x,y] of [[12,42],[12,44],[13,44],[12,47],[14,47],[18,47],[18,45],[17,42]]) {
      add((x+y)%2===0?"tree":"shrub",x,y);
    }
    if (isUrbanProof) {
      buildUrbanDistricts(pieces,add);
      for(let y=4;y<=24;y++)for(let x=6;x<=23;x++){
        if((x+y)%13===0 && contains(capital.bounds,{x,y}) && add((x+y)%2?"tree":"shrub",x,y)){
          pieces[pieces.length-1].natural=true;
        }
      }
    }
    if(previewSeed&&previewGeography){
      const hash=seedHash(previewSeed.seed);
      const candidates=[[41,50],[41,53],[49,47],[53,50],[57,53],[53,56],[37,54],[34,43]];
      const planned=candidates.map(([x,y])=>({x,y,name:"Nova Vila"}))
        .map(record=>planFoundation(record,cities,pieces,roads)).find(result=>!("error" in result));
      const corridor=planned&&!("error" in planned)
        ? sampleRoad(planned.road.points,roadAnchors(planned.pieces,[...cities,planned.city])):[];
      for(let y=1;y<53;y++)for(let x=1;x<60;x++){
        if(cities.some(city=>Math.hypot(x+.5-city.wall.x,y+.5-city.wall.y)<city.wall.radius+.45))continue;
        const meadow=planned&&!("error" in planned) && (Math.hypot(x+.5-planned.city.wall.x,y+.5-planned.city.wall.y)<planned.city.wall.radius+1 ||
          corridor.some(point=>Math.hypot(x+.5-point.x,y+.5-point.y)<1.8));
        if(meadow)continue;
        const glade=Math.sin(x*.19+y*.38+hash%39)*.38+Math.cos(y*.42-x*.32+hash%71)*.34+
          Math.sin(x*.71+y*.60)*.16;
        const random=seedHash(previewSeed.seed+":"+x+":"+y)/4294967296;
        const bank=Math.min(Math.abs(x+.5-riverBank(y+.5,-1)),Math.abs(x+.5-riverBank(y+.5,1)));
        const riverside=isEnvironmentProof&&bank<2.35&&Math.abs(y-16)>.75&&random<.39;
        if(!riverside&&(glade<.31||random>previewGeography.woodland))continue;
        const kind=riverside?(random<.12?"rock":random<.28?"flowers":"tree"):
          random<.10?"shrub":random<(isEnvironmentProof?.35:.22)?"tree":"conifers";
        if(add(kind,x,y)&&kind!=="rock")pieces[pieces.length-1].natural=true;
      }
    }
    if (isLandscapeProof && !previewSeed && new URLSearchParams(window.location.search).get("composicao") !== "0") {
      // A separate demonstration layout. Every addition passes the same lot and road checks.
      for(let x=14;x<=20;x++)add("stone",x,20);
      fillDistrict(capital,["townhouse","house","townhouse","house","stall","fountain","garden","cypress"],
        (x,y)=>-Math.abs(y-18)*2-Math.abs(x-18),"noble");
      fillDistrict(capital,["house","townhouse","house","townhouse","stall","garden","cypress"],
        (x,y)=>-Math.abs(y-11)*2-Math.abs(x-18),"prosperous");
      fillDistrict(verde,["house","house","orchard","crop","garden"],(x,y)=>-Math.abs(y-22)-Math.abs(x-47));
      for (const [cx,cy,rx,ry] of [[5,22,4,3],[9,30,5,4],[24,24,3,5],[32,13,3,5],[44,8,5,4],[53,27,4,4],[37,35,4,5],...(isUrbanProof?[[19,4,8,4],[28,5,5,4],[38,8,6,5],[34,18,3,5],[24,32,4,3]]:[])]) {
        for(let y=cy-ry;y<=cy+ry;y++) for(let x=cx-rx;x<=cx+rx;x++){
          const seed=Math.sin(x*12.11+y*37.3);
          if(seed<.12 || ((x-cx)/rx)**2+((y-cy)/ry)**2>1+seed*.15) continue;
          if(cities.some(city=>Math.hypot(x+.5-city.wall.x,y+.5-city.wall.y)<city.wall.radius+.4))continue;
          add(seed>.75?"tree":seed>.37?"conifers":"shrub",x,y,{facing:(x+y)%2 as 0|1});
        }
      }
    }
    for(const city of cities.slice(0,2)){
      const {min,max}=city.bounds;
      const kind="sawmill";
      const luxury=city.id==="capital"?"imperial":"prosperous";
      const plots=[];
      for(let y=min.y;y<=max.y;y++)for(let x=min.x;x<=max.x;x++)plots.push({x,y});
      if(city.id==="capital")plots.sort((a,b)=>(b.x+b.y)-(a.x+a.y));
      plots.some(({x,y})=>add(kind,x,y,{luxury,facing:city.id==="capital"?0:1}));
    }
  }
  if (!living) return {pieces,roads};
  const architecture = pieces.map(piece => {
    if (!buildingRule(piece.kind)) return piece;
    const city = cityAt(piece, cities);
    if (!city) return piece;
    const profile = showcaseArchitecture.preferences[city.id];
    const fixed = city.id === capital.id ? capitalLuxury : undefined;
    return { ...piece, luxury: fixed ?? piece.luxury ?? profile };
  });
  return {pieces:architecture,roads};
}
