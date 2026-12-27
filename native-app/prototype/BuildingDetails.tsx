import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, X } from "lucide-react";
import { buildingRule } from "./buildingCatalog";
import { buildingFunction } from "./governance";
import { areaLabels, seals, type Projection } from "./RealmInfluence";
import { footprint, isRoad, name, stages, type Kind, type Piece } from "./valley";
import { BuildingBenefits } from "./BuildingBenefits";
import "./building-details.css";

type Details={kind:Kind;image?:string;city?:string;piece?:Piece;mirror?:boolean;preview?:Projection};

export function ViewBuilding(props:Details){
  const [open,setOpen]=useState(false);
  return <>
    <button className="view-building" type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      <Eye aria-hidden="true"/>Ver
    </button>
    {open&&createPortal(<BuildingDetails {...props} close={()=>setOpen(false)}/>,document.body)}
  </>;
}

export function BuildingDetails({kind,image,city,piece,mirror,preview,close}:Details&{close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const size=footprint(piece??{kind,x:0,y:0,facing:0});
  const effect=buildingRule(kind)?.effect??buildingFunction[kind]??
    (isRoad(kind)?"Forma caminhos entre os edifícios da cidade.":"Decora o terreno e compõe a paisagem da cidade.");
  return <dialog ref={ref} className="building-details" aria-label={"Sobre "+name[kind]}
    onCancel={event=>{event.preventDefault();event.stopPropagation();close();}}
    onClick={event=>{if(event.target===event.currentTarget)close();}}>
    <article>
      <button type="button" aria-label="Fechar detalhes" onClick={close}><X aria-hidden="true"/></button>
      {image&&<figure><img src={image} alt={name[kind]} style={mirror?{transform:"scaleX(-1)"}:undefined}/></figure>}
      <div>
        <small>{[city,size.x+" × "+size.y+(size.x*size.y===1?" lote":" lotes"),piece?.stage&&stages[piece.stage]].filter(Boolean).join(" · ")}</small>
        <h2>{name[kind]}</h2>
        <BuildingBenefits kind={kind} stage={piece?.stage}/>
        <p>{piece?.stage&&piece.stage!=="rustic"?"No estágio inicial, "+effect[0].toLowerCase()+effect.slice(1):effect}</p>
        {preview&&<footer>{preview.changes.length?preview.changes.map(({id,gain})=>
          <span key={id}><img src={seals[id]} alt=""/>{areaLabels[id]} <b>+{gain}</b></span>):"Sem ganho imediato de influência."}</footer>}
      </div>
    </article>
  </dialog>;
}
