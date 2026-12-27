import { applyCityArchitecture, type Architecture } from "./architecture";
import type { City } from "./cities";
import { roadAnchors, roadWidth, sampleRoad, type TerritoryRoad } from "./territorialRoads";
import { activeLakes, footprint, isBridgeKind, isRoad, isSurface, luxuryLevels, pond, riverBank, SIZE, withValleyGeography, type Piece } from "./valley";
import { valleyLandscape,type ValleySeed } from "./valleyGeography";

const ranks = Object.keys(luxuryLevels);

export function campaignScene(pieces:Piece[],roads:TerritoryRoad[],cities:City[],architecture:Architecture,seed?:ValleySeed) {
  return withValleyGeography(seed,()=>{
    const anchors=roadAnchors(pieces,cities);
    const skirt=seed?.version===3?48:0;
    return {
      world:{size:SIZE,seed:seed?.seed??"vale",lake:pond,...(skirt&&seed?{lakes:activeLakes(),bankStart:-skirt,landscape:valleyLandscape(seed.seed)}:{}),
        banks:Array.from({length:(SIZE+skirt*2)*2+1},(_,i)=>[riverBank(i/2-skirt,-1),riverBank(i/2-skirt,1)])},
      roads:roads.map(road=>({material:road.material,width:roadWidth[road.material],points:sampleRoad(road.points,anchors)})),
      pieces:pieces.map(piece=>{
        const cityStyle=applyCityArchitecture(piece,architecture,cities);
        const luxury=piece.luxury??cityStyle.luxury??"rustic";
        return {
          piece:{...piece,luxury},
          size:footprint(piece),
          rank:Math.max(0,ranks.indexOf(luxury)),
          surface:isRoad(piece.kind)||isSurface(piece),
          bridge:isBridgeKind(piece.kind),
        };
      }),
    };
  });
}
