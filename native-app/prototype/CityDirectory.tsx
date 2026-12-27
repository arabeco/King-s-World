import {residentName} from "./encounters";
import {bondOf} from "./morale";
import {MoraleBar} from "./MoraleBar";
import {HeroSeal} from "./HeroSeal";
import {Requests,useAudience,type RoomActions} from "./CouncilRoom";
import {notableResidents,homeOf} from "./residentLife";
import {personIds} from "./villagers";
import {Competencies} from "./Competencies";
import type {ResidentOrder} from "./residentLife";
import {TownPeople} from "./TownPeople";
import { useLayoutEffect, useRef, useState } from "react";
import { BookOpen,ArrowLeft, ChevronRight, Flag, Hammer, Info, Map, Pencil, Check, X, UserRoundPlus, ScrollText, Smile, UsersRound } from "lucide-react";
import { canApproveMandate, canPay, decisionTitle, formatProduction, mandateProspect, resources, type Resource, type Campaign, type cityNetwork } from "./campaign";
import { defaultPolicy, governorsFor, type Council, type Policy } from "./governance";
import type { City } from "./cities";
import { townType, townTypes, type Specialty } from "./cityType";
import { SpecialtyButton } from "./TownSpecialty";
import { CityMandate, GovernorPicker } from "./CityPanel";
import { RealmStock, ResourceCost, ResourceMark } from "./ResourceMark";
import { RealmTabs } from "./RealmTabs";
import { FittedLine } from "./FittedLine";
import { reignScenes } from "./reignScenes";
import type { ReignHomePage } from "./ReignHome";

type Decision=Campaign["decisions"][number];
type Section="people"|"overview"|"government"|"decisions";
export type DirectoryFocus={city?:City["id"];section?:Section;wellbeing?:boolean};

function Outcome({decision}:{decision:Decision}){
  return <span className="decision-change">
    <ResourceCost cost={decision.cost}/><ChevronRight aria-hidden="true"/>
    {decision.satisfaction>0?<span><Smile aria-hidden="true"/>+{formatProduction(decision.satisfaction)} p.p. temporários</span>:
      <ResourceCost cost={decision.reward}/>}
  </span>;
}

export function CityDirectory({seats,onReply,replySync,onResident,residentError,focus,network,state,council,onReserve,onPolicy,onSpecialize,onRename,onClose,onPage,onBuild,onVisit,onFound}:Omit<RoomActions,"onOffice"> & {
  onResident:(order:ResidentOrder)=>boolean;residentError?:string;
  focus:DirectoryFocus;network:ReturnType<typeof cityNetwork>;state:Campaign;council:Council;

  onSpecialize:(city:City,type:Specialty)=>void;onRename:(city:City,name:string)=>void;
  onPolicy:(city:City,policy:Policy)=>void;
  onReserve:(city:City,resource:Resource)=>void;
  onClose:()=>void;onPage:(page:ReignHomePage)=>void;onBuild:(city:City)=>void;onVisit:(city:City)=>void;onFound:()=>void;
}){
  const governors=governorsFor(state);
  const dialog=useRef<HTMLDialogElement>(null);
  const {cities}=network;
  const [selected,setSelected]=useState(focus.city??seats.find(s=>s.mail.some(m=>m.proposals.length))?.city.id);
  const [section,setSection]=useState<Section>(focus.section??"overview");

  const [pick,setPick]=useState(false);
  const [rename,setRename]=useState<string>();
  const proposed=rename?.trim()??"";
  const [wellbeing,setWellbeing]=useState(!!focus.wellbeing);
  const town=cities.find(entry=>entry.stats.city.id===selected)??cities[0];
  const {stats:{city},status,balance}=town;
  const type=townType(town.stats);
  const duplicate=cities.some(entry=>entry.stats.city.id!==city.id&&entry.stats.city.name.toLocaleLowerCase("pt-BR")===proposed.toLocaleLowerCase("pt-BR"));
  const policy=council[city.id]??defaultPolicy;
  const governor=policy.governor&&governors[policy.governor];
  const mailFor=(id:City["id"])=>seats.find(s=>s.city.id===id)?.mail.filter(m=>m.proposals.length)??[];
  const pending=mailFor(city.id);
  const history=state.decisions.filter(item=>item.cityId===city.id).reverse();
  const nextCity=cities.find(entry=>entry.stats.city.id!==city.id&&mailFor(entry.stats.city.id).length)?.stats.city;
  const reserved=pending.flatMap(m=>m.proposals).find(item=>canPay(state.stock,item.cost)&&!canApproveMandate(state,item));
  const protectedBy=reserved&&(Object.keys(resources) as Resource[]).find(id=>
    reserved.cost[id]>0&&state.stock[id]-reserved.cost[id]+1e-7<state.reserve[id]);
  const change=(next:Policy)=>{
    onPolicy(city,next);setPick(false);
    requestAnimationFrame(()=>dialog.current?.querySelector(".town-scroll")?.scrollTo(0,0));
  };
  const show=(next:Section)=>{setRename(undefined);setPick(false);setWellbeing(false);setSection(next);};
  const audience=useAudience({state,council,seats,onPolicy,onReply,replySync,onOffice:place=>{
    setSelected(place.id);show("government");
  }});
  const goal=mandateProspect(state,town.stats).fullSupplySatisfaction;
  const advice=status.population>status.capacity?"Construa uma casa para aliviar a superlotação.":
    (status.connected?network.supply<network.demand:balance<0)?"A colheita não cobre o consumo. Uma fazenda ajuda a manter o abastecimento.":
    goal<96?"Jardins, fontes e enfermarias podem elevar a satisfação de base.":
    "Com comida suficiente, os serviços atuais já permitem atingir o máximo de 96% na base.";
  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  useLayoutEffect(()=>{
    const list=dialog.current?.querySelector<HTMLElement>(".town-list");
    if(!list)return;
    const reveal=()=>list.querySelector<HTMLButtonElement>("[aria-pressed=true]")?.scrollIntoView({block:"nearest",inline:"nearest"});
    const observer=new ResizeObserver(reveal);
    observer.observe(list);
    reveal();
    return ()=>observer.disconnect();
  },[city.id]);
  return <dialog ref={dialog} aria-label="Cidades do reino" className="reign-home realm-stage town-directory"
    onCancel={event=>{event.preventDefault();event.stopPropagation();if(rename!==undefined)setRename(undefined);else if(pick)setPick(false);else if(wellbeing)setWellbeing(false);else onClose();}}>
    <img className="stage-landscape" src={reignScenes.town} alt=""/>
    <header className="stage-top">
      <button type="button" aria-label="Voltar" onClick={onClose}><ArrowLeft aria-hidden="true"/>Cidades · {cities.length}</button>
      <RealmStock/>
      {cities.length<5&&<button type="button" onClick={onFound}><Flag aria-hidden="true"/>Fundar cidade</button>}
    </header>
    <div className="town-columns">
      <nav className="town-list" aria-label="Lista de cidades">
        {cities.map(({stats,status:life})=>{
          const item=stats.city;
          const count=mailFor(item.id).length;
          const identity=townTypes[townType(stats)];
          return <button key={item.id} type="button" aria-pressed={city.id===item.id} aria-label={item.name}
            aria-description={identity.name+", "+Math.floor(life.population)+" moradores, "+Math.round(life.satisfaction)+"% de satisfação, "+count+" decisões pendentes"}
            onClick={()=>{setSelected(item.id);show(section);}}>
            <img className="town-icon" src={identity.icon} alt={identity.name} title={identity.name}/>
            <span><FittedLine text={item.name}/>
              <small><UsersRound/>{Math.floor(life.population)}/{life.capacity}<Smile/>{Math.round(life.satisfaction)}%</small>
              {audience.status&&<div role="status">{audience.status}</div>}
          {section==="people"&&<small className="town-names"><FittedLine text={notableResidents(state,personIds.filter(id=>homeOf(state,id,cities.map(t=>t.stats.city))===item.id),council[item.id]?.governor??undefined).map(id=>residentName(state,id)).join(" · ")||"Sem conhecidos"}/></small>}
            </span>
            {count>0&&<b className="town-count" title="Decisões pendentes">{count}</b>}
          </button>;
        })}
      </nav>
      <section className="town-file" aria-label={"Cidade de "+city.name}>
        <header>
          {rename===undefined?<button className="town-name" type="button" aria-label={"Renomear "+city.name} onClick={()=>setRename(city.name)}>
            <FittedLine text={city.name}/><Pencil aria-hidden="true"/>
          </button>:<form className="town-rename" onSubmit={event=>{
            event.preventDefault();
            if(proposed.length<2||duplicate)return;
            if(proposed!==city.name)onRename(city,proposed);
            setRename(undefined);
          }}>
            <input autoFocus enterKeyHint="done" aria-label="Nome da cidade" maxLength={32} value={rename} onChange={event=>setRename(event.target.value)}/>
            <button type="submit" aria-label="Salvar nome" disabled={proposed.length<2||duplicate}><Check/></button>
            <button type="button" aria-label="Cancelar nome" onClick={()=>setRename(undefined)}><X/></button>
            {duplicate&&<small role="alert">Nome já utilizado.</small>}
          </form>}
          {rename===undefined&&<>
            {!status.connected&&<span>Sem ligação</span>}
            {type==="capital"?<span>Capital do reino</span>:<SpecialtyButton key={city.id} city={city.name} value={city.specialty}
              choose={value=>{if(value)onSpecialize(city,value);}}/>}
          </>}
        </header>
        <nav aria-label="Gestão local">
          <button type="button" aria-pressed={section==="overview"} onClick={()=>show("overview")}>Resumo</button>
          <button type="button" className="governor-slot" aria-pressed={section==="government"} aria-label="Governador"
            aria-description={governor?governor.name:"Nomear governador"} onClick={()=>show("government")}>
            {governor?<img className="town-portrait" alt="" src={governor.portrait}/>:<UserRoundPlus aria-hidden="true"/>}
            <span>Governador<small>{governor?governor.name.split(" ")[0]:"Nomear"}</small></span>
          </button>
          <button type="button" aria-label="Decisões" aria-pressed={section==="decisions"} onClick={()=>show("decisions")}>Decisões
            {pending.length>0&&<b className="town-count">{pending.length}</b>}</button>
          <button type="button" aria-pressed={section==="people"} onClick={()=>show("people")}>Pessoas</button>
        </nav>
        <div className="town-scroll" key={city.id+section+pick}>
          {audience.status&&<div role="status">{audience.status}</div>}
          {section==="people"&&<TownPeople profile={(anchor,hero)=>audience.open({anchor,hero})} city={city} state={state} towns={cities} order={onResident} error={residentError} visit={setSelected}/>}
          {section==="overview"&&<>
            <div className="town-indicators">
              <button type="button" aria-label="Satisfação da cidade" aria-expanded={wellbeing} onClick={()=>setWellbeing(!wellbeing)}>
                <span><Smile aria-hidden="true"/>Satisfação <Info aria-hidden="true"/></span><strong>{Math.round(status.satisfaction)}%</strong>
                <progress aria-label="Satisfação atual" value={status.satisfaction} max={100}/>
              </button>
              <div><span><UsersRound/>Moradores</span><strong>{Math.floor(status.population)}/{status.capacity}</strong>
                <progress aria-label="Moradia ocupada" value={Math.min(status.capacity,status.population)} max={Math.max(1,status.capacity)}/>
              </div>
            </div>
            {status.temporarySatisfaction>0&&<p>{formatProduction(status.structuralSatisfaction)}% de base · +{formatProduction(status.temporarySatisfaction)} p.p. temporários</p>}
            {wellbeing?<div className="wellbeing-tip">
              <strong>Com abastecimento pleno · {formatProduction(goal)}%</strong>
              <p>{advice}</p>
              <p>Bônus de feiras e festas não contam para a ascensão.</p>
            </div>:<div className="town-output" role="group" aria-label="Saldo local por hora">
              <span title="Alimentos após consumo"><ResourceMark resource="food"/>{balance>=0?"+":""}{formatProduction(balance)}/h</span>
              <span title="Materiais"><ResourceMark resource="materials"/>+{formatProduction(status.materials)}/h</span>
              <span title="Ouro"><ResourceMark resource="gold"/>+{formatProduction(status.gold)}/h</span>
            </div>}
            <div className="stage-actions">
              <button type="button" className="stage-primary" onClick={()=>onBuild(city)}><Hammer/>Construir</button>
              <button type="button" onClick={()=>onVisit(city)}><Map/>Ver no mapa</button>
            </div>
          </>}
          {section==="government"&&<>
            {governor&&<div className="office-tools"><button className="town-office" type="button" onClick={()=>setPick(!pick)}>
              <img className="town-portrait" alt="" src={governor.portrait}/>
              {policy.governor&&<HeroSeal state={state} id={policy.governor}/>}<span>{governor.name}<small><MoraleBar compact value={bondOf(state,policy.governor!)}/></small></span>{pick?"Voltar":"Trocar"}
            </button>
              <button className="gold-command" onClick={e=>audience.open({anchor:e.currentTarget,hero:policy.governor!})}><BookOpen/>Ficha do herói</button>
            </div>}
            {governor&&!pick&&policy.governor&&<Competencies id={policy.governor} type={city.specialty}/>}
            {!governor&&<p>Escolha quem vai governar a cidade e propor decisões.</p>}
            {pick||!governor?<GovernorPicker state={state} people={state.people} city={city} policy={policy} rank={state.rank} council={council} busy={state.adventure.order?.hero} onChange={change}/>:
              <CityMandate policy={policy} life={status} rank={state.rank} onChange={change}/>}
          </>}
          {section==="decisions"&&<>
            {protectedBy&&<button onClick={()=>onReserve(city,protectedBy)}>Rever reserva de {resources[protectedBy].toLowerCase()}</button>}
            {!!pending.length&&<Requests state={state} seats={seats.filter(s=>s.city.id===city.id)} open={audience.open}/>}
            {(nextCity||(!pending.length))&&<div className="town-empty">
              {!pending.length&&<p>{!status.connected?"Ligue a cidade à capital para receber propostas.":!governor?"Nomeie um governador para receber propostas.":"Nenhuma decisão pendente."}</p>}
              {!governor&&<button type="button" onClick={()=>show("government")}>Nomear governador</button>}
              {nextCity&&<button className="town-next" type="button" onClick={()=>{setSelected(nextCity.id);show("decisions");}}>
                Próxima decisão · {nextCity.name}<ChevronRight aria-hidden="true"/>
              </button>}
            </div>}
            {history.length>0&&<h4><ScrollText/>Últimas decisões</h4>}
            {history.slice(0,10).map(event=><article key={event.at+event.kind}>
              <div><small>Dia {1+Math.floor(event.at/24)} · {event.delegated?governors[event.governor].name:"Você"}</small>
                <h3>{decisionTitle(event.kind)}</h3></div><Outcome decision={event}/>
            </article>)}
          </>}
        </div>
      </section>
    </div>
    {audience.dialog}
    <RealmTabs active="cities" onPage={onPage}/>
  </dialog>;
}
