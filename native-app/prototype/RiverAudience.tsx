import {MoraleBar} from "./MoraleBar";
import {useLayoutEffect,useRef,useState} from "react";
import {ArrowRight,Check,X} from "lucide-react";
import {counselorPortraits} from "../../components/cozy/cozy-portraits";
import {formatProduction,resources,type Resource} from "./campaign";
import {opinion,riverBenefits,riverMemory,riverReaction,type Advisor,type RiverChoice,type riverStory} from "./riverStory";
import {ResourceMark} from "./ResourceMark";
import "./river-story.css";

export const riverScenes={
  caravan:new URL("../../public/images/cenas-cozy/caravana.jpg",import.meta.url).href,
  arrival:new URL("../../public/images/cenas-cozy/chegada.jpg",import.meta.url).href,
  works:new URL("../../public/images/cenas-cozy/oficina.jpg",import.meta.url).href,
  market:new URL("../../public/images/cenas-cozy/feira.jpg",import.meta.url).href,
  discovery:new URL("../../public/images/cenas-cozy/descoberta.jpg",import.meta.url).href,
};
export const goals={
  house:"Construir casa na Capital · +4 vagas",well:"Construir um poço na Capital",
  governor:"Nomear o herói da Capital",city:"Ligar outra cidade à Capital",
};
const names={helena:"Helena",bento:"Bento"};
const advisors=Object.keys(names) as Advisor[];
type Story=ReturnType<typeof riverStory>;
export function RiverStory({onPeople,story,choose,close,pursue,error,pending}:{
  onPeople:()=>void;story:Story;choose:(choice:RiverChoice)=>boolean;close:()=>void;pursue:(goal:NonNullable<Story["goal"]>)=>void;
  error?:string;pending?:number;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [before,remember]=useState<string>();
  const [failed,fail]=useState(false);
  const [page,turn]=useState<number>();
  const {current,goal}=story;
  const reviewing=!!page&&page<=story.path.length;
  const path=reviewing?story.path.slice(0,page):story.path;
  const last=riverMemory(path);
  const result=!!last&&(reviewing||(before!==undefined&&path!==before)||!!goal||!current);
  const bonus=riverBenefits(path);
  const scene=result?path.length===4?"discovery":path.endsWith("H")?"arrival":"works":current?.scene;
  const chapterNumber=result?path.length:path.length+1;
  const hasNext=reviewing&&(path.length<story.path.length||(!goal&&!!current));
  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  const decide=(advisor:Advisor)=>{
    const accepted=choose({path,advisor});
    fail(!accepted);
    if(accepted)remember(path);
  };
  return <dialog ref={dialog} className="river-story" aria-label="A carroça do rio"
    onCancel={event=>{event.preventDefault();event.stopPropagation();close();}}>
    <section className="river-scene">
      <img alt="" src={riverScenes[scene??"discovery"]}/>
      {story.path&&<nav className="river-memory" aria-label="Escolhas do rio">
        {Array.from(story.path,(choice,i)=><button key={i} aria-label={"Rever escolha "+(i+1)}
          aria-pressed={result&&path.length===i+1} onClick={()=>turn(i+1)}>
          <img alt="" src={counselorPortraits[choice==="H"?"helena":"bento"]}/></button>)}
      </nav>}
      <div><small>{chapterNumber===4&&result?"A carroça do rio · Epílogo":"Capítulo "+chapterNumber+" de 4"}</small>
        <h2>{result?last.action:current?.title}</h2>
        <p>{result?story.tell(last.result):current?.text}</p>
        {result&&!reviewing&&goal==="house"&&<p>As famílias precisam de moradia. Amplie a Capital para 16 lugares. O botão abre a construção da casa.</p>}
      </div>
    </section>
    <section className="river-options">
      <header><h3>{result?"Na Capital":"Sua decisão"}</h3>
        {result&&<button className="river-people" onClick={onPeople}>Pessoas</button>}
        <button aria-label="Fechar história" onClick={close}><X/></button>
      </header>
      {(failed||error)&&<p role="alert">{error||"A escolha mudou. Confira os recursos disponíveis."}</p>}
      {result?<div className="river-result" role="status">
        <div className="river-yields">{(Object.keys(bonus) as Resource[]).filter(id=>bonus[id]>0).map(id=>
          <strong key={id} aria-label={formatProduction(bonus[id])+" "+resources[id]+" por hora"}><ResourceMark resource={id}/>+{formatProduction(bonus[id])}/h</strong>)}</div>
        {advisors.map(id=><div key={id} className="river-reaction">
          <img src={counselorPortraits[id]} alt=""/>
          <div><strong>{names[id]}<MoraleBar compact value={opinion(path,id)}/></strong><small>“{story.tell(riverReaction(path,id))}”</small></div>
        </div>)}
        {hasNext?<button onClick={()=>{
          if(path.length<story.path.length)turn(path.length+1);
          else {turn(undefined);remember(undefined);}
        }}>Avançar<ArrowRight/></button>:
          goal?<button onClick={()=>pursue(goal)}>{goals[goal]}<ArrowRight/></button>:
          current?<button onClick={()=>remember(undefined)}>Continuar a história<ArrowRight/></button>:
          <button onClick={close}><Check/>Voltar ao reino</button>}
      </div>:current&&advisors.map(id=>{
        const option=story.quote(id);
        const level=opinion(path,id);
        return <button className="river-option" key={id} disabled={!!option.short} onClick={()=>decide(id)}>
          <img src={counselorPortraits[id]} alt=""/>
          <span>
            <small>{names[id]}<MoraleBar compact value={level}/>{option.adjustment?" ("+(option.adjustment>0?"+":"")+option.adjustment+" no custo)":""}</small>
            <strong>{option.action}</strong>
            <span className="river-price" aria-label={option.amount+" "+resources[option.cost]+" por "+formatProduction(option.rate)+" "+resources[option.yield]+" por hora"}><ResourceMark resource={option.cost}/>{option.amount}
              <ArrowRight/><ResourceMark resource={option.yield}/>+{formatProduction(option.rate)}/h</span>
            <small>{option.short?"Faltam "+option.short+" · Reserva de "+option.reserve:
              "Saldo após a escolha · "+option.remaining} {resources[option.cost].toLowerCase()}</small>
          </span>
        </button>;
      })}
      {!!pending&&<small>{navigator.onLine?"Sincronizando…":"Decisão na fila offline"}</small>}
      {!result&&<small>O ganho por hora fica na Capital. A escolha aproxima um conselheiro e afasta o outro.</small>}
    </section>
  </dialog>;
}
