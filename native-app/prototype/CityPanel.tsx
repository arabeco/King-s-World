import {affinity,skills} from "./cityAffinity";
import {HeroSeal} from "./HeroSeal";
import type {Campaign} from "./campaign";
import {eligible,type People} from "./villagers";
import { BuildingBenefits } from "./BuildingBenefits";
import { ResourceCost } from "./ResourceMark";
import { buildingCosts, buildingUnlocked, canPay, costLabel, formatProduction, resources, type cityNetwork, type cityStatus, type Resource, type Stock } from "./campaign";
import { useState } from "react";
import { Scale,HandCoins,CheckCheck,Heart,BookOpen, Hammer, Landmark, Route, Smile, UserRound, UsersRound, Wheat, X } from "lucide-react";
import { type City } from "./cities";
import { governorAvailable, governorsFor, mandateBudgets, priorities, type Governor, type Policy, type Priority, type cityReport, type Council } from "./governance";
import { CrestMark, type RealmIdentity } from "./ReignHud";
import { luxuryLevels, name, type Kind, type Luxury } from "./valley";
import { buildingRule } from "./buildingCatalog";
import { ResourceMark } from "./ResourceMark";

export function GovernorPicker({state,people,city,policy,council,rank,busy,onChange}:{state?:Campaign}&Pick<CityPanelProps,"people"|"city"|"policy"|"council"|"rank"|"busy"|"onChange">){
  const governors=governorsFor(state);
  const candidates=(Object.keys(governors) as Governor[]).filter(id=>eligible(id,people)).map(id=>({
    id,hero:governors[id],
    fit:city.specialty&&affinity(city.specialty,id),
    assigned:Object.entries(council).some(([cityId,entry])=>cityId!==city.id&&entry?.governor===id),
    locked:!!rank&&!governorAvailable(id,rank,council,people),
  }));
  if(city.specialty)candidates.sort((a,b)=>
    Number(a.locked||busy===a.id)-Number(b.locked||busy===b.id)||
    (b.fit?.score??0)-(a.fit?.score??0)||Number(a.assigned)-Number(b.assigned));
  return <div className="valley-candidates" aria-label="Heróis disponíveis">
      {candidates.map(({id,hero,fit,assigned,locked})=>{
        return <button key={id} type="button" disabled={locked||busy===id} aria-pressed={policy.governor === id} onClick={() => {
          onChange({ ...policy, governor: id });
        }}><img src={hero.portrait} alt="" />{state&&<HeroSeal state={state} id={id}/>}<span>{hero.name}<small>{busy===id?"Em expedição":locked?"Disponível no patamar "+luxuryLevels[hero.unlock]:
          (assigned?"Transferir · ":"")+(fit?skills[fit.skill]+" "+fit.score+"/5":hero.skill)}{fit&&!locked&&busy!==id&&<strong className="candidate-fit" data-active={!!fit.amount}>{fit.label}</strong>}</small></span></button>;
      })}
    </div>;
}

export function CityMandate({policy,life,rank,onChange}:Pick<CityPanelProps,"policy"|"life"|"rank"|"onChange">){
  const governor=policy.governor;
  const marks={balanced:<Scale/>,supply:<Wheat/>,welfare:<Heart/>,trade:<HandCoins/>};
  return <>
    {(!life||governor)&&<fieldset className="valley-stages">
      <legend>{life ? "Prioridade do governador" : "Prioridade"}</legend>
      <div className="valley-actions">{(Object.entries(priorities) as [Priority,string][]).map(([id,label]) =>
        <button key={id} type="button" aria-pressed={policy.priority === id}
          onClick={() => onChange({...policy,priority:id})}>{marks[id]}{label}</button>)}</div>
    </fieldset>}
    {life && governor && <fieldset className="valley-stages">
      <legend>Gastos do governador</legend>
      <div className="valley-actions">{mandateBudgets.filter(budget=>budget<24||rank==="royal"||rank==="imperial"||policy.budget===24).map(budget=>
        <button key={budget} type="button" aria-pressed={(policy.budget??0)===budget}
          onClick={()=>onChange({...policy,budget})}>{budget?<HandCoins/>:<CheckCheck/>}{budget ? "Até "+budget+" ouro" : "Pedir aprovação"}</button>
      )}</div>
      <p>O limite vale por 24 h. O governador pode trocar excedentes e deve respeitar as reservas do reino.</p>
    </fieldset>}
  </>;
}

type CityPanelProps={
  state?:Campaign;
  people?:People;
  profile?:{name:string;icon:string};onDecisions?:()=>void;pendingCount?:number;
  guided?:boolean;
  city: City;
  crest?: RealmIdentity["crest"];
  policy: Policy;
  busy?: Governor;
  council: Council;
  report: ReturnType<typeof cityReport>;
  onChange: (policy: Policy) => void;
  onBuild: () => void;
  onArchitecture: () => void;
  onCastle?: () => void;
  onClose?: () => void;
  life?: ReturnType<typeof cityStatus>;
  rank?: Luxury;
  legacy?: boolean;
  latest?: string;
  chronicle?:(onReturn:()=>void)=>React.ReactNode;
  links?:ReturnType<typeof cityNetwork>["ties"];
  onNetwork?:()=>void;
  planning?:{stock:Stock;market:boolean;onSelect:(kind:Kind)=>void;price:(kind:Kind)=>Stock|undefined};
};

export function CityPanel({ state,people,city, policy, council, report, onChange, onBuild, onArchitecture, onCastle, onClose, life, rank, legacy, latest, chronicle,links,onNetwork,busy,crest, planning,guided,profile,onDecisions,pendingCount }:CityPanelProps) {
  const governors=governorsFor(state);
  const [open, setOpen] = useState(false);
  const [historyOpen,setHistoryOpen]=useState(false);
  const governor = policy.governor ? governors[policy.governor] : null;
  const title=city.id==="capital"?"Capital do império":life?.connected?"Ligada à capital":"Cidade do Vale";
  const projects: {kind:Kind;purpose:string}[]=[];
  if(life&&planning&&rank){
    if(life.capacity-life.population<4)projects.push({kind:"house",purpose:"Abrir espaço para novas famílias"});
    const foodProject={kind:"crop" as const,purpose:"Reforçar a produção de alimentos"};
    if(life.food<life.demand&&!life.connected)projects.push(foodProject);
    if(life.structuralSatisfaction<82)projects.push({kind:"garden",purpose:"Dar um lugar de descanso aos moradores"});
    if(life.food-life.demand<2&&life.connected)projects.push(foodProject);
    if(!planning.market)projects.push({kind:"market",purpose:"Abrir comércio e aumentar a renda local"});
    else if(life.gold<6)projects.push({kind:"stall",purpose:"Ampliar o comércio local"});
    if(life.materials<4)projects.push({kind:"forge",purpose:"Produzir materiais para as próximas obras"});
  }
  return <section className="valley-object valley-city-panel" aria-label="Cidade selecionada">
    <div className="reign-panel-header reign-city-banner"><div>
      {profile?<img className="town-icon" src={profile.icon} alt=""/>:crest&&<CrestMark crest={crest}/>}
      {life&&<small>{profile&&city.id!=="capital"?profile.name+(life.connected?"":" · Sem ligação"):title}</small>}<h2>{city.name}</h2></div>{onClose&&<button type="button"
      aria-label="Fechar governança" onClick={onClose}><X/></button>}</div>
    {guided&&life&&!historyOpen&&<div className="realm-city-focus">
      <p>{Math.floor(life.population)} moradores para {life.capacity} vagas · {Math.round(life.satisfaction)}% de satisfação</p>
      <div className="stage-actions">
        <button type="button" className="reign-primary" onClick={onBuild}><Hammer/>Construir na cidade</button>
        {onDecisions&&<button type="button" onClick={onDecisions}>Decisões{pendingCount?" ("+pendingCount+")":""}</button>}
        <button type="button" onClick={()=>setOpen(!open)} aria-expanded={open}>{open?"Fechar lista":governor?"Trocar governador":"Nomear governador"}</button>
      </div>
      {governor&&!open&&<strong>{governor.name} · {priorities[policy.priority]}</strong>}
    </div>}
    {!guided&&planning&&life&&!historyOpen&&<section className="reign-city-production" aria-label="Produção da cidade">
      {(Object.keys(resources) as Resource[]).map(resource=><div key={resource}>
        <ResourceMark resource={resource}/>
        <span><small>{resources[resource]}/h</small><strong>{formatProduction(life[resource])}</strong></span>
      </div>)}
    </section>}
    {!guided&&life&&!historyOpen&&<div className="reign-city-introduction"><article className="reign-city-steward">
      {governor?<img src={governor.portrait} alt=""/>:<span className="reign-portrait-empty"><UserRound/></span>}
      <div><strong>{governor?.name??"Governo local"}</strong>
        <small>{governor?priorities[policy.priority]:"Sem governador nomeado"}</small></div>
      <button type="button" onClick={()=>setOpen(!open)} aria-expanded={open}>{governor?"Trocar governador":"Nomear governador"}</button>
    </article><div className="reign-city-overview">
      <span><UsersRound/><strong>{Math.floor(life.population)}<small> / {life.capacity}</small></strong><small>Moradores / vagas</small><meter aria-label="Ocupação residencial" max={Math.max(1,life.capacity)} value={Math.min(life.capacity,life.population)}/></span>
      <span><Smile/><strong>{Math.round(life.structuralSatisfaction)}%</strong><small>Satisfação</small><meter aria-label="Satisfação da cidade" max={100} value={life.structuralSatisfaction}/></span>
      <button type="button" className="reign-primary" onClick={onBuild}><Hammer/>Construir na cidade</button>
    </div></div>}
    {chronicle&&(!guided||!open)&&<div className="reign-city-links"><button type="button" aria-pressed={!historyOpen}
      onClick={()=>setHistoryOpen(false)}><Landmark/>Governo da cidade</button><button type="button" aria-pressed={historyOpen}
      onClick={()=>setHistoryOpen(true)}><BookOpen/>Crônica de {city.name}</button></div>}
    {historyOpen&&chronicle ? chronicle(()=>setHistoryOpen(false)) : <>
    {!life&&<article className="reign-governor">
      {governor ? <img src={governor.portrait} alt=""/> : <span className="reign-portrait-empty"><UserRound/></span>}
      <div><h3>{governor?.name??"Governo local"}</h3>
        <p>{governor?(life?"Prioridade · "+priorities[policy.priority]:governor.description):"Sem governador nomeado"}</p>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{governor?"Trocar governador":"Nomear governador"}</button>
      </div>
    </article>}
    {latest&&<p className="reign-governor-result">{latest}</p>}
    {open&&<GovernorPicker state={state} people={people} city={city} policy={policy} council={council} rank={rank} busy={busy} onChange={next=>{onChange(next);setOpen(false);}}/>}
    {!guided&&planning&&life&&life.contributions.length>0&&<p className="reign-city-roles">
      <strong>Atividades da cidade</strong> {life.contributions.join(" · ")}
    </p>}
    {planning&&rank&&projects.length>0&&!open&&<details open={!guided||undefined} className="reign-city-works" aria-label="Próximas obras">
      <summary>Próximas obras</summary>
      {projects.filter(({kind})=>buildingUnlocked(kind,rank)).slice(0,2).map(({kind,purpose})=>{
        const cost=guided?planning.price(kind):buildingCosts[kind];
        const affordable=cost&&canPay(planning.stock,cost);
        return <article key={kind}>
          <div>{guided?<BuildingBenefits kind={kind}/>:<><strong>{purpose}</strong><small>{buildingRule(kind)?.effect}</small></>}</div>
          <button type="button" disabled={!affordable} onClick={()=>planning.onSelect(kind)}>
            {name[kind]}<small>{cost&&(guided?<ResourceCost cost={cost} stock={planning.stock}/>:costLabel(cost))}{!affordable&&" · Saldo insuficiente"}</small>
          </button>
        </article>;
      })}
    </details>}
    <CityMandate life={life} policy={policy} rank={rank} onChange={onChange}/>
    {life ? <details className="reign-city-ledger"><summary><Landmark/>População e economia</summary>
      {life.contributions.length>0&&<p>{life.contributions.join(" · ")}</p>}
      <p>{life.connected ? "Ligada ao tesouro imperial" : "Sem ligação viária com a capital"}</p>
      {life.connected&&<p>{life.food>=life.demand
        ?"A produção local cobre o consumo da cidade."
        :"A cidade depende da reserva comum para cobrir o consumo."}</p>}
      <dl className="valley-city-stats">
        <div><dt>Moradia</dt><dd>{Math.floor(life.population)} moradores · {life.capacity} vagas</dd></div>
        <div><dt>Satisfação estrutural</dt><dd>{life.structuralSatisfaction.toLocaleString("pt-BR",{maximumFractionDigits:1})}%</dd>
          {life.temporarySatisfaction>0&&<small>+{life.temporarySatisfaction.toLocaleString("pt-BR",{maximumFractionDigits:1})} p.p. temporários</small>}</div>
        <div><dt>Produção / consumo</dt><dd>{life.food.toFixed(1)} / {life.demand.toFixed(1)} alimentos/h</dd></div>
        <div><dt>Materiais</dt><dd>{life.materials.toFixed(1)} /h</dd></div>
        <div><dt>Ouro</dt><dd>{life.gold.toFixed(1)} /h</dd></div>
      </dl>
      {life.commercialBonus>0&&<p>As rotas comerciais acrescentam {life.commercialBonus.toLocaleString("pt-BR",{maximumFractionDigits:1})} ouro/h.</p>}
    </details> : <dl className="valley-city-stats">
      <div><dt>População</dt><dd>{report.residents}</dd></div>
      <div><dt>Satisfação</dt><dd>{report.satisfaction}%</dd></div>
      <div><dt>Prosperidade</dt><dd>{report.prosperity}%</dd></div>
      <div><dt>Produção</dt><dd>{report.food} alimentos</dd></div>
      <div><dt>Desenvolvimento</dt><dd>{report.development}</dd></div>
    </dl>}
    {onNetwork&&<div className="reign-city-network">
      {(links??[]).filter(tie=>tie.quantity>=.05).slice(0,2).map(tie=>{
        const exports=tie.from.id===city.id;
        return <p key={tie.from.id+tie.to.id}><Wheat/>{exports?"Pode abastecer "+tie.to.name:"Pode receber de "+tie.from.name}
          {" · "+tie.quantity.toLocaleString("pt-BR",{maximumFractionDigits:1})+" alimentos/h"}</p>;
      })}
      <button type="button" onClick={onNetwork}><Route/>Ver rede de cidades</button>
    </div>}
    {legacy&&<p>Obra de legado dedicada</p>}
    <div className="valley-actions">{!life&&<button type="button" onClick={onBuild}>Construir na cidade</button>}
      <button type="button" onClick={onArchitecture}>Preferências de arquitetura</button>
      {onCastle && <button type="button" onClick={onCastle}>Ir ao Castelo Real</button>}</div>
    </>}
  </section>;
}
