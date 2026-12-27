import {counselorPortraits} from "../../components/cozy/cozy-portraits";
import type {Kind} from "./valley";
import {useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {Check,ChevronRight,Compass,X,Map,House,Crown,Droplets,Wheat,Coins,Flag,Route,Swords,UsersRound} from "lucide-react";
import {progressionTrail,trailSuggestions,type TrailGoal} from "./progression";
import type {Campaign,realmEconomy} from "./campaign";
import "./progression.css";
export function ProgressionTrail({state,economy,soloInfluence,onAction,children,art}:{state:Campaign;economy:ReturnType<typeof realmEconomy>;soloInfluence:boolean;onAction:(goal:TrailGoal)=>void;children:ReactNode;art:(kind:Kind)=>string|undefined}){
 const [open,setOpen]=useState(false),[free,setFree]=useState(false);
 const chapters=progressionTrail(state,economy,soloInfluence),active=chapters.find(c=>c.goals.some(g=>!g.ready))??chapters[chapters.length-1];
 const done=active.goals.filter(g=>g.ready).length;
 const kinds={housing:"house",water:"well",supply:"crop"} as const;
 const icons={housing:House,water:Droplets,supply:Wheat,governor:Crown,council:Crown,economy:Coins,found:Flag,ascend:Crown,routes:Route,colony:UsersRound,people:UsersRound,type:Flag,army:Swords,storage:House};
 function goal(g:TrailGoal){const Icon=icons[g.action];const kind=kinds[g.action as keyof typeof kinds],picture=kind?art(kind):undefined;return <button key={g.id} className="trail-goal" data-ready={g.ready} data-signal={g.signal} onClick={()=>{setOpen(false);onAction(g)}}>
  {g.action==="council"?<span className="trail-faces"><img src={counselorPortraits.helena} alt=""/><img src={counselorPortraits.bento} alt=""/></span>:picture?<img className="trail-building" src={picture} alt=""/>:<span className="trail-goal-icon">{g.ready?<Check/>:<Icon/>}</span>}<span>{g.signal&&<em>{g.signal==="care"?"Cuidar agora":"À sua espera"}</em>}<strong>{g.title}</strong><small>{g.why}</small>
   {g.current!==undefined&&g.target!==undefined&&<span className="trail-progress"><meter min={0} max={g.target} value={Math.min(g.target,Math.max(0,g.current))}/><b>{g.current}/{g.target}</b></span>}</span><ChevronRight/>
 </button>}
 return <section className="progression-trail" aria-label="Trilha do reino"><header><button onClick={()=>setOpen(true)}><Compass/><strong>{active.title}</strong><small>{done}/{active.goals.length}</small><ChevronRight/></button>
  <button onClick={()=>{setFree(!free);setOpen(true)}}><Map/>Ações livres</button></header>
  <div className="trail-cards">{trailSuggestions(state,economy,active.goals).map(goal)}{done===active.goals.length&&<p>Reino consolidado. Cuide das pessoas e escolha seus próximos projetos.</p>}</div>
  {open&&<TrailDialog close={()=>{setOpen(false);setFree(false)}}>{free?<><h2>Ações livres</h2>{children}</>:<><h2>Trilha do reino</h2>{chapters.map(c=><section key={c.id}><h3>{c.title}</h3>{c.goals.map(goal)}</section>)}</>}</TrailDialog>}
 </section>;
}
function TrailDialog({children,close}:{children:ReactNode;close:()=>void}){const ref=useRef<HTMLDialogElement>(null);useLayoutEffect(()=>{ref.current?.showModal()},[]);return <dialog ref={ref} className="trail-dialog" aria-label="Trilha do reino" onCancel={e=>{e.preventDefault();close()}}><button className="trail-close" onClick={close} aria-label="Fechar trilha"><X/></button><div>{children}</div></dialog>}
