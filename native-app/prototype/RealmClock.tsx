import {useEffect,useState} from "react";
import {Clock3,FastForward} from "lucide-react";
import type {Campaign} from "./campaign";
import {realmTime} from "./realmTime";
export function RealmClock({state,advance}:{state:Campaign;advance?:()=>void}){
  const [now,tick]=useState(Date.now);
  useEffect(()=>{
    if(state.turnBased)return;
    const update=()=>tick(Date.now());
    const timer=setInterval(update,1000);
    document.addEventListener("visibilitychange",update);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",update)};
  },[state.turnBased]);
  const {day,time}=realmTime(state,now);
  return <div className="realm-clock" aria-label="Relógio do reino">
    <span title={state.turnBased?"Tempo avança ao passar o turno":"Horário local em tempo real"}><Clock3 aria-hidden="true"/>
      <span><strong>Dia {day}</strong><time>{time}</time></span></span>
    {advance&&<button type="button" className="realm-advance" aria-label="Avançar 8 horas" title="Avançar 8 horas no reino" onClick={advance}><FastForward aria-hidden="true"/><span>+8 h</span></button>}
  </div>;
}
