import {useLayoutEffect,useRef} from "react";
import {Check,Flag,LockKeyhole,UsersRound,X,ChevronRight} from "lucide-react";
import {foundationQuote,type FoundationCheck,type Campaign} from "./campaign";
import {ResourceCost} from "./ResourceMark";
import "./progression.css";
import {SpecialtyButton} from "./TownSpecialty";
import type {Specialty} from "./cityType";
const scene=new URL("../../public/images/cenas-cozy/fundacao.jpg",import.meta.url).href;
export function ExpansionPanel({quote,state,onClose,onPrepare,onContinue,onEconomy,type,onType}:{quote:ReturnType<typeof foundationQuote>;state:Campaign;
 type?:Specialty;onType:(type?:Specialty)=>void;onEconomy:()=>void;onClose:()=>void;onPrepare:(check:FoundationCheck)=>void;onContinue:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{ref.current?.showModal()},[]);
 return <dialog ref={ref} className="expansion-dialog" aria-label="Preparar fundação" onCancel={e=>{e.preventDefault();onClose()}}>
  <header><div><small>Expansão do reino</small><h2>{quote.count===1?"Sua segunda cidade":"Preparar outra cidade"}</h2></div>
    <button aria-label="Fechar preparação de fundação" onClick={onClose}><X/></button></header>
  <div className="expansion-layout"><figure><img src={scene} alt=""/><figcaption><UsersRound/>3 moradores partem da Capital</figcaption></figure>
   <div className="expansion-checks">{quote.checks.map(check=><button key={check.id} data-ready={check.ready} onClick={()=>onPrepare(check)}
      aria-label={check.label+(check.ready?" · pronto":" · preparar")}>
     {check.ready?<Check/>:<LockKeyhole/>}<span><strong>{check.label}</strong><small>{check.why}</small>
       {check.current!==undefined&&check.target!==undefined&&<meter aria-label={check.label} min={0} max={check.target} value={Math.max(0,Math.min(check.target,check.current))}/>}</span>
     {!check.ready&&<ChevronRight/>}
   </button>)}
   </div></div>
  <div className="expansion-vocation"><strong>O que seu reino precisa?</strong><SpecialtyButton city="Nova cidade" value={type} founding choose={onType}/></div>
  <footer><div><small>Caravana de fundação</small><ResourceCost cost={quote.cost} stock={state.stock}/>
    <small>As reservas do Tesouro ficam preservadas.</small></div>
    {!quote.affordable&&<p>Junte o custo da caravana além das reservas. <button onClick={onEconomy}>Ver produção</button></p>}
    <button className="expansion-confirm" disabled={!quote.available} onClick={onContinue}><Flag/>Escolher terreno</button>
  </footer>
 </dialog>;
}
