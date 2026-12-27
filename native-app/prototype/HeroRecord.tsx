import {bondOf} from "./morale";
import {MoraleBar} from "./MoraleBar";
import {HeroSeal} from "./HeroSeal";
import {useState,type ReactNode} from "react";
import {BookOpen,ChevronRight,Clock3,CircleCheck,CircleX,MailOpen,PackageCheck,UserCheck,Mail,Shield,TriangleAlert,X} from "lucide-react";
import {Competencies} from "./Competencies";
import {costLabel,decisionTitle,type Campaign,type CouncilTopic} from "./campaign";
import {urgent,type Seat} from "./councilDesk";
import {governorsFor,type Governor} from "./governance";


const outcomes={Aceita:CircleCheck,Recusada:CircleX,Delegada:UserCheck,Recebido:PackageCheck,Lido:MailOpen};
function OutcomeIcon({result}:{result:keyof typeof outcomes}){
  const Icon=outcomes[result];
  return <span className="outcome-icon" data-result={result} title={result} role="img" aria-label={result}><Icon/></span>;
}
export function HeroRecord({hero,state,seats,subtitle,close,read,children}:{
  hero:Governor;state:Campaign;seats:Seat[];subtitle:string;close:()=>void;
  read:(topic:CouncilTopic)=>void;children:ReactNode;
}){
  const governors=governorsFor(state);
  const [journal,toggle]=useState(false);
  const person=governors[hero];
  const seat=seats.find(s=>s.hero===hero);
  const mail=seat?.mail??[];
  const moral=bondOf(state,hero);
  const city=(id:string)=>seats.find(s=>s.city.id===id)?.city.name??"Cidade anterior";
  const events:{at:number;city:string;title:string;result:keyof typeof outcomes;detail:string}[]=[
    ...state.decisions.filter(d=>d.governor===hero).map(d=>({
      at:d.at,city:city(d.cityId),title:decisionTitle(d.kind),result:d.delegated?"Delegada" as const:"Aceita" as const,
      detail:costLabel(d.cost)+" → "+(d.satisfaction?"+"+d.satisfaction+" de satisfação":costLabel(d.reward))
    })),
    ...(state.councilLog??[]).filter(m=>m.governor===hero&&m.answer!=="later").map(m=>({
      at:m.at,city:city(m.city),title:m.topic==="report"?"Notícias da cidade":m.topic==="delivery"?"Tributo":decisionTitle(m.topic),
      result:m.answer==="decline"?"Recusada" as const:m.answer==="collect"?"Recebido" as const:"Lido" as const,detail:""
    })),
  ].sort((a,b)=>b.at-a.at);
  return <div className="hero-book">
    <div className="hero-painting">
      <img src={person.portrait} alt=""/>
      <div><HeroSeal state={state} id={hero} full/><h3>{person.name}</h3><span>{subtitle}</span>
        <MoraleBar value={moral}/></div>
    </div>
    <section>
      <header>
        <button aria-pressed={!journal} onClick={()=>toggle(false)}><Shield/>Perfil</button>
        <button aria-pressed={journal} onClick={()=>toggle(true)}><BookOpen/>Decisões{mail.length>0&&<b>{mail.length}</b>}</button>
        <button aria-label="Fechar audiência" onClick={close}><X/></button>
      </header>
      <div className="hero-pages" key={String(journal)}>
      {journal?<><h4>Recados</h4>
        {!mail.length&&<p>Nenhum recado pendente.</p>}
        {mail.map(m=><button className="hero-mail" key={m.topic} onClick={()=>read(m.topic)}>
          {m.saved?<Clock3/>:urgent(m)?<TriangleAlert/>:<Mail/>}
          <span><small>{m.saved?"Adiada":urgent(m)?"Urgente":m.gift?"Para recolher":m.proposals.length?"A decidir":"Para ler"}</small>{m.title}</span><ChevronRight/>
        </button>)}
        <h4>Histórico</h4>
        {!events.length&&<p>As decisões de {person.name.split(" ")[0]} vão aparecer aqui.</p>}
        {events.map((e,i)=><div className="hero-event" key={i}><OutcomeIcon result={e.result}/><div>
          <small>Dia {Math.floor(e.at/24)+1} · {e.city}</small>
          <strong>{e.title}</strong>{e.detail&&<p>{e.detail}</p>}
        </div></div>)}
      </>:<>
        <Competencies id={hero} type={seat?.city.specialty} icons/>
        <div className="hero-commands">{children}</div>
      </>}
      </div>
    </section>
  </div>;
}
