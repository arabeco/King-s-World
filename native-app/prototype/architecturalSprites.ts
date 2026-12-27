import { footprint, type Cell, type Kind, type Luxury, type Piece, type QuarterTurn } from "./valley";

export const medievalTheme="medieval-base";
export const spritePerspective="vale-fixo";
export const spriteLighting="noroeste";

type FourViews<T> = readonly [T,T,T,T];
export type SpriteView = {asset:string;anchor:Cell;mirror?:true;widthScale?:number};
const monumentalKinds: ReadonlySet<Kind> = new Set(["citadel","palace","cathedral","hall","monument"]);
export type ArchitecturalSpriteSet = {
  kind:Kind;
  luxury:Luxury;
  theme:string;
  perspective:typeof spritePerspective;
  lighting:typeof spriteLighting;
  footprint:Cell;
  widthInLots:number;
  framing?:"trimmed";
  legacyOddTurn?:QuarterTurn;
  legacyOddView?:SpriteView;
  reuse?:"paired"|"symmetric";
  views:FourViews<SpriteView>;
};

export function compatibleSpriteSet(set:ArchitecturalSpriteSet) {
  const size=footprint({kind:set.kind,x:0,y:0,facing:0});
  const pivot=set.views[0]?.anchor;
  const assets=new Set(set.views.map(view=>view.asset));
  const viewsMatchPolicy=set.reuse===undefined
    ? assets.size===4&&set.views.every(view=>!view.mirror)
    : !monumentalKinds.has(set.kind)&&(set.reuse==="paired"
      ? assets.size===2&&[...assets].every(asset=>{
        const pair=set.views.filter(view=>view.asset===asset);
        return pair.length===2&&Boolean(pair[0].mirror)!==Boolean(pair[1].mirror)&&pair[0].widthScale===pair[1].widthScale;
      })
      : set.reuse==="symmetric"&&size.x===size.y&&(
        (assets.size<=2&&set.views.every(view=>!view.mirror))||
        (assets.size===1&&set.views.every((view,turn)=>Boolean(view.mirror)===(turn%2===1)&&
          view.widthScale===set.views[0].widthScale))
      ));
  return set.theme.length>0&&set.perspective===spritePerspective&&set.lighting===spriteLighting&&
    set.footprint.x===size.x&&set.footprint.y===size.y&&Number.isFinite(set.widthInLots)&&set.widthInLots>0&&
    set.views.length===4&&viewsMatchPolicy&&
    Boolean(pivot&&pivot.x>=0&&pivot.x<=1&&pivot.y>=0&&pivot.y<=1&&
      set.views.every(view=>view.asset.length>0&&view.anchor.x===pivot.x&&view.anchor.y===pivot.y&&
        (view.widthScale===undefined||(Number.isFinite(view.widthScale)&&view.widthScale>0))));
}

export function resolveArchitecturalSprites(sets:readonly ArchitecturalSpriteSet[],piece:Piece,theme=medievalTheme) {
  const luxury=piece.luxury??"rustic";
  const variants=sets.filter(set=>set.kind===piece.kind&&set.luxury===luxury);
  return variants.find(set=>set.theme===theme&&compatibleSpriteSet(set))??
    variants.find(set=>set.theme===medievalTheme&&compatibleSpriteSet(set));
}
