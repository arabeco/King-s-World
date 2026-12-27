import { spriteWidth } from "./assetScale";
import type { Architecture } from "./architecture";
import { pieceArtKey, pieceThumbnail, type Art } from "./landscape";
import { contains, type City } from "./cities";
import { campaignScene } from "./campaignScene";
import { footprint, isLandscapeDecoration, isBridgeKind, isRoad, isSurface, luxuryLevels, type Cell, type Piece } from "./valley";
import type { TerritoryRoad } from "./territorialRoads";
import { curveSamples, type UrbanStroke } from "./urbanCurves";
import { seedHash, valleyRegionSize, woodlandField, type ValleySeed } from "./valleyGeography";
import { lakeEdge } from "./sharedValleyWater";
import { medievalTheme, resolveArchitecturalSprites, spriteLighting, spritePerspective, type ArchitecturalSpriteSet } from "./architecturalSprites";
import { bankAt, center, screen, toWorld, visibleItems, spriteUnits, lowPlantSpriteWidth, treeSpriteWidth, naturalSpriteAnchor, worldOverviewZoom, type DistrictGround, type Item, type Point, type View, type World } from "../comparacao-vila/pintura";
import { urbanCourtLookup, type Court } from "../comparacao-vila/tecidoUrbano";

const medievalSprites: ArchitecturalSpriteSet[] = ([
  ["townhouse","azul"],
  ["tavern","estalagem"],
] as const).map(([kind,pack])=>{
  const anchor={x:.5,y:.62};
  const view=(turn:number)=>({asset:"/comparacao-vila/sprites/"+pack+"-"+turn+".webp",anchor});
  return {kind,luxury:"prosperous",theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
    footprint:footprint({x:0,y:0,kind,facing:0}),widthInLots:2.15,views:[view(0),view(1),view(2),view(3)]};
});

const originalView=(asset:string,mirror?:true,widthScale?:number,anchorY=.80)=>({asset:"/prototype/art/"+asset+".webp",anchor:{x:.5,y:anchorY},mirror,widthScale});
const rusticHall:Piece={kind:"hall",luxury:"rustic",x:0,y:0,facing:0};
medievalSprites.push({
  kind:"hall",luxury:"rustic",theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
  footprint:footprint(rusticHall),widthInLots:(spriteWidth(rusticHall,"hall-rustic-0")??124)/spriteUnits,framing:"trimmed",
  views:[originalView("hall-rustic-0"),originalView("hall-rustic-verso-1-25d"),
    originalView("hall-rustic-verso-2-25d"),originalView("hall-rustic-1")],
});
// Preserve the original visual height across wider front and narrower quarter views.
const monumentScales=[
  ["prosperous","monument",1,.99,.94],
  ["noble","monument-luxury-noble-front",.94,.96,.90],
  ["royal","monument-luxury-royal-front",.91,.93,.90],
  ["imperial","monument-luxury-imperial-front",.96,.98,.92],
] as const;
medievalSprites.push(...monumentScales.map(([luxury,front,first,back,last]):ArchitecturalSpriteSet=>{
  const piece={kind:"monument",luxury,x:0,y:0,facing:0} as const;
  const size=footprint(piece);
  const view=(turn:number,scale:number)=>originalView(`monument-${luxury}-${turn}-25d`,undefined,scale);
  return {kind:piece.kind,luxury,theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
    footprint:size,widthInLots:(spriteWidth(piece,front)??(size.x+size.y)*31)/spriteUnits,framing:"trimmed",
    views:[originalView(front),view(1,first),view(2,back),view(3,last)]};
}));

const civicViews=[
  ["citadel","rustic","citadel-luxury-rustic",0,[
    originalView("citadel-rustic-1-v2-25d",undefined,1.04),
    originalView("citadel-rustic-2-v2-25d",undefined,1.04),
    originalView("citadel-rustic-3-v2-25d",undefined,.99),
  ]],
  ["citadel","prosperous","citadel-luxury-prosperous",0,[
    originalView("citadel-prosperous-1-25d",undefined,.96),
    originalView("citadel-prosperous-2-25d",undefined,.96),
    originalView("citadel-prosperous-3-25d",undefined,.96),
  ]],
  ["citadel","noble","citadel-luxury-noble",0,[
    originalView("citadel-noble-1-25d"),
    originalView("citadel-noble-2-25d"),
    originalView("citadel-noble-3-25d",undefined,.94),
  ]],
  ["citadel","royal","citadel",0,[
    originalView("citadel-royal-1-v2-25d",undefined,.95),
    originalView("citadel-royal-2-v2-25d",undefined,.95),
    originalView("citadel-royal-3-v2-25d"),
  ]],
  ["citadel","imperial","citadel-luxury-imperial",0,[
    originalView("citadel-imperial-1-25d",undefined,.94),
    originalView("citadel-imperial-2-25d",undefined,.93),
    originalView("citadel-imperial-3-25d",undefined,.95),
  ]],
  ["hall","noble","hall-luxury-noble-0",3,[
    originalView("hall-noble-1-25d",undefined,.97),
    originalView("hall-noble-2-25d",undefined,.97),
    originalView("hall-luxury-noble-1"),
  ]],
  ["hall","prosperous","hall-prosperous-0",3,[
    originalView("hall-prosperous-1-25d",undefined,.91),
    originalView("hall-prosperous-2-25d",undefined,.92),
    originalView("hall-prosperous-1"),
  ],"hall-luxury-prosperous-rear"],
  ["hall","imperial","hall-luxury-imperial-0",3,[
    originalView("hall-imperial-1-25d",undefined,1.02),
    originalView("hall-imperial-2-25d",undefined,1.02),
    originalView("hall-luxury-imperial-1"),
  ]],
  ["hall","royal","hall-luxury-royal-0",3,[
    originalView("hall-royal-1-v2-25d",undefined,.98),
    originalView("hall-royal-2-v2-25d",undefined,.98),
    originalView("hall-royal-3-v2-25d"),
  ],"hall-luxury-royal-rear"],
  ["palace","royal","palace-luxury-royal-front",2,[
    originalView("palace-royal-1-25d"),
    originalView("palace-luxury-royal-rear",undefined,.98),
    originalView("palace-royal-3-25d",undefined,.96),
  ]],
  ["palace","imperial","palace-luxury-imperial-front",2,[
    originalView("palace-imperial-1-25d",undefined,1.01),
    originalView("palace-luxury-imperial-rear"),
    originalView("palace-imperial-3-25d",undefined,1.03),
  ]],
  ["cathedral","noble","cathedral-luxury-noble-front",2,[
    originalView("cathedral-noble-1-25d",undefined,.86),
    originalView("cathedral-luxury-noble-rear"),
    originalView("cathedral-noble-3-25d",undefined,.86),
  ]],
  ["cathedral","royal","cathedral-luxury-royal-front",2,[
    originalView("cathedral-royal-1-25d",undefined,.91),
    originalView("cathedral-luxury-royal-rear"),
    originalView("cathedral-royal-3-25d",undefined,.97),
  ]],
  ["cathedral","imperial","cathedral-luxury-imperial-front",2,[
    originalView("cathedral-imperial-1-25d",undefined,.94),
    originalView("cathedral-luxury-imperial-rear"),
    originalView("cathedral-imperial-3-25d",undefined,1.03),
  ]],
] as const;
medievalSprites.push(...civicViews.map(([kind,luxury,front,legacyOddTurn,rotations,legacyOddAsset]):ArchitecturalSpriteSet=>{
  const piece={kind,luxury,x:0,y:0,facing:0} as const;
  return {kind,luxury,theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
    footprint:footprint(piece),widthInLots:spriteWidth(piece,front)!/spriteUnits,framing:"trimmed",
    legacyOddTurn,legacyOddView:legacyOddAsset?originalView(legacyOddAsset):undefined,
    views:[originalView(front),...rotations]};
}));
// The outer piers span two lot centers in the calibrated sprites.
const aqueductCalibration = [["royal",104.2,103],["imperial",100.14,103.75]] as const;
medievalSprites.push(...aqueductCalibration.map(([luxury,frontWidth,rearWidth]):ArchitecturalSpriteSet=>{
  const kind="aqueduct";
  const anchor={x:.517,y:.78};
  const front={...originalView(`aqueduct-${luxury}-frente-25d`),anchor};
  const rear={...originalView(`aqueduct-${luxury}-verso-25d`,undefined,rearWidth/frontWidth),anchor};
  const legacyOddView=originalView(`aqueduct-luxury-${luxury}-front`,undefined,131/frontWidth);
  return {kind,luxury,theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
    footprint:footprint({kind,x:0,y:0,facing:0}),widthInLots:frontWidth/spriteUnits,framing:"trimmed",reuse:"paired",
    legacyOddTurn:3,legacyOddView,views:[{...front,mirror:true},rear,{...rear,mirror:true},front]};
}));

type OriginalPair = readonly [Piece["kind"],NonNullable<Piece["luxury"]>,string,string,number?];
function pairedOriginal([kind,luxury,front,rear,rearWidthScale]:OriginalPair,legacyScale=false):ArchitecturalSpriteSet{
  const piece={x:0,y:0,kind,luxury,facing:0 as const};
  const size=footprint(piece);
  const landscapeWidth=kind==="garden"?lowPlantSpriteWidth:kind==="orchard"?treeSpriteWidth:undefined;
  const width=landscapeWidth??(legacyScale?spriteWidth(piece,front):undefined)??(size.x+size.y)*31;
  const anchorY=landscapeWidth===undefined ? .80 : naturalSpriteAnchor;
  return {kind,luxury,theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
    footprint:size,widthInLots:width/spriteUnits,framing:"trimmed",reuse:"paired",
    views:[originalView(front,undefined,undefined,anchorY),originalView(rear,undefined,rearWidthScale,anchorY),
      originalView(rear,true,rearWidthScale,anchorY),originalView(front,true,undefined,anchorY)]};
}

const fieldPairs=[
  ["crop","rustic","crop-luxury-rustic-front","crop-luxury-rustic-verso-25d"],
  ["crop","noble","crop-luxury-noble-front","crop-luxury-noble-verso-25d"],
  ["crop","royal","crop-luxury-royal-front","crop-luxury-royal-verso-25d"],
  ["crop","imperial","crop-luxury-imperial-front","crop-luxury-imperial-verso-25d"],
] as const;

const productionPairs=[
  ["barracks","noble","barracks-luxury-noble-front","barracks-noble-verso-25d",1.04],
  ["barracks","royal","barracks-luxury-royal-front","barracks-royal-verso-25d",1.03],
  ["barracks","imperial","barracks-luxury-imperial-front","barracks-imperial-verso-25d",1.04],
  ["formal-garden","prosperous","formal-garden-prosperous-frente-25d","formal-garden-prosperous-verso-25d"],
  ["orchard","noble","orchard-noble-frente-25d","orchard-noble-verso-25d"],
  ["orchard","royal","orchard-royal-frente-25d","orchard-royal-verso-25d"],
  ["orchard","imperial","orchard-imperial-frente-25d","orchard-imperial-verso-25d"],
  ["formal-garden","noble","formal-garden-luxury-noble-front","formal-garden-noble-verso-25d"],
  ["formal-garden","royal","formal-garden-luxury-royal-front","formal-garden-royal-verso-25d"],
  ["formal-garden","imperial","formal-garden-luxury-imperial-front","formal-garden-imperial-verso-25d",.98],
  ["plaza","royal","plaza-luxury-royal-front","plaza-luxury-royal-verso-25d"],
  ["plaza","imperial","plaza-luxury-imperial-front","plaza-luxury-imperial-verso-25d"],
  ["quarry","royal","quarry-luxury-royal-front","quarry-luxury-royal-verso-25d"],
  ["quarry","imperial","quarry-luxury-imperial-front","quarry-luxury-imperial-verso-25d"],
  ["plaza","prosperous","plaza","plaza-luxury-prosperous-verso-25d"],
  ["plaza","noble","plaza-luxury-noble-front","plaza-luxury-noble-verso-25d"],
  ["orchard","prosperous","orchard","orchard-luxury-prosperous-verso-25d"],
  ["bronze-statue","imperial","bronze-statue-luxury-imperial-front","bronze-statue-luxury-imperial-verso-25d"],
  ["fountain","noble","fountain-luxury-noble-front","fountain-luxury-noble-verso-25d",0.94],
  ["garden","noble","garden-luxury-noble-front","garden-luxury-noble-verso-25d"],
  ["garden","royal","garden-luxury-royal-front","garden-luxury-royal-verso-25d"],
  ["garden","imperial","garden-luxury-imperial-front","garden-luxury-imperial-verso-25d"],
  ["quarry","noble","quarry-luxury-noble-front","quarry-luxury-noble-verso-25d"],
  ["watchtower","imperial","watchtower-luxury-imperial-front","watchtower-luxury-imperial-verso-25d"],
  ["bronze-statue","noble","bronze-statue-luxury-noble-front","bronze-statue-luxury-noble-verso-25d"],
  ["bronze-statue","royal","bronze-statue-luxury-royal-front","bronze-statue-luxury-royal-verso-25d"],
  ["fountain","rustic","fountain-luxury-rustic-front","fountain-luxury-rustic-verso-25d"],
  ["garden","rustic","garden-luxury-rustic-front","garden-luxury-rustic-verso-25d"],
  ["sawmill","prosperous","sawmill-luxury-prosperous","sawmill-luxury-prosperous-verso-25d"],
  ["library","prosperous","library-luxury-prosperous-front","library-luxury-prosperous-verso-25d"],
  ["library","noble","library-luxury-noble-front","library-luxury-noble-verso-25d"],
  ["library","royal","library-luxury-royal-front","library-luxury-royal-verso-25d"],
  ["library","imperial","library-luxury-imperial-front","library-luxury-imperial-verso-25d"],
  ["quarry","prosperous","quarry","quarry-luxury-prosperous-verso-25d"],
  ["watchtower","prosperous","watchtower","watchtower-luxury-prosperous-verso-25d"],
  ["watchtower","noble","watchtower-luxury-noble-front","watchtower-luxury-noble-verso-25d"],
  ["watchtower","royal","watchtower-luxury-royal-front","watchtower-luxury-royal-verso-25d"],
  ["guildhall","prosperous","guildhall-luxury-prosperous-front","guildhall-luxury-prosperous-verso-25d"],
  ["theater","noble","theater-luxury-noble-front","theater-luxury-noble-verso-25d"],
  ["theater","royal","theater-luxury-royal-front","theater-luxury-royal-verso-25d"],
  ["theater","imperial","theater-luxury-imperial-front","theater-luxury-imperial-verso-25d"],
  ["port","noble","port-luxury-noble-front","port-luxury-noble-verso-25d"],
  ["port","royal","port-luxury-royal-front","port-luxury-royal-verso-25d"],
  ["port","imperial","port-luxury-imperial-front","port-luxury-imperial-verso-25d"],
  ["market","prosperous","market","market-luxury-prosperous-verso-25d"],
  ["stall","rustic","stall-luxury-rustic-front","stall-luxury-rustic-verso-25d"],
  ["stall","prosperous","stall","stall-luxury-prosperous-verso-25d"],
  ["granary","rustic","granary-luxury-rustic-front","granary-luxury-rustic-verso-25d"],
  ["granary","prosperous","granary","granary-luxury-prosperous-verso-25d"],
  ["infirmary","rustic","infirmary-luxury-rustic-front","infirmary-luxury-rustic-verso-25d"],
  ["forge","prosperous","forge-prosperous-0","forge-luxury-prosperous-verso-25d"],
  // The sails project past the tower in front and are partly hidden from behind.
  ["mill","prosperous","mill-prosperous-0","mill-luxury-prosperous-verso-25d",308/420],
  ["house","royal","house-luxury-royal-0","house-luxury-royal-verso-25d"],
  ["warehouse","prosperous","warehouse","warehouse-luxury-prosperous-verso-25d"],
  ["noblehouse","prosperous","noblehouse-luxury-prosperous-front","noblehouse-luxury-prosperous-verso-25d"],
  ["temple","prosperous","temple","temple-luxury-prosperous-verso-25d"],
  ["well","rustic","well-luxury-rustic-front","well-luxury-rustic-verso-25d"],
  ["well","prosperous","well","well-luxury-prosperous-verso-25d"],
  ["well","noble","well-luxury-noble-front","well-luxury-noble-verso-25d"],
  ["well","royal","well-luxury-royal-front","well-luxury-royal-verso-25d"],
  ["well","imperial","well-luxury-imperial-front","well-luxury-imperial-verso-25d"],
  ["house","rustic","house-rustic-0","house-rustic-1"],
  ["house","prosperous","house-prosperous-0","house-prosperous-1"],
  ["house","noble","house-luxury-noble-0","house-luxury-noble-1"],
  ["house","imperial","house-luxury-imperial-0","house-luxury-imperial-1"],
  ["townhouse","rustic","townhouse-luxury-rustic-front","townhouse-luxury-rustic-rear"],
  ["townhouse","noble","townhouse-luxury-noble-front","townhouse-luxury-noble-rear"],
  ["townhouse","royal","townhouse-luxury-royal-front","townhouse-luxury-royal-rear"],
  ["townhouse","imperial","townhouse-luxury-imperial-front","townhouse-luxury-imperial-rear"],
  ["guildhall","rustic","guildhall-luxury-rustic-front","guildhall-luxury-rustic-rear"],
  ["guildhall","noble","guildhall-luxury-noble-front","guildhall-luxury-noble-rear"],
  ["guildhall","royal","guildhall-luxury-royal-front","guildhall-luxury-royal-rear"],
  ["guildhall","imperial","guildhall-luxury-imperial-front","guildhall-luxury-imperial-rear"],
  ["market","noble","market-luxury-noble-front","market-luxury-noble-rear"],
  ["market","royal","market-luxury-royal-front","market-luxury-royal-rear"],
  ["market","imperial","market-luxury-imperial-front","market-luxury-imperial-rear"],
] as const satisfies readonly OriginalPair[];
const calibratedPairs=[
  ["forge","rustic"],["forge","noble"],["forge","royal"],["forge","imperial"],["market","rustic"],
] as const;
const servicePairs=[
  ["bank","rustic"],["bank","noble"],["bank","royal"],["bank","imperial"],
  ["warehouse","rustic"],["warehouse","noble"],["warehouse","royal"],["warehouse","imperial"],
  ["hospital","rustic"],["hospital","noble"],["hospital","royal"],["hospital","imperial"],
] as const;
const residenceAndWorkshopPairs=[
  ["noblehouse","rustic"],["noblehouse","noble"],["noblehouse","royal"],["noblehouse","imperial"],
  ["mill","rustic"],["mill","noble"],["mill","royal"],["mill","imperial"],
  ["sawmill","rustic"],["sawmill","noble"],["sawmill","royal"],["sawmill","imperial"],
] as const;
const civicPairs=[
  ["embassy","rustic"],["embassy","noble"],["embassy","royal"],["embassy","imperial"],
  ["temple","rustic"],["temple","noble"],["temple","royal"],["temple","imperial"],
  ["university","noble"],["university","royal"],["university","imperial"],
  ["tavern","noble"],["tavern","royal"],["tavern","imperial"],
] as const;
const completedFamilyPairs=[
  ["stall","noble"],["stall","royal"],["stall","imperial"],
  ["granary","noble"],["granary","royal"],["granary","imperial"],
  ["infirmary","prosperous"],["infirmary","noble"],["infirmary","royal"],["infirmary","imperial"],
] as const;
const fountains=[
  ["fountain","prosperous","fountain"],
  ["fountain","royal","fountain-luxury-royal-front"],
  ["fountain","imperial","fountain-luxury-imperial-front"],
  ["marble-fountain","prosperous","marble-fountain"],
  ["marble-fountain","noble","marble-fountain-luxury-noble-front"],
  ["marble-fountain","royal","marble-fountain-luxury-royal-front"],
  ["marble-fountain","imperial","marble-fountain-luxury-imperial-front"],
] as const;
function symmetricOriginal(kind:Piece["kind"],luxury:NonNullable<Piece["luxury"]>,asset:string,reflectQuarterTurns=false):ArchitecturalSpriteSet {
  const anchorY=kind==="garden" ? naturalSpriteAnchor : .80;
  const view=originalView(asset,undefined,undefined,anchorY);
  const quarterView=reflectQuarterTurns?{...view,mirror:true as const}:view;
  const size=footprint({x:0,y:0,kind,facing:0});
  const width=kind==="garden"?lowPlantSpriteWidth:(size.x+size.y)*31;
  return {kind,luxury,theme:medievalTheme,perspective:spritePerspective,lighting:spriteLighting,
    footprint:size,widthInLots:width/spriteUnits,framing:"trimmed",reuse:"symmetric",
    views:[view,quarterView,view,quarterView]};
}
medievalSprites.push(
  ...calibratedPairs.map(([kind,luxury])=>pairedOriginal([kind,luxury,
    kind+"-luxury-"+luxury+"-front",kind+"-luxury-"+luxury+"-rear"])),
  ...productionPairs.map(pair=>pairedOriginal(pair,true)),
  ...fieldPairs.map(pair=>pairedOriginal(pair)),
  ...[...servicePairs,...residenceAndWorkshopPairs,...civicPairs].map(([kind,luxury])=>pairedOriginal([kind,luxury,
    kind+"-luxury-"+luxury+"-front",kind+"-luxury-"+luxury+"-rear"],true)),
  ...completedFamilyPairs.map(([kind,luxury])=>pairedOriginal([kind,luxury,
    kind+"-luxury-"+luxury+"-front",kind+"-luxury-"+luxury+"-verso-25d"],true)),
  ...fountains.map(([kind,luxury,asset])=>symmetricOriginal(kind,luxury,asset)),
  // The rectangular rows switch axis on quarter turns and repeat on opposite turns.
  symmetricOriginal("crop","prosperous","crop",true),
  symmetricOriginal("garden","prosperous","garden",true),
);

export const campaignSpriteSet=(piece:Piece,theme?:string)=>
  resolveArchitecturalSprites(medievalSprites,piece,theme)??
  (piece.kind==="tavern"&&(!piece.luxury||piece.luxury==="rustic")?resolveArchitecturalSprites(medievalSprites,{...piece,luxury:"prosperous"},theme):undefined);

export const hasFourViews=(piece:Piece)=>Boolean(campaignSpriteSet(piece));
// Saved binary facings retain their original artwork until the first explicit quarter turn.
export const campaignSpriteTurn=(piece:Piece,set=campaignSpriteSet(piece))=>
  piece.turn??(piece.facing===1?set?.legacyOddTurn??1:0);
export const campaignSpriteView=(piece:Piece,set:ArchitecturalSpriteSet)=>
  (piece.turn===undefined&&piece.facing===1?set.legacyOddView:undefined)??set.views[campaignSpriteTurn(piece,set)];

const groundRoles:Partial<Record<Piece["kind"],string>>={
  crop:"Cultivo",orchard:"Carvalho",tree:"Carvalho",conifers:"Espinheiro",cypress:"Espinheiro",
  garden:"Flores","formal-garden":"Flores",flowers:"Flores",shrub:"Arbusto",rock:"Rocha",outcrop:"Rocha",
};

function forestEdge(items:Item[],roads:ReturnType<typeof campaignScene>["roads"],world:World,art:Art){
  const trees=items.filter(item=>item.natural&&["Carvalho","Espinheiro"].includes(item.model));
  const occupied=new Set<string>();
  const at=(x:number,y:number)=>Math.floor(x)+","+Math.floor(y);
  for(const item of items){
    for(let y=Math.floor(item.y);y<item.y+item.d;y++)for(let x=Math.floor(item.x);x<item.x+item.w;x++)occupied.add(at(x,y));
  }
  const roadSamples=roads.flatMap(road=>road.points);
  const seed=seedHash(world.seed??"vale");
  const understory:Item[]=[];
  for(const parent of trees){
    const root=center(parent);
    const density=trees.filter(tree=>tree!==parent&&Math.hypot(tree.x-parent.x,tree.y-parent.y)<3.6).length;
    if(density===0)continue;
    for(let i=0;i<Math.min(5,density+1);i++){
      const sample=seedHash(seed+"/"+parent.x+"/"+parent.y+"/"+i);
      const angle=(sample%4096)*Math.PI/2048;
      const reach=.82+((sample>>>12)%160)*.007;
      const x=root.x+Math.cos(angle)*reach,y=root.y+Math.sin(angle)*reach;
      if(x<0||y<0||x>=world.size||y>=world.size||occupied.has(at(x,y)))continue;
      const [west,east]=bankAt(world,y);
      if(x>west-.34&&x<east+.34)continue;
      const lake=world.lake;
      if(((x-lake.x)/(lake.rx+.3))**2+((y-lake.y)/(lake.ry+.3))**2<=1)continue;
      if(roadSamples.some(point=>Math.hypot(point.x-x,point.y-y)<.65))continue;
      const sapling=i<2&&density>1;
      const species=sapling?(parent.model==="Espinheiro"?"env-pine":"env-oak"):"env-shrub";
      const url=art[species]?.url;
      if(!url)continue;
      occupied.add(at(x,y));
      understory.push({x,y,w:0,d:0,kind:sapling?"tree":"shrub",model:sapling?parent.model:"Arbusto",
        turn:sample%2,rank:0,natural:true,art:url,scenery:true,visualScale:.45+((sample>>>20)%40)*.01});
    }
  }
  return understory;
}

function cityFringes(items:Item[],world:World,cities:City[],art:Art,roads:ReturnType<typeof campaignScene>["roads"]):Item[]{
  const key=(x:number,y:number)=>x+","+y;
  const built=new Map<string,Item>();
  const occupied=new Set<string>();
  for(const item of items){
    for(let x=Math.floor(item.x);x<Math.ceil(item.x+item.w);x++){
      for(let y=Math.floor(item.y);y<Math.ceil(item.y+item.d);y++){
        occupied.add(key(x,y));
        if(!item.natural&&!item.scenery)built.set(key(x,y),item);
      }
    }
  }
  for(const {points,width} of roads)for(const {x,y} of points){
    occupied.add(key(Math.floor(x),Math.floor(y)));
    occupied.add(key(Math.floor(x-width*.5),Math.floor(y-width*.5)));
    occupied.add(key(Math.floor(x+width*.5),Math.floor(y+width*.5)));
  }
  const scenery:Item[]=[];
  for(const city of cities){
    const {x:cx,y:cy,radius}=city.wall;
    for(let y=Math.floor(cy-radius-3);y<=cy+radius+3;y++){
      for(let x=Math.floor(cx-radius-3);x<=cx+radius+3;x++){
        if(x<0||y<0||x>=world.size||y>=world.size||occupied.has(key(x,y)))continue;
        const ring=Math.hypot(x+.5-cx,y+.5-cy);
        if(ring<radius*.72||ring>radius+2.8)continue;
        const neighbors=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].map(([a,b])=>built.get(key(a,b)));
        const settled=neighbors.filter((item):item is Item=>item!==undefined);
        const cultivated=settled.some(item=>["orchard","crop","garden","formal-garden"].includes(item.kind));
        if(!settled.length||settled.length>2||(!cultivated&&settled.some(item=>item.model==="Solo")))continue;
        const hash=seedHash((world.seed??"vale")+"/fringe/"+x+"/"+y);
        if(hash%11>(cultivated?6:3))continue;
        const px=x+.28+(hash%19)*.021,py=y+.32+((hash>>>10)%17)*.021;
        const [west,east]=bankAt(world,py);
        if(px>west-.6&&px<east+.6)continue;
        if(world.lakes?.some(lake=>{
          const dx=(px-lake.x)/(lake.rx+.65),dy=(py-lake.y)/(lake.ry+.65);
          return Math.hypot(dx,dy)<=lakeEdge(lake,Math.atan2(dy,dx));
        }))continue;
        const role=hash%7===0?"env-rock":"env-shrub";
        const asset=art[role]?.url;
        if(!asset)continue;
        scenery.push({x:px,y:py,w:0,d:0,natural:true,kind:role==="env-rock"?"rock":"shrub",
          model:role==="env-rock"?"Rocha":"Arbusto",rank:0,turn:hash%2,scenery:true,art:asset,
          visualScale:.44+(hash%13)*.032});
      }
    }
  }
  return scenery;
}

function roadsideGroves(items:Item[],world:World,cities:City[],roads:ReturnType<typeof campaignScene>["roads"],art:Art){
  const key=(x:number,y:number)=>Math.floor(x)+","+Math.floor(y);
  const occupied=new Set<string>();
  for(const item of items)for(let y=Math.floor(item.y);y<item.y+Math.max(1,item.d);y++)
    for(let x=Math.floor(item.x);x<item.x+Math.max(1,item.w);x++)occupied.add(key(x,y));
  for(const {points,width} of roads)for(const point of points)
    for(const dx of [-width,0,width])for(const dy of [-width,0,width])occupied.add(key(point.x+dx,point.y+dy));

  const groves:Item[]=[];
  for(const road of roads){
    let spacing=0;
    for(let i=1;i<road.points.length;i++){
      const before=road.points[i-1],at=road.points[i],dx=at.x-before.x,dy=at.y-before.y;
      const distance=Math.hypot(dx,dy);
      if(distance<.001)continue;
      spacing+=distance;
      if(spacing<5)continue;
      spacing=0;
      const sample=seedHash((world.seed??"vale")+"/roadside/"+key(at.x,at.y));
      if(sample%11>4||cities.some(({wall})=>Math.hypot(at.x-wall.x,at.y-wall.y)<wall.radius+.5))continue;
      const side=sample&1?1:-1;
      for(let j=0;j<2+sample%2;j++){
        const reach=side*(road.width*.5+1.1+j*.5),along=(j-1)*.8;
        const x=at.x+(dx*along-dy*reach)/distance,y=at.y+(dy*along+dx*reach)/distance;
        const [west,east]=bankAt(world,y),bankDistance=Math.max(west-x,x-east);
        if(x<0||y<0||x>=world.size||y>=world.size||bankDistance<.8||occupied.has(key(x,y)))continue;
        if(world.lakes?.some(lake=>{
          const dx=(x-lake.x)/(lake.rx+.35),dy=(y-lake.y)/(lake.ry+.35);
          return Math.hypot(dx,dy)<=lakeEdge(lake,Math.atan2(dy,dx));
        }))continue;
        const tree=j===0;
        const asset=art[tree?(bankDistance<3?"env-willow":"env-oak"):"env-shrub"]?.url;
        if(!asset)continue;
        occupied.add(key(x,y));
        groves.push({x,y,w:0,d:0,kind:tree?"tree":"shrub",model:tree?"Carvalho":"Arbusto",
          turn:sample%2,rank:0,natural:true,art:asset,scenery:true,
          visualScale:tree?.71+(sample%17)*.023:.48+(sample%9)*.035});
      }
    }
  }
  return groves;
}

function regionalWoodland(world:World,items:Item[],roads:ReturnType<typeof campaignScene>["roads"],cities:City[],art:Art){
  const occupied=new Set<string>();
  const cellAt=(x:number,y:number)=>Math.floor(x)+","+Math.floor(y);
  for(const item of items)for(let y=Math.floor(item.y);y<item.y+item.d;y++)
    for(let x=Math.floor(item.x);x<item.x+item.w;x++)occupied.add(cellAt(x,y));
  for(const road of roads)for(const point of road.points)for(const dx of [-.7,0,.7])for(const dy of [-.6,0,.6])
    occupied.add(cellAt(point.x+dx,point.y+dy));
  const salt=world.seed??"vale",phase=seedHash(salt)/4294967296*2*Math.PI;
  const detail=new Map<string,Item[]>(),overview=new Map<string,Item[]>();
  let preparedRegion:Cell|undefined,preparedHits=0;
  const inLake=(x:number,y:number)=>world.lakes?.some(lake=>{
      const dx=(x-lake.x)/(lake.rx+.4),dy=(y-lake.y)/(lake.ry+.4);
      return Math.hypot(dx,dy)<=lakeEdge(lake,Math.atan2(dy,dx));
  });
  function readRegion(rx:number,ry:number,coarse:boolean){
    const cache=coarse?overview:detail,index=rx+":"+ry;
    const cached=cache.get(index);
    if(cached){
      if(!coarse&&preparedRegion?.x===rx&&preparedRegion?.y===ry){
        preparedRegion=undefined;
        preparedHits++;
      }
      cache.delete(index);cache.set(index,cached);return cached;
    }
    const result:Item[]=[];
    const left=rx*valleyRegionSize,top=ry*valleyRegionSize;
    for(let y=top;y<top+valleyRegionSize;y+=2)for(let x=left;x<left+valleyRegionSize;x+=2){
      const cover=world.landscape?.canopy(x,y)??woodlandField(x,y,phase);
      if(coarse&&(x%4!==0||y%4!==0)&&(cover<.64||(x+y)%4!==0))continue;
      const sample=seedHash(`${salt}/${x}/${y}`);
      const tx=x+.9+(((sample>>>10)&127)/127-.5)*2.8,ty=y+.9+(((sample>>>17)&127)/127-.5)*2.8;
      const [west,east]=bankAt(world,ty);
      const distanceFromRiver=Math.max(west-tx,tx-east);
      if(distanceFromRiver<=.4||inLake(tx,ty)||occupied.has(cellAt(tx,ty)))continue;
      const town=cities.some(({wall})=>Math.hypot(tx-wall.x,ty-wall.y)<wall.radius);
      const pocket=Math.sin(x*.44+y*.26+phase)*.12+.08*Math.cos(x*.29-y*.37+phase);
      const glade=Math.sin(x*.36+y*.53+phase)*Math.cos(x*.18-y*.32);
      const fringe=Math.max(0,1-Math.max(0,-tx,-ty,tx-world.size,ty-world.size)/valleyRegionSize);
      const profile=(sample>>>24)/256,broadleaf=Math.sin(x/20+y/26+phase)>.18;
      const riparian=distanceFromRiver<1.8+.8*Math.sin(ty*.29+phase);
      const grove=Math.max(0,cover+pocket-.38);
      const canopy=Math.min(.95,.045+grove*grove*5);
      const bankGrowth=riparian?.19*(.5+.5*Math.sin(ty*.39+phase)):0;
      if((sample&1023)/1024>Math.max(canopy,bankGrowth)*(1-.82*Math.max(0,glade)**3)*(town?.19:1)*fringe)continue;
      const asset=profile<.10?"env-rock":profile<.24||riparian&&profile<.37?"env-shrub":riparian?"env-willow":
        profile<(broadleaf?.87:.70)?"env-oak":profile<.93?"env-pine":"env-willow";
      const brush=asset==="env-rock"||asset==="env-shrub";
      if(coarse&&brush)continue;
      result.push({x:tx,y:ty,w:0,d:0,kind:brush?"shrub":"tree",model:brush?"Arbusto":"Carvalho",
        turn:sample%2,rank:0,natural:true,art:art[asset]?.url,scenery:true,
        visualScale:brush?.66+(sample%11)*.053:asset==="env-pine"?.67+(sample%9)*.044:
          .69+(sample%13)*.054+Math.max(0,cover-.47)*.85});
    }
    cache.set(index,result);
    if(!coarse&&detail.size>24){
      const oldest=detail.keys().next().value!;
      if(preparedRegion&&oldest===preparedRegion.x+":"+preparedRegion.y)preparedRegion=undefined;
      detail.delete(oldest);
    }
    return result;
  }
  let prepared=0;
  const warmNeighbor=(view:View)=>{
    if(view.zoom<worldOverviewZoom)return;
    const lot=toWorld({x:view.width*.5,y:view.height*.5},view);
    const cx=Math.floor(lot.x/valleyRegionSize),cy=Math.floor(lot.y/valleyRegionSize);
    const limit=Math.ceil(world.size/valleyRegionSize);
    for(let distance=1;distance<=4;distance++){
      for(let dx=-distance;dx<=distance;dx++){
        const dy=distance-Math.abs(dx);
        for(const y of dy?[cy+dy,cy-dy]:[cy]){
          const x=cx+dx;
          if(x<0||y<0||x>=limit||y>=limit||detail.has(x+":"+y))continue;
          readRegion(x,y,false);
          preparedRegion={x,y};
          prepared++;
          return;
        }
      }
    }
  };
  return {readRegion,warmNeighbor,stats:()=>({detail:detail.size,overview:overview.size,prepared,preparedRegion,preparedHits})};
}

const ranks=Object.keys(luxuryLevels);
export function paintedPiece(piece:Piece,size:Cell,art:Art,rank=Math.max(0,ranks.indexOf(piece.luxury??"rustic"))):Item {
    const {x,y,kind,facing,natural}=piece;
    const bridge=isBridgeKind(kind),surface=isRoad(kind)||isSurface(piece);
    const model=bridge?"Ponte":surface?"Solo":groundRoles[kind]??"Villa";
    const artKey=surface||bridge?undefined:pieceArtKey(piece,art);
    const asset=artKey?art[artKey]?.url??pieceThumbnail(art,kind):undefined;
    const width=artKey&&!bridge&&!natural&&!groundRoles[kind]?spriteWidth(piece,artKey):undefined;
    const environment=kind==="tree"?(Math.abs(x*13+y*7)%3===0?"env-willow":"env-oak"):
      kind==="conifers"?"env-pine":kind==="shrub"?"env-shrub":kind==="rock"||kind==="outcrop"?"env-rock":"";
    const lowlands=kind==="conifers"&&natural&&x<42&&y<34;
    const climateArt=lowlands&&(Math.floor(x*7+y*11)%4!==0)?"env-oak":environment;
    const family=art[climateArt]?.url??asset;
    const offset=isLandscapeDecoration(piece.kind)?piece.offset:undefined;
    const views=campaignSpriteSet(piece);
    const turn=bridge?facing:views?campaignSpriteTurn(piece,views):facing*2;
    const spriteView=views?campaignSpriteView(piece,views):undefined;
    return {x:x+(offset?.x??0),y:y+(offset?.y??0),w:size.x,d:size.y,model,rank,turn,kind,natural:natural===true,
      art:views?undefined:family,bridgeLuxury:bridge?piece.luxury??"rustic":undefined,visualScale:climateArt==="env-pine"?.78:undefined,spriteWidth:width,
      spriteView:views&&spriteView?{...spriteView,widthInLots:views.widthInLots*(spriteView.widthScale??1),framing:views.framing}:undefined,
      lot:{x,y},surface:piece.surface};
}

export function ruralFieldStrips(items:Item[],world:World,cities:City[],roads:ReturnType<typeof campaignScene>["roads"],streets:UrbanStroke[]){
  const used=new Set<string>();
  const key=(x:number,y:number)=>Math.floor(x)+","+Math.floor(y);
  for(const item of items){
    for(let y=Math.floor(item.y);y<item.y+Math.max(1,item.d);y++)
      for(let x=Math.floor(item.x);x<item.x+Math.max(1,item.w);x++)used.add(key(x,y));
  }
  for(const lane of [...roads.map(road=>({points:road.points,margin:road.width*.5+.25})),
    ...streets.map(street=>({points:curveSamples(street.points),margin:.65}))]){
    for(const point of lane.points)for(const dx of [-lane.margin,0,lane.margin])for(const dy of [-lane.margin,0,lane.margin])
      used.add(key(point.x+dx,point.y+dy));
  }
  const fields:Item[]=[];
  const plots=items.filter(item=>!item.natural&&(item.kind==="crop"||item.kind==="orchard"));
  for(const item of plots){
    const at=center(item);
    const city=cities.find(city=>city.id!=="capital"&&contains(city.bounds,{x:Math.floor(at.x),y:Math.floor(at.y)}));
    if(!city)continue;
    const salt=seedHash((world.seed??"vale")+"/field/"+item.x+"/"+item.y);
    const sides=[[-1,0],[0,-1],[1,0],[0,1]];
    // Prefer a broader plot when a complete neighboring strip is open.
    for(let attempt=0;attempt<8;attempt++){
      const [dx,dy]=sides[(attempt+(salt%4))%4];
      const breadth=attempt<4?2:1;
      const alongX=dx===0;
      const w=alongX?Math.min(3,Math.max(2,Math.round(item.w))):breadth;
      const d=alongX?breadth:Math.min(3,Math.max(2,Math.round(item.d)));
      const x=dx<0?Math.floor(item.x)-w:dx>0?Math.ceil(item.x+item.w):Math.floor(item.x);
      const y=dy<0?Math.floor(item.y)-d:dy>0?Math.ceil(item.y+item.d):Math.floor(item.y);
      const cells=Array.from({length:w*d},(_,i)=>({x:x+i%w,y:y+Math.floor(i/w)}));
      if(cells.some(cell=>used.has(key(cell.x,cell.y))||!contains(city.bounds,cell)))continue;
      const corners=[{x,y},{x:x+w,y},{x,y:y+d},{x:x+w,y:y+d}];
      if([...corners,...cells.map(cell=>({x:cell.x+.5,y:cell.y+.5}))].some(point=>{
        const [west,east]=bankAt(world,point.y);
        return point.x>=west-.6&&point.x<=east+.6||world.lakes?.some(lake=>{
          const a=(point.x-lake.x)/(lake.rx+.6),b=(point.y-lake.y)/(lake.ry+.6);
          return Math.hypot(a,b)<=lakeEdge(lake,Math.atan2(b,a));
        });
      }))continue;
      cells.forEach(cell=>used.add(key(cell.x,cell.y)));
      fields.push({x:x+.10,y:y+.10,w:w-.20,d:d-.20,kind:"field-ground",model:"Talhão",natural:true,scenery:true,
        rank:0,turn:0,field:{alongX,green:salt%3!==0}});
      break;
    }
  }
  return fields;
}

const residentialGround=new Set(["house","townhouse","noblehouse"]);
const commercialGround=new Set(["market","stall","forge","tavern","guildhall","warehouse","hall","plaza"]);
const fieldGround=new Set(["crop","orchard","granary","mill"]);

export function settlementGround(items:Item[],cities:City[],seed:string):DistrictGround[]{
  const districtKinds=[
    {pieces:fieldGround,color:"#b5a663",reach:1.13},
    {pieces:residentialGround,color:"#998158",reach:.85},
    {pieces:commercialGround,color:"#b39b77",reach:1.0},
  ];
  // Town color follows existing lots and softens toward the untouched ground.
  return cities.filter(city=>city.id!=="capital").flatMap(city=>districtKinds.flatMap(({pieces,color,reach})=>{
    const occupied=items.filter(item=>!item.natural&&!item.scenery&&pieces.has(item.kind)&&
      contains(city.bounds,{x:Math.floor(item.x+item.w/2),y:Math.floor(item.y+item.d/2)}));
    const neighbors=occupied.filter(item=>occupied.some(other=>other!==item&&
      Math.max(item.x-other.x-other.w,other.x-item.x-item.w,item.y-other.y-other.d,other.y-item.y-item.d)<=2.8));
    if(!neighbors.length)return [];
    const edge=new Path2D(),core=new Path2D();
    for(const item of neighbors){
      const {x,y}=center(item);
      const variation=seedHash(seed+"/bairro/"+item.x+"/"+item.y)/4294967296;
      const add=(path:Path2D,radius:number)=>{
        const rx=item.w/2+radius*(1+variation*.24),ry=item.d/2+radius;
        path.moveTo(x+rx,y);
        path.ellipse(x,y,rx,ry,(variation-.5)*.25,0,Math.PI*2);
        path.closePath();
      };
      add(edge,reach+.54);
      add(core,reach);
    }
    return [{color,edge,core}];
  }));
}

export function arrivalSegments(points:Point[],fromSecondary:boolean,toSecondary:boolean,onLand:(point:Point)=>boolean){
  const result:Point[][]=[];
  for(const end of [false,true]){
    if(end?!toSecondary:!fromSecondary)continue;
    const approach:Point[]=[];
    let distance=0;
    for(let i=0;i<points.length;i++){
      const point=points[end?points.length-1-i:i],previous=approach.at(-1);
      if(previous)distance+=Math.hypot(point.x-previous.x,point.y-previous.y);
      if(distance>6.8||!onLand(point))break;
      approach.push(point);
    }
    if(approach.length>1)result.push(approach);
  }
  return result;
}

function arrivalPlantings(items:Item[],roads:(ReturnType<typeof campaignScene>["roads"][number]&{arrivals?:Point[][]})[],
  art:Art,onLand:(point:Point)=>boolean):Item[]{
  const planted:Item[]=[];
  for(const road of roads)for(const approach of road.arrivals??[]){
    const gate=approach[0];
    for(const [index,distance] of [1.6,3.45,5.4].entries()){
      const atIndex=approach.findIndex(point=>Math.hypot(point.x-gate.x,point.y-gate.y)>=distance);
      if(atIndex<1)continue;
      const at=approach[atIndex],before=approach[atIndex-1];
      const dx=at.x-before.x,dy=at.y-before.y,length=Math.hypot(dx,dy);
      if(!length)continue;
      for(const side of [-1,1]){
        const offset=side*(road.width*.5+1.02+(index===2?.25:0));
        const x=at.x-dy/length*offset,y=at.y+dx/length*offset;
        const overlaps=(item:Item)=>x>item.x-.58&&x<item.x+item.w+.58&&y>item.y-.58&&y<item.y+item.d+.58;
        if(!onLand({x,y})||items.some(overlaps)||planted.some(overlaps))continue;
        if(roads.some(lane=>lane.points.some(point=>Math.hypot(point.x-x,point.y-y)<lane.width*.5+.45)))continue;
        const tree=index===2;
        const artUrl=art[tree?"env-oak":"env-shrub"]?.url;
        if(artUrl)planted.push({x,y,w:0,d:0,kind:tree?"tree":"shrub",model:tree?"Carvalho":"Arbusto",
          turn:side===1?0:1,rank:0,natural:true,art:artUrl,scenery:true,visualScale:tree?.82:.64+index*.12});
      }
    }
  }
  return planted;
}

export function paintedCampaign(pieces:Piece[],roads:TerritoryRoad[],cities:City[],architecture:Architecture,art:Art,seed?:ValleySeed,
  eagerCourts=false,urbanStreets:UrbanStroke[]=[],originalFields=false,originalFrontage=false,originalDistricts=false,originalArrivals=false) {
  const scene=campaignScene(pieces,roads,cities,architecture,seed);
  const items=scene.pieces.map(({piece,size,rank})=>paintedPiece(piece,size,art,rank));
  const world:World=seed?.version===3&&!originalDistricts?
    {...scene.world,districtGround:settlementGround(items,cities,seed.seed)}:scene.world;
  if(seed?.version===3){
    items.push(...cityFringes(items,scene.world,cities,art,scene.roads));
    items.push(...roadsideGroves(items,scene.world,cities,scene.roads,art));
  }
  items.push(...forestEdge(items,scene.roads,scene.world,art));
  if(seed?.version===3&&!originalFields)items.push(...ruralFieldStrips(items,scene.world,cities,scene.roads,urbanStreets));
  const secondaryGates=new Set(cities.filter(city=>city.id!=="capital").map(city=>city.id));
  const paintedRoads=seed?.version===3&&!originalArrivals?scene.roads.map((road,index)=>{
    const endpoints=roads[index].points;
    const from=endpoints[0]?.gate,to=endpoints.at(-1)?.gate;
    const arrivals=arrivalSegments(road.points,!!from&&secondaryGates.has(from),!!to&&secondaryGates.has(to),point=>{
      const radius=road.width*.5+.85;
      return [{x:point.x-radius,y:point.y},{x:point.x+radius,y:point.y},
        {x:point.x,y:point.y-radius},{x:point.x,y:point.y+radius}].every(onLand);
    });
    return {...road,arrivals};
  }):scene.roads;
  if(seed?.version===3&&!originalArrivals)items.push(...arrivalPlantings(items,paintedRoads,art,onLand));
  const forest=seed?.version===3?regionalWoodland(scene.world,items,scene.roads,cities,art):undefined;
  const chunks=new Map<string,Item[]>();
  for(const item of items){
    const key=Math.floor(item.x/8)+":"+Math.floor(item.y/8);
    const chunk=chunks.get(key);
    if(chunk)chunk.push(item);
    else chunks.set(key,[item]);
  }
  function visible(view:View){
    const corners=[{x:0,y:0},{x:view.width,y:0},{x:view.width,y:view.height},{x:0,y:view.height}].map(point=>toWorld(point,view));
    const padding=8+5/view.zoom;
    const low=(values:number[])=>Math.max(0,Math.floor((Math.min(...values)-padding)/8));
    const high=(values:number[])=>Math.min(Math.ceil(scene.world.size/8),Math.floor((Math.max(...values)+padding)/8));
    const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
    const nearby:Item[]=[];
    for(let x=low(xs);x<=high(xs);x++)for(let y=low(ys);y<=high(ys);y++){
      const chunk=chunks.get(x+":"+y);
      if(chunk)nearby.push(...chunk);
    }
    if(forest){
      const coarse=view.zoom<worldOverviewZoom;
      const first=(values:number[])=>Math.max(-1,Math.floor((Math.min(...values)-padding)/valleyRegionSize));
      const last=(values:number[])=>Math.min(Math.ceil(scene.world.size/valleyRegionSize),
        Math.floor((Math.max(...values)+padding)/valleyRegionSize));
      const edge=150;
      for(let rx=first(xs);rx<=last(xs);rx++)for(let ry=first(ys);ry<=last(ys);ry++){
        const x=rx*valleyRegionSize,y=ry*valleyRegionSize;
        const north=screen({x,y},view),south=screen({x:x+valleyRegionSize,y:y+valleyRegionSize},view);
        const west=screen({x,y:y+valleyRegionSize},view),east=screen({x:x+valleyRegionSize,y},view);
        if(east.x< -edge||west.x>view.width+edge||south.y< -edge||north.y>view.height+edge)continue;
        nearby.push(...forest.readRegion(rx,ry,coarse));
      }
    }
    return visibleItems(nearby,view).filter(item=>view.zoom>=.36||!item.scenery||item.kind!=="shrub");
  }
  let lookup:ReturnType<typeof urbanCourtLookup>|undefined;
  const courts=new WeakMap<Item,Court|null>();
  const solid=items.filter(item=>item.model!=="Solo");
  const installed=new Set(solid);
  function onLand({x,y}:Cell){
    const [west,east]=bankAt(scene.world,y);
    if(x>west&&x<east)return false;
    return !scene.world.lakes?.some(lake=>{
      const dx=(x-lake.x)/lake.rx,dy=(y-lake.y)/lake.ry;
      return Math.hypot(dx,dy)<=lakeEdge(lake,Math.atan2(dy,dx));
    });
  }
  const findCourt=(item:Item)=>{
    if(!installed.has(item))return null;
    let court=courts.get(item);
    if(court===undefined){
      lookup??=urbanCourtLookup(solid,items.filter(piece=>piece.model==="Solo"),urbanStreets,scene.roads,onLand,item=>{
        if(originalFrontage)return false;
        const at=center(item);
        const cell={x:Math.floor(at.x),y:Math.floor(at.y)};
        return cities.some(city=>city.id!=="capital"&&contains(city.bounds,cell));
      });
      court=lookup(item)??null;
      courts.set(item,court);
    }
    return court;
  };
  const visibleCourts=seed?.version===3?(figures:Item[])=>{
    if(eagerCourts&&!lookup)for(const item of solid)findCourt(item);
    return figures.flatMap(item=>{
      const court=findCourt(item);
      return court?[court]:[];
    });
  }:undefined;
  return {world,visible,roads:paintedRoads,regionalStats:forest?.stats,warmNeighbor:forest?.warmNeighbor,visibleCourts};
}

