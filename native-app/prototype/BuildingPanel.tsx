import { useEffect, useState } from "react";
import { Copy, Crown, Move, RotateCw, Trash2, X } from "lucide-react";
import { canPay, costLabel, luxuryCost, luxuryOrder, stageOrder, workCost, type ascensionQuote, type Campaign } from "./campaign";
import { campaignSpriteSet, campaignSpriteView } from "./campaignPainted";
import type { SpriteView } from "./architecturalSprites";
import { buildingRule } from "./buildingCatalog";
import { buildingFunction } from "./governance";
import { ViewBuilding } from "./BuildingDetails";
import { BuildingBenefits } from "./BuildingBenefits";
import { pieceArtKey, pieceThumbnail, type Art } from "./landscape";
import { canTurn, footprint, hasDevelopment, hasLuxuryArt, luxuryLevels, name, ornaments, stages, supportsLuxury,
  type Luxury, type Ornament, type Piece, type Stage } from "./valley";

export function BuildingPanel({piece,art,state,city,ascent,moving,lotMeters,orientation,rotateBridge,onClose,onMove,onRotate,onRemove,onDuplicate,onStage,
  onLuxury,onOrnament,onAscension,onExpedition,guided}:{
  guided?:boolean;
  piece:Piece;art:Art|null;state?:Campaign;city?:string;ascent?:ReturnType<typeof ascensionQuote>;
  moving:boolean;lotMeters?:number;orientation?:SpriteView;rotateBridge?:boolean;onClose:()=>void;onMove:()=>void;onRotate:()=>void;onRemove:()=>void;onDuplicate?:()=>void;
  onStage:(stage:Stage)=>void;onLuxury:(luxury:Luxury)=>void;onOrnament:(ornament:Ornament)=>void;
  onAscension:()=>void;onExpedition:()=>void;
}) {
  const [confirmRemoval,setConfirmRemoval]=useState(false);
  const [confirmUpgrade,setConfirmUpgrade]=useState<Luxury|null>(null);
  useEffect(()=>{setConfirmUpgrade(null);setConfirmRemoval(false)},[piece.x,piece.y,piece.kind,piece.luxury,state?.rank]);
  const castle=piece.kind==="citadel", area=footprint(piece);
  const effect=buildingRule(piece.kind)?.effect??buildingFunction[piece.kind];
  const artKey=art && pieceArtKey(piece,art);
  const image=orientation?.asset || (artKey && art?.[artKey]?.url) || pieceThumbnail(art,piece.kind);
  const stage=piece.stage??(state?"rustic":"developed");
  const appearance=piece.luxury??piece.appearanceStage??(piece.stage==="developed"?undefined:piece.stage);
  const currentLuxury=appearance&&Object.hasOwn(luxuryLevels,appearance)?luxuryLevels[appearance as Luxury]:luxuryLevels.rustic;

  const upgrade=state&&supportsLuxury(piece.kind)&&luxuryOrder.indexOf(state.rank)>luxuryOrder.indexOf(piece.luxury??"rustic")?state.rank:undefined;
  const proposed=confirmUpgrade??upgrade;
  const upgradeCost=proposed?luxuryCost(proposed):undefined;
  const nextKey=art&&proposed?pieceArtKey({...piece,luxury:proposed},art):undefined;
  const nextPiece=proposed?{...piece,luxury:proposed}:piece;
  const nextSet=orientation?campaignSpriteSet(nextPiece):undefined;
  const nextView=nextSet?campaignSpriteView(nextPiece,nextSet):undefined;
  const nextImage=nextView?.asset||(nextKey&&art?.[nextKey]?.url);

  return <section className={"valley-object reign-building"+(castle?" reign-castle":"")} aria-label="Peça selecionada">
    <header className="reign-panel-header"><div>{castle&&<small>Capital · Sede do império</small>}<h2>{name[piece.kind]}</h2></div>
      <button type="button" aria-label="Fechar edifício" onClick={onClose}><X/></button></header>
    <div className="reign-building-overview">
      <figure className="reign-building-model">{image&&<img src={image} alt="" style={orientation?.mirror?{transform:"scaleX(-1)"}:undefined}/>}</figure>
      <div>
        {!guided&&<p className="reign-building-lot">{[!castle&&city,area.x+" × "+area.y+" lotes",
          lotMeters&&area.x*lotMeters+" × "+area.y*lotMeters+" m de base"].filter(Boolean).join(" · ")}</p>}
        {castle&&state?<p>Luxo {currentLuxury} · Império {luxuryLevels[state.rank]}</p>:
          guided?<><BuildingBenefits kind={piece.kind} stage={piece.stage}/>{effect&&<p>{effect}</p>}</>:effect&&<p>{effect}</p>}
        {guided&&<ViewBuilding kind={piece.kind} city={city} piece={piece} image={image} mirror={orientation?.mirror}/>}
      </div>
    </div>
    {state&&castle&&<div className="reign-castle-ascent">
      {ascent&&<div><strong>{ascent.available?"Ascensão disponível":"Próxima ascensão"} · {luxuryLevels[ascent.target]}</strong>
        <small>{ascent.influence?ascent.influence.total+"/"+ascent.influence.points+" de influência":
          Math.min(ascent.qualified,ascent.cities)+" de "+ascent.cities+" cidades qualificadas"} · {costLabel(ascent.cost)}</small></div>}
      <button className="reign-primary" type="button" onClick={onAscension}><Crown/>Ascensão do império</button>
    </div>}
    {state&&upgrade&&upgradeCost&&<section className="reign-beauty-upgrade" aria-label="Melhorar aparência">
      <div className="reign-beauty-preview">
        {nextImage&&<img src={nextImage} alt={name[piece.kind]+" · "+luxuryLevels[upgrade]} style={nextView?.mirror?{transform:"scaleX(-1)"}:undefined}/>}
        <div><small>Aparência · {currentLuxury}</small><strong>{luxuryLevels[upgrade]}</strong>
          <span>{costLabel(upgradeCost)}</span></div>
      </div>
      {confirmUpgrade?<div className="reign-beauty-actions" role="group" aria-label="Confirmar melhoria">
        <button type="button" onClick={()=>setConfirmUpgrade(null)}>Agora não</button>
        <button type="button" className="reign-primary" disabled={!canPay(state.stock,upgradeCost)}
          onClick={()=>{onLuxury(upgrade);setConfirmUpgrade(null);}}>Confirmar melhoria</button>
      </div>:<button type="button" className="reign-primary" disabled={!canPay(state.stock,upgradeCost)}
        onClick={()=>setConfirmUpgrade(upgrade)}>Melhorar para {luxuryLevels[upgrade]}</button>}
    </section>}
    {state&&piece.kind==="barracks"&&<button className="reign-primary" type="button" onClick={onExpedition}>Preparar expedição</button>}
    {confirmRemoval?<div className="valley-actions reign-building-actions" role="group" aria-label="Confirmar remoção">
      <strong>Remover {name[piece.kind]}?</strong>
      <button type="button" onClick={()=>setConfirmRemoval(false)}>Manter</button>
      <button type="button" className="reign-remove-building" onClick={()=>{setConfirmRemoval(false);onRemove();}}>Remover</button>
    </div>:<div className="valley-actions reign-building-actions">
      <button className={guided?"move-building":undefined} type="button" onClick={onMove} aria-pressed={moving}><Move/>Mover</button>
      {(canTurn(piece.kind)||orientation||rotateBridge)&&<button type="button" onClick={onRotate}><RotateCw/>Girar</button>}
      {onDuplicate&&<button type="button" onClick={onDuplicate}><Copy/>Duplicar</button>}
      {!castle&&<button className="reign-remove-building" type="button" onClick={guided?()=>setConfirmRemoval(true):onRemove}><Trash2/>Remover</button>}
    </div>}
    {(hasDevelopment(piece.kind)||supportsLuxury(piece.kind)||piece.kind==="hall")&&<details open={!guided||undefined} className="realm-improve">
    <summary>Melhorias e aparência</summary>
    {hasDevelopment(piece.kind)&&<fieldset className="valley-stages reign-building-upgrades">
      <legend>Estágio funcional</legend>
      <p>Atual · {stages[stage]}</p>
      <div className="reign-upgrade-options">{(Object.entries(stages) as [Stage,string][]).map(([target,label])=>{
        const cost=workCost(target);
        const next=stageOrder.indexOf(target)===stageOrder.indexOf(stage)+1;
        return <button key={target} type="button" aria-pressed={stage===target}
          disabled={!!state&&(!next||!canPay(state.stock,cost))} onClick={()=>onStage(target)}>
          <strong>{label}</strong>{state&&next&&<small>{costLabel(cost)}</small>}
        </button>;
      })}</div>
    </fieldset>}
    {supportsLuxury(piece.kind)&&<fieldset className="valley-stages reign-building-upgrades">
      <legend>Aparência</legend>
      <p>Atual · {currentLuxury}{!hasLuxuryArt(piece.kind) && artKey &&
        !artKey.includes("-luxury-") && appearance !== "prosperous" && " · Arte-base"}</p>
      <div className="reign-upgrade-options reign-luxury-track">{(Object.entries(luxuryLevels) as [Luxury,string][]).map(([target,label])=>{
        const index=luxuryOrder.indexOf(target);
        const locked=!!state&&index>luxuryOrder.indexOf(state.rank);
        const higher=index>luxuryOrder.indexOf(piece.luxury??"rustic");
        const cost=luxuryCost(target);
        return <button key={target} type="button" aria-pressed={(appearance??"rustic")===target}
          disabled={!!state&&(locked||!higher||!canPay(state.stock,cost))} onClick={()=>onLuxury(target)}>
          <span className="reign-luxury-number" aria-hidden="true">{["I","II","III","IV","V"][index]}</span>
          <strong>{label}</strong>{state&&higher&&<small>{locked?"Exige ascensão":costLabel(cost)}</small>}
        </button>;
      })}</div>
    </fieldset>}
    {piece.kind==="hall"&&<fieldset className="valley-stages">
      <legend>Estandarte</legend>
      <div className="valley-actions">{(Object.entries(ornaments) as [Ornament,string][]).map(([ornament,label])=>
        <button key={ornament} type="button" aria-pressed={(piece.ornament??"plain")===ornament}
          onClick={()=>onOrnament(ornament)}>{label}</button>)}</div>
    </fieldset>}
    </details>}
  </section>;
}

