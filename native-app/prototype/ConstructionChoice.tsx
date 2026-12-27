import { useLayoutEffect, useRef } from "react";
import { Hammer, MapPin, X } from "lucide-react";
import type { Kind } from "./valley";
import type { Stock } from "./campaign";
import type { Projection } from "./RealmInfluence";
import { getsDiscount, materialDiscount, type Specialty } from "./cityType";
import { ViewBuilding } from "./BuildingDetails";
import { BuildingBenefits } from "./BuildingBenefits";
import { RealmStock, ResourceCost } from "./ResourceMark";

export function ConstructionChoice({title,city,effect,cost,image,error,affordable,onQuick,onManual,onClose,compact}:{
  compact?:{kind:Kind;specialty?:Specialty;price?:Stock;stock:Stock;preview:Projection};
  title:string;city:string;effect?:string;cost:string;image?:string;error:string;affordable:boolean;
  onQuick:()=>void;onManual:()=>void;onClose:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const node=dialog.current;
    node?.showModal();
    node?.querySelector<HTMLButtonElement>(".reign-construction-options button:enabled")?.focus({preventScroll:true});
    return ()=>node?.close();
  },[]);
  return <dialog ref={dialog} className="reign-construction-choice" aria-label={"Construir "+title}
    onCancel={event=>{event.preventDefault();event.stopPropagation();onClose();}}>
    {compact&&<RealmStock/>}
    <header>
      {image&&<img src={image} alt=""/>}
      <div><small>{city}</small><h2>{title}</h2>{compact?
        <><BuildingBenefits kind={compact.kind} preview={compact.preview}/>
          <span className="workshop-price">{compact.price&&<ResourceCost cost={compact.price} stock={compact.stock}
            materialRebate={getsDiscount(compact.specialty,compact.kind)?materialDiscount:undefined}/>}
            <ViewBuilding city={city} kind={compact.kind} image={image} preview={compact.preview}/></span></>:
        <>{effect&&<p>{effect}</p>}<strong>{cost}</strong></>}</div>
      <button type="button" aria-label="Fechar escolha de construção" onClick={onClose}><X aria-hidden="true"/></button>
    </header>
    {error&&<p className="reign-construction-error" role="alert">{error}</p>}
    {!affordable&&<p role="status">Tesouro insuficiente para esta construção.</p>}
    <div className="reign-construction-options">
      <button type="button" aria-label="Construir rapidamente" disabled={!affordable||Boolean(error)} onClick={onQuick}><Hammer aria-hidden="true"/>
        <span><strong>{compact?"Construir agora":"Construir rapidamente"}</strong><small>{compact?"Lote automático":"Escolhe o lote e a orientação."}</small></span>
      </button>
      <button type="button" aria-label="Posicionar manualmente" onClick={onManual}><MapPin aria-hidden="true"/>
        <span><strong>{compact?"Escolher lote":"Posicionar manualmente"}</strong><small>{compact?"No mapa":"Escolha o lote e gire a peça no mapa."}</small></span>
      </button>
    </div>
    {!compact&&<p>Mover e girar depois é grátis.</p>}
  </dialog>;
}
