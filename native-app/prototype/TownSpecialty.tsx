import {affinities,skills} from "./cityAffinity";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronRight, LockKeyhole, X } from "lucide-react";
import { cityDistricts,districtLimit,cityPurpose,benefits,materialDiscount, specialties, specialtyWorks, townTypes, type Specialty } from "./cityType";
import { ResourceMark } from "./ResourceMark";
import { name } from "./valley";

export function SpecialtyButton({city,value,founding,choose}:{
  city:string;value?:Specialty;founding?:boolean;choose:(value?:Specialty)=>void;
}){
  const [open,setOpen]=useState(false);
  const profile=townTypes[value??"neutral"];
  return <>
    <button type="button" className="town-type" aria-haspopup="dialog" aria-label={value?"Tipo de cidade · "+profile.name:"Escolher tipo"}
      onClick={()=>setOpen(true)}>
      <img className="town-icon" alt="" src={profile.icon}/>{value?profile.name:"Escolher tipo"}
      {value&&!founding?<LockKeyhole aria-hidden="true"/>:<ChevronRight aria-hidden="true"/>}
    </button>
    {open&&createPortal(<SpecialtySheet city={city} value={value} founding={founding} onClose={()=>setOpen(false)}
      choose={type=>{choose(type);setOpen(false);}}/>,document.body)}
  </>;
}

const art={
  metropole:new URL("../../public/images/cenas-cozy/familias.jpg",import.meta.url).href,
  celeiro:new URL("../../public/images/cenas-cozy/colheita.jpg",import.meta.url).href,
  posto_avancado:new URL("../../public/images/cenas-cozy/expedicao.jpg",import.meta.url).href,
  bastiao:new URL("../../public/images/cenas-cozy/defesa.jpg",import.meta.url).href,
};
function SpecialtySheet({city,value,founding,choose,onClose}:{
  city:string;value?:Specialty;founding?:boolean;choose:(value?:Specialty)=>void;onClose:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [selected,setSelected]=useState<Specialty|"neutral">(value??"neutral");
  const options:readonly (Specialty|"neutral")[]=value&&!founding?[value]:[...specialties,"neutral"];
  const locked=!!value&&!founding;
  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  return <dialog ref={dialog} className="specialty-sheet" data-locked={locked||undefined} aria-label="Tipo de cidade" data-neutral={selected==="neutral"||undefined}
    onCancel={event=>{event.preventDefault();event.stopPropagation();onClose();}}>
    <header>
      <div><small>{city||"Nova cidade"}</small><h2>{locked?"Vocação da cidade":"Escolha o tipo"}</h2></div>
      <button type="button" aria-label="Fechar tipos" onClick={onClose}><X/></button>
    </header>

    <section>
      {options.map(id=>{
        const type=townTypes[id];
        return <button key={id} type="button" aria-label={type.name} aria-pressed={selected===id} disabled={locked}
          onClick={()=>setSelected(id)}>
          {id!=="neutral"&&<img className="type-scene" alt="" src={art[id]}/>}
          <img src={type.icon} alt=""/>
          <span><strong>{type.name}</strong>
            <small>{id==="neutral"?"Decidir depois":townTypes[id].detail}</small><small>{id!=="neutral"&&benefits[id]}</small>{id!=="neutral"&&<small>★ {skills[affinities[id].skill]} 4+</small>}
          </span>
          {selected===id&&<Check aria-hidden="true"/>}
        </button>;
      })}
    </section>
    {selected!=="neutral"&&<div className="type-plan"><p>{cityPurpose[selected]}</p><div>{cityDistricts.filter(d=>specialtyWorks[selected].some(k=>(d.kinds as readonly string[]).includes(k))).map(d=><span key={d.id}>{d.name}<b>{districtLimit({id:"cidade-0-0",specialty:selected},d)}</b></span>)}</div><small>Limites por cidade · moradia, água e serviços básicos disponíveis em todos os tipos.</small></div>}
    {selected!=="neutral"&&<div className="type-rebate"><ResourceMark resource="materials"/>−{materialDiscount}% · {specialtyWorks[selected].map(kind=>name[kind]).join(" · ")}</div>}
    <footer>
      <span>{selected==="neutral"?"A especialização é opcional.":<><LockKeyhole aria-hidden="true"/>{locked?"Tipo permanente":founding?"O tipo fica fixo ao fundar.":"A escolha é permanente."}</>}</span>
      {!locked&&<button className="confirm-type" type="button" onClick={()=>choose(selected==="neutral"?undefined:selected)}>
        {selected==="neutral"?"Manter neutra":founding?"Usar "+townTypes[selected].name:"Confirmar "+townTypes[selected].name}
      </button>}
    </footer>
  </dialog>;
}
