import {localText} from "./encounters";
import {eligible,personIds,villagers,type Person} from "./villagers";
import { RealmStock } from "./ResourceMark";
import { ReignChoice } from "./ReignControls";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Crown, Landmark, ScrollText, UsersRound, X } from "lucide-react";
import { decisionTitle, type Campaign } from "./campaign";
import type { City } from "./cities";
import { governorAvailable, governorsFor, type Council, type Governor } from "./governance";
import { eventTitle, experienceTitle, reignDay } from "./reignHistory";
import { luxuryLevels, name } from "./valley";

const character:Record<Governor,string> = {
  ...Object.fromEntries(personIds.map(id=>[id,villagers[id].craft])) as Record<Person,string>,
  maelis:"Prática e paciente. Prefere celeiros preparados a remessas de última hora.",
  mira:"Atenta à vida dos bairros. Uma feira é boa ocasião para ouvir os moradores.",
  victor:"Negociador atento. Sabe esperar pelo comprador certo.",
  tomas:"Direto e metódico. Quer ver os materiais chegarem antes de prometer uma obra.",
  elara:"Organizada e observadora. Valoriza os serviços que continuam funcionando depois da celebração.",
  talia:"Curiosa e independente. Conhece o vale pelas estradas que realmente percorre.",
};
const hours = (value:number) => value>=24 ? (value/24).toLocaleString("pt-BR",{maximumFractionDigits:1})+" dias"
  : Math.floor(value)+" h";

export function CourtPanel({state,cities,council,onInvite,onAssign,onVisit,onClose,returnLabel,initialGovernor,onManageCity}:{
  state:Campaign;cities:City[];council:Council;onInvite:(hero:Governor)=>void;
  onAssign:(hero:Governor,city:City)=>void;onVisit:(city:City)=>void;onClose:()=>void;returnLabel?:string;initialGovernor?:Governor;onManageCity?:(city:City)=>void;
}) {
  const governors=governorsFor(state);
  const [selected,setSelected]=useState<Governor>(initialGovernor??"mira");
  const [target,setTarget]=useState("");
  const [assignmentOpen,setAssignmentOpen]=useState(false);
  const hero=governors[selected];
  const record=state.history.court[selected];
  const city=cities.find(item=>council[item.id]?.governor===selected);
  const recruited=record?.invitedAt!==undefined||!!city;
  const available=governorAvailable(selected,state.rank,council,state.people);
  const destination=cities.find(item=>item.id===target);
  const targetGovernor=destination&&council[destination.id]?.governor;
  const cityName=(id:City["id"])=>cities.find(item=>item.id===id)?.name??"uma cidade do vale";
  const achievements=state.decisions.filter(item=>item.governor===selected).slice(-4).reverse();
  const expedition=state.adventure.order?.hero===selected;
  const assignments=state.history.events.filter(event=>event.kind==="appointment"&&event.hero===selected).slice(-4).reverse();
  const publicWorks=state.history.archive.filter(event=>event.kind==="work"&&event.hero===selected).slice(-4).reverse();
  const discovery=Object.values(state.adventure.discoveries).find(entry=>entry?.hero===selected);

  const [showHistory,setShowHistory]=useState(false);
  const dossier=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{dossier.current?.scrollTo(0,0);},[selected,showHistory]);
  const status=expedition?"Em expedição":city?"Governa "+city.name:recruited?experienceTitle(record?.hours??0):
    available?"Disponível para convite":"Exige "+luxuryLevels[hero.unlock];
  return <section className="reign-hall reign-scene reign-court-scene" aria-label="Corte do império">
    <header className="reign-scene-title"><Crown aria-hidden="true"/><h2>Corte</h2><RealmStock/></header>
    <button type="button" className="reign-scene-close" aria-label={returnLabel??"Fechar corte"} onClick={onClose}>{returnLabel?<ArrowLeft/>:<X/>}</button>
    <div className="reign-court-stage">
      <figure className="reign-court-feature"><img src={hero.portrait} alt={hero.name}/>
        <figcaption><span>{hero.skill}</span><strong>{hero.name}</strong></figcaption>
      </figure>
      <nav className="reign-court-gallery" aria-label="Heróis da corte">
        {(Object.keys(governors) as Governor[]).filter(id=>eligible(id,state.people)).map(id=><button key={id} type="button" aria-pressed={selected===id}
          aria-label={governors[id].name} title={governors[id].name} onClick={()=>{setSelected(id);setTarget("");setShowHistory(false);setAssignmentOpen(false);}}>
          <img src={governors[id].portrait} alt=""/><span>{governors[id].name.split(" ")[0]}</span>
        </button>)}
      </nav>
    </div>
    <article ref={dossier} className="reign-scene-paper reign-court-paper">
      <span className="reign-letter-author">{status}</span>
      <h3>{showHistory?"Trajetória":recruited?"Mandato":"Convite à Corte"}</h3>
      <p>{hero.description}</p>
      {showHistory?<section className="reign-hero-dossier" aria-label="Trajetória e personalidade">
        <p className="reign-court-character">{localText(state,character[selected])}</p>
        {recruited&&<p>{hours(record?.hours??0)} no governo · {record?.deeds??0} atos registrados</p>}
        {publicWorks.length>0&&<section className="reign-court-public-works">
          <h4>Obras do mandato</h4>
          {publicWorks.map((event,i)=><p key={i}>{eventTitle(event,cityName,state)} · {reignDay(event.at)}</p>)}
        </section>}
        {discovery&&<p>Expedição às ruínas a partir de {cityName(discovery.origin)}. A descoberta está no Livro do Reinado.</p>}
        {assignments.map((event,i)=><p key={"assignment"+i}>{eventTitle(event,cityName,state)} · {reignDay(event.at)}</p>)}
        {achievements.map((event,i)=><p key={"deed"+i}>{decisionTitle(event.kind)} · {cityName(event.cityId)} · {reignDay(event.at)}</p>)}
      </section>:recruited?<>
        {city&&onManageCity&&<div className="reign-court-city-actions">
          <button className="reign-scene-primary" type="button" onClick={()=>onManageCity(city)}><Landmark aria-hidden="true"/>Gerir {city.name}</button>
          <button type="button" onClick={()=>onVisit(city)}>Visitar {city.name}</button>
          <button type="button" aria-expanded={assignmentOpen} onClick={()=>setAssignmentOpen(!assignmentOpen)}>Transferir mandato</button>
        </div>}
        {(!city||!onManageCity||assignmentOpen)&&<>
          <ReignChoice label="Cidade do mandato" value={target} onChange={setTarget}
            choices={[{value:"",label:"Escolher cidade"},...cities.map(item=>({value:item.id,label:item.name}))]}/>
          {destination&&targetGovernor&&targetGovernor!==selected&&<p>{governors[targetGovernor].name} voltará à corte.</p>}
          <button className="reign-scene-primary" type="button" disabled={expedition||!destination||destination.id===city?.id}
            onClick={()=>{if(destination)onAssign(selected,destination);}}>{city?"Transferir governador":"Nomear governador"}</button>
        </>}
        {city&&!onManageCity&&<button type="button" onClick={()=>onVisit(city)}><Landmark aria-hidden="true"/>Visitar {city.name}</button>}
      </>:available&&<button className="reign-scene-primary" type="button" onClick={()=>onInvite(selected)}>
        <UsersRound aria-hidden="true"/>Convidar para a corte
      </button>}
      <button type="button" className="reign-scene-secondary" aria-expanded={showHistory} onClick={()=>setShowHistory(!showHistory)}>
        <ScrollText aria-hidden="true"/>{showHistory?"Voltar ao perfil":"Trajetória"}
      </button>
    </article>
  </section>;
}

export function CityChronicle({city,cities,state,onReturn}:{
  city:City;cities:City[];state:Campaign;onReturn:()=>void;
}) {
  const governors=governorsFor(state);
  const history=state.history.cities[city.id];
  const cityName=(id:City["id"])=>cities.find(item=>item.id===id)?.name??"uma cidade do vale";
  const facts=state.history.events.filter(event=>("city" in event&&event.city===city.id)||
    (event.kind==="appointment"&&event.from===city.id))
    .map(event=>({at:event.at,title:eventTitle(event,cityName,state)}));
  const decisions=state.decisions.filter(event=>event.cityId===city.id).map(event=>({
    at:event.at,title:decisionTitle(event.kind)+" · "+governors[event.governor].name,
  }));
  const entries=[...facts,...decisions].sort((a,b)=>b.at-a.at).slice(0,12);
  return <div className="reign-city-chronicle">
    <div className="reign-hero-stats">
      <span><BookOpen/><strong>{history?.founded===undefined?"Anterior à crônica":reignDay(history.founded)}</strong><small>Fundação</small></span>
      <span><UsersRound/><strong>{history?.peak??Math.floor(state.residents[city.id]?.population??0)}</strong><small>Recorde de moradores</small></span>
    </div>
    {!!history?.governors.length&&<p>Governou a cidade · {history.governors.map(id=>governors[id].name).join(" · ")}</p>}
    {!!history?.works.length&&<p>Obras registradas · {history.works.map(kind=>name[kind]).join(" · ")}</p>}
    {entries.length>0?<ol className="reign-chronicle-list">{entries.map((entry,i)=><li key={i}>
      <small>{reignDay(entry.at)}</small><strong>{entry.title}</strong>
    </li>)}</ol>:<p>As próximas obras e decisões entram nesta crônica.</p>}
    <button type="button" onClick={onReturn}>Voltar à governança</button>
  </div>;
}
