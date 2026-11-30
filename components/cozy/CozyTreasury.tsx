"use client";

import CozyBonus from "./CozyBonus";
import CozyArt from "./CozyArt";
import CozyModalBack from "./CozyModalBack";
import CozySymbol from "./CozySymbol";
import CozyScreenHelp from "./CozyScreenHelp";

import {useEffect,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';
import {ArrowRight,Sparkles} from 'lucide-react';
import {cityStructureLimit} from '@/lib/cozy/catalog';
import type {CozyPayload,CozyResources} from '@/lib/cozy/types';
import styles from './cozy-treasury.module.css';
import craft from './cozy-craft.module.css';

const number=(value:number)=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0}).format(Math.floor(value));
const resourceKeys=['gold','materials','supplies'] as const;
const labels={gold:'Ouro',materials:'Materiais',supplies:'Suprimentos'};
const balanceLabels={gold:'Ouro disponível',materials:'Materiais disponíveis',supplies:'Suprimentos disponíveis'};
function ResourceArt({kind,size=36}:{kind:keyof CozyResources;size?:number}){
 if(kind==='materials')return <CozyArt src="/icons/upgrade-materials.svg" size={size}/>;
 return <CozySymbol name={kind} size={size}/>;
}
export default function CozyTreasury({data,feedback,onBack,onProduction,onExplore,onGovernment,onResearch,onRecruit,initialResource='materials'}:{
 initialResource?:keyof CozyResources;data:CozyPayload;feedback?:ReactNode;onBack:()=>void;onProduction:()=>void;onExplore:()=>void;onGovernment:()=>void;onResearch:()=>void;onRecruit:()=>void;
}){
 const [selected,setSelected]=useState<keyof CozyResources>(initialResource);
 const heading=useRef<HTMLHeadingElement>(null);
 const refs=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{
  heading.current?.closest("section")?.scrollIntoView({block:'start',behavior:'instant'});
  heading.current?.focus({preventScroll:true});
 },[]);
 const {state,computed}=data,paused=computed.readOnly||!computed.started;
 const availableUpgradeCosts=state.cities
  .filter(city=>!state.orders.some(order=>order.kind==="upgrade"&&order.cityId===city.id))
  .flatMap(city=>Object.entries(computed.upgradeCosts[city.id]??{})
   .filter(([sector])=>city.sectors[sector as keyof typeof city.sectors]<cityStructureLimit(city))
   .map(([,cost])=>cost));
 const nextUpgradeCost=availableUpgradeCosts.length?Math.min(...availableUpgradeCosts):null;
 const hordeDefense=computed.defensePower+(computed.nextHorde?.supportPower??0);
 const dayHours=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(computed.dayMs/3600000);
 const rate=selected==='gold'?0:computed.productionPerDay[selected];
 const hourly=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(rate*3600000/computed.dayMs);
 function move(event:KeyboardEvent<HTMLButtonElement>,index:number){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
  setSelected(resourceKeys[next]);refs.current[next]?.focus();
 }
 return <section className={styles.root} data-treasury-workspace data-resource={selected} aria-label="Recursos do reino">
  <header className={styles.header}>
   <CozyModalBack label="Voltar do tesouro" onClick={onBack} back inline/>
   <h2 ref={heading} tabIndex={-1}>Tesouro do reino</h2>
   <CozyScreenHelp screen="resources" playerId={state.playerId} automatic={false} inHeader={false}/>
  </header>
  <div className={styles.resourcePicker} role="tablist" aria-label="Recurso do tesouro">
   {resourceKeys.map((kind,index)=><button key={kind} ref={node=>{refs.current[index]=node;}} role="tab" id={`treasury-${kind}-tab`} aria-controls={`treasury-${kind}`} aria-selected={selected===kind} aria-label={labels[kind]} aria-describedby={`treasury-${kind}-balance`} tabIndex={selected===kind?0:-1} onClick={()=>setSelected(kind)} onKeyDown={event=>move(event,index)}><ResourceArt kind={kind} size={27}/><span>{labels[kind]}</span><strong id={`treasury-${kind}-balance`}>{number(state.resources[kind])}</strong></button>)}
  </div>
  <div role="tabpanel" id={`treasury-${selected}`} aria-labelledby={`treasury-${selected}-tab`}>
   <article className={styles.resource}>
    <div className={styles.resourceOverview}>
     <div className={styles.resourceHeader}>
      <span>{balanceLabels[selected]}</span>
      <strong>{number(state.resources[selected])}</strong>
      <p>{selected==='gold'?'Encontrado no mundo':paused?'Produção pausada':<><b>+{number(rate)}</b> por dia de jogo</>}</p>
     </div>
    </div>
    <div className={`${styles.ledger} ${craft.glass}`}>
    {feedback}
    {selected!=='gold'&&!paused&&<div className={styles.income}><CozyArt src="/icons/upgrade-time.svg" size={21}/><span><strong>+{hourly}</strong> por hora real</span></div>}
    {selected==='supplies'&&computed.sanctuaryBonuses.provisions>0&&!paused&&<CozyBonus kind="provisions" value={computed.sanctuaryBonuses.provisions}/>}
    {selected==='materials'&&!paused&&<div className={styles.income}><ResourceArt kind="materials" size={21}/><span>{nextUpgradeCost!==null?<>Obras a partir de <strong>{number(nextUpgradeCost)}</strong></>:"Obras em andamento ou setores completos"}{computed.nextHorde&&hordeDefense<computed.nextHorde.power&&<> · faltam <strong>{number(computed.nextHorde.power-hordeDefense)} de defesa</strong></>}</span></div>}
    {selected==='supplies'&&computed.allianceSupplyBonus>0&&!paused&&<div className={styles.income}><Sparkles size={15}/><span>Bônus da aliança de <strong>+{Math.round(computed.allianceSupplyBonus*100)}%</strong> incluído no ritmo acima.</span></div>}
    <div className={styles.actions}>
     {selected==='gold'?<>
      <TreasuryAction onClick={onGovernment}>Usar ouro no Governo</TreasuryAction>
      <TreasuryAction onClick={onResearch} secondary>Ver pesquisas</TreasuryAction>
      <TreasuryAction onClick={onExplore} secondary>Buscar ouro no mundo</TreasuryAction>
     </>:selected==='materials'?<>
      <TreasuryAction onClick={onProduction}>Evoluir cidades</TreasuryAction>
      <TreasuryAction onClick={onRecruit} secondary>{computed.readOnly?'Ver exército':'Recrutar tropas'}</TreasuryAction>
     </>:<>
      <TreasuryAction onClick={onExplore}>Explorar por recursos</TreasuryAction>
      <TreasuryAction onClick={onProduction} secondary>Ver produção de suprimentos</TreasuryAction>
     </>}
    </div>
    <p className={styles.timeNote}>{computed.readOnly?'Produção encerrada':!computed.started?'Aguardando abertura':<>1 dia de jogo · <strong>{dayHours} h reais</strong></>}</p>
    </div>
   </article>
  </div>
 </section>;
}

function TreasuryAction({children,onClick,secondary=false}:{children:ReactNode;onClick:()=>void;secondary?:boolean}){
 return <button className={`${styles.action} ${craft.action} ${secondary ? craft.secondaryAction : ""}`} type="button" onClick={onClick}>
  {children}<ArrowRight size={17} aria-hidden="true"/>
 </button>;
}
