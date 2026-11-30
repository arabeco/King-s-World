"use client";



import { useState } from "react";
import CozySymbol from "./CozySymbol";
import { ArrowRight, ChevronDown, Feather } from "lucide-react";
import { COUNSELORS } from "@/lib/cozy/catalog";
import {councilNotice,isNewNotice} from "@/lib/cozy/notices";
import type {CozyDecree, CozyReport} from '@/lib/cozy/types';
import CozyArt from "./CozyArt";
import DecisionEffects,{resourceEffects,type DecisionEffect} from "./DecisionEffects";
import { CrownPanel, type CrownPanelProps } from "./CozyCrownUI";
import styles from "./cozy-council.module.css";
import {counselorPortraits as PORTRAITS} from "./cozy-portraits";
import {useNoticeVisible} from "./CozyNovelty";
import CozyMiniMission from "./CozyMiniMission";
import CozyPortalRite from "./CozyPortalRite";
import {counselorRelationship} from "@/lib/cozy/council-relationship";
import {usesOptionalHordes} from "@/lib/cozy/mini-missions";

export default function CozyCouncil({ data, act, locked, now, onCity, onWelcomeCity, onPortal, result }: CrownPanelProps & {
  onCity: (id: string) => void;
  onWelcomeCity?: (id: string) => void;
  onPortal: () => void;
  result?: CozyReport;
}) {
  const { state, computed } = data;
  const rescues=(state.councilRescues??[]).filter(entry=>!entry.reaction||entry.reaction.availableAt<=now);
  const strained=data.world.cityBuildings
    ? COUNSELORS.filter(person=>state.counselors.includes(person.id)&&counselorRelationship(state,person.id)==="Em tensão")
    : [];
  const [seat,setSeat]=useState<0|1|null>(null);
  const [candidateId,setCandidateId]=useState<string>();
  const [welcomeResult, setWelcomeResult] = useState(false);
  const capital = state.cities.find(city => city.capital);
  const decree = computed.decree;
  const noticeId = data.world.persistent && decree ? councilNotice(decree.id) : undefined;
  const noticeRef = useNoticeVisible(noticeId && isNewNotice(state,noticeId) ? noticeId : undefined,act);
  const [choice, setChoice] = useState<{ decreeId: string; optionId: string } | null>(null);
  const chosen = decree && choice?.decreeId === decree.id ? decree.options.find(option => option.id === choice.optionId) : undefined;
  const zeroModel=computed.influenceDetails.model==='zero-v1';
  const trust=zeroModel?Math.round(state.cities.reduce((sum,city)=>sum+(computed.cityLife[city.id]?.contentment??state.satisfaction),0)/Math.max(1,state.cities.length)):Math.round(state.satisfaction);
  const care=state.cities.filter(city=>(computed.cityLife[city.id]?.contentment??state.satisfaction)<60).sort((a,b)=>(computed.cityLife[a.id]?.contentment??state.satisfaction)-(computed.cityLife[b.id]?.contentment??state.satisfaction));
  const critical=care.filter(city=>(computed.cityLife[city.id]?.contentment??state.satisfaction)<35);
  const author = COUNSELORS.find((person) => person.id === decree?.counselorId);
  const seated = seat===null ? undefined : COUNSELORS.find(person=>person.id===state.counselors[seat]);
  const candidate = COUNSELORS.find(person=>person.id===candidateId) ?? seated;
  const recent = candidate ? state.decisionInbox?.affinity[candidate.id] ?? [] : [];
  const trustEffect=(effects:CozyDecree['options'][number]['effects'])=>{
    const signed=(n:number)=>`${n>0?'+':''}${n}`;
    if(!effects.localSatisfaction)return `${signed(effects.satisfaction)}`;
    const deltas=Object.values(effects.localSatisfaction),min=Math.min(...deltas),max=Math.max(...deltas);
    return min===0&&max===0?"0":`${min===max?signed(min):`${signed(min)} a ${signed(max)}`}`;
  };

  const affordable=(option:CozyDecree['options'][number])=>Object.entries(option.cost??{}).every(([resource,cost])=>state.resources[resource as keyof typeof state.resources]>=cost);
  const effectsList=(effects:CozyDecree['options'][number]['effects']):DecisionEffect[]=>[
    ...resourceEffects({materials:effects.materials,gold:effects.gold,supplies:effects.supplies}),
    ...(Object.values(effects.localSatisfaction??{realm:effects.satisfaction}).some(Boolean)?[{key:'trust',label:'Confiança nas cidades',icon:'/icons/influence-society.png',value:trustEffect(effects),negative:effects.satisfaction<0}]:[]),
    ...(effects.integrityRestore?[{key:'integrity',label:'Até estes pontos de integridade em cada cidade; não restaura níveis destruídos',icon:'/icons/building-wall.png',value:`+${effects.integrityRestore}%`}]:[]),
    ...(effects.productionBonus?[{key:'production',label:'Eficiência-base nas cidades por 2 dias de jogo; um bônus mais forte é preservado',icon:'/icons/building-production.png',value:`+${effects.productionBonus}%`}]:[]),
  ];
  const decision = (
      <article
        className={styles.decision}
        aria-labelledby="council-decision-title"
      >
        <header className={styles.scene} data-empty={!decree || undefined}>
          <div className={styles.sceneTop}>
            {decree&&<span className={styles.eyebrow}>Dia de jogo {decree.day}</span>}
            <span
              className={styles.contentment}
              aria-label={`${zeroModel?'Confiança média das cidades':'Satisfação'} ${trust}%`}
            >
              <CozyArt src="/icons/influence-society.png" size={25} />
              <strong>{trust}%</strong>
            </span>
          </div>
          <div className={styles.sceneTitle} ref={noticeRef}>
            <h2 id="council-decision-title">{decree?.title ?? (computed.readOnly?"Temporada encerrada":!computed.started?"Decisões após a abertura":"O Conselho está em dia")}
            </h2>
          </div>
        </header>

        {decree ? (
          <div className={styles.decreeBody}>
            <div className={styles.author}>
              {data.world.persistent && author && <CozyArt src={PORTRAITS[author.id]} size={28}/>}
              <span>{author?.name ?? "Seu Conselho"}</span>
              {data.world.persistent ? <span>{state.firstAudience?.id === decree.id ? capital?.name : "Todo o reino"}</span> : author && <span>{author.moral}</span>}
            </div>
            <p className={styles.story}>{decree.body}</p>
            <div className={styles.options}>
              {decree.options.map((option) => (
                <div key={option.id} className={styles.optionFrame} data-selected={chosen?.id===option.id}>
                  <button type="button" className={styles.option} disabled={locked||!affordable(option)} aria-pressed={chosen?.id===option.id}
                    onClick={() => {setChoice({ decreeId: decree.id, optionId: option.id });}}>
                    <span className={styles.optionCopy}><strong>{option.label}</strong></span>
                    <span className={styles.choiceDot} aria-hidden="true" />
                  </button>
                  <DecisionEffects flow items={[...resourceEffects(option.cost??{},true),...effectsList(option.effects)]} label="Consequências previstas"/>
                  {decree.suggestedOptionId===option.id&&author&&<small className={styles.suggestion}><CozyArt src={PORTRAITS[author.id]} size={20}/>Sugestão de {author.name}</small>}
                  {option.resolution==='chance'&&<div className={styles.venture}><details><summary>{option.successPercent}% de sucesso</summary><small>O custo é gasto também se falhar.</small></details><span>Se falhar</span><DecisionEffects items={effectsList(option.failure)} label="Se falhar"/></div>}
                  {!affordable(option)&&<small className={styles.riskFailure}>Reserva insuficiente</small>}
                  {chosen?.id===option.id && <>
                    {!state.progression?.balance?.unifiedRules && <p className={styles.choiceNote}>{chosen.description}</p>}
                    <button className={styles.signDecree} disabled={locked || !affordable(option)}
                      onClick={async () => {
                        const signed = await act({ type: "decree", decreeId: decree.id, optionId: option.id });
                        if (signed && state.firstAudience?.id === decree.id) setWelcomeResult(true);
                      }}>
                      <Feather size={16}/> Assinar
                    </button>
                  </>}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </article>
  );
  const modern = Boolean(data.world.cityBuildings || data.world.persistent);
  return (
    <CrownPanel tone="council">
      {result && <article className={styles.receipt} data-setback={result.title === "A caravana não voltou" || undefined} aria-label="Resultado da decisão">
        <Feather size={20} aria-hidden="true" />
        <div><strong>{result.title}</strong><p>{result.body}</p>
          <label>Confiança no reino <meter min={0} max={100} value={trust} /></label>
        </div>
      </article>}
      {modern && decision}


      <section aria-label="Assentos do conselho" className={styles.seatRack}>
        {([0,1] as const).map(slot=>{
          const current=COUNSELORS.find(person=>person.id===state.counselors[slot]);
          const label=slot===0?"Política":"Vida do povo";
          return <button type="button" key={slot} aria-expanded={seat===slot} onClick={()=>{setCandidateId(undefined);setSeat(seat===slot?null:slot);}}>
            {current&&<span className={styles.counselorPortrait}><CozyArt src={PORTRAITS[current.id]} size={52}/></span>}
            <span><small>{label}</small><strong>{current?.name??(data.world.cityBuildings?"Cadeira vaga":"+")}</strong>
              {data.world.cityBuildings&&current&&<small>{counselorRelationship(state,current.id)}</small>}
            </span><ChevronDown size={15}/>
          </button>;
        })}
      </section>
      {!computed.readOnly&&strained.map(person=><section key={person.id} className={styles.cityCare} aria-label={`Relação com ${person.name}`}>
        <div><CozyArt src={PORTRAITS[person.id]} size={32}/><strong>{person.name} pediu uma conversa</strong></div>
        <p>Converse agora ou aceite a próxima sugestão para recuperar a relação. Outro desacordo deixa a cadeira vaga.</p>
        <button type="button" disabled={locked} onClick={()=>void act({type:"counselor_reconcile",counselorId:person.id})}>
          Conversar com {person.name}<ArrowRight size={15}/>
        </button>
      </section>)}
      {data.world.cityBuildings&&<section className={styles.rescues} aria-label="Resgates">
        <h3>Resgates</h3>
        {rescues.length ? rescues.reverse().map(rescue=>(
          <article key={rescue.id} className={styles.rescue}>
            <div><strong>{rescue.title}</strong>
              <small>{rescue.reaction?.cityName??`Exploração · ${rescue.location.q}, ${rescue.location.r}`}</small>
              {rescue.reaction&&<p>Os mercadores deixaram um presente para o reino.</p>}
            </div>
            {!computed.readOnly&&<button type="button" disabled={locked}
              aria-label={`Recolher ${rescue.gold} de ouro em ${rescue.location.q}, ${rescue.location.r}`}
              onClick={()=>void act({type:"council_claim_rescue",id:rescue.id})}>
              <CozySymbol name="gold" size={19}/> Recolher +{rescue.gold}
            </button>}
          </article>
        )) : <p>Nenhum resgate disponível.</p>}
      </section>}
      <CozyPortalRite data={data} act={act} locked={locked} now={now} onPortal={onPortal}/>
      {usesOptionalHordes(data.world) && computed.started && !computed.readOnly && !state.firstAudience &&
        <CozyMiniMission data={data} now={now} locked={locked} act={act}/>}
      {seat!==null&&<div className={styles.seatPicker} aria-label="Escolher conselheiro">
        {COUNSELORS.filter(person=>person.seat===(seat===0?"political":"internal")).map(person=><button key={person.id} type="button" disabled={!data.world.persistent&&locked} aria-pressed={(data.world.persistent?candidate?.id:state.counselors[seat])===person.id} onClick={async()=>{
          if(data.world.persistent)setCandidateId(person.id);
          else if(person.id===state.counselors[seat]||await act({type:"counselor",slot:seat,counselorId:person.id}))setSeat(null);
        }}><span className={styles.counselorPortrait}><CozyArt src={PORTRAITS[person.id]} size={52}/></span><span><strong>{person.name}</strong><small>{person.moral}</small></span></button>)}
        {data.world.persistent && candidate && <div className={styles.counselorProfile}>
          <p>{candidate.description}</p>
          <div className={styles.affinity}>
            <strong>Sintonia</strong>
            <span aria-hidden="true" className={styles.affinityTrack}>{[0,1,2].map(index =>
              <i key={index} data-state={index >= recent.length ? "empty" : recent[index] ? "agree" : "differ"}/>)}</span>
            <small>{recent.length ? `${recent.filter(Boolean).length} de ${recent.length} decisões em acordo` : "Ainda vão decidir juntos"}</small>
          </div>
          {candidate.id!==seated?.id&&<button type="button" className={styles.signDecree} disabled={locked}
            onClick={async()=>{if(await act({type:"counselor",slot:seat,counselorId:candidate.id}))setSeat(null);}}>Nomear {candidate.name}</button>}
        </div>}
      </div>}
      {!modern && decision}
      {welcomeResult && capital && <button type="button" className={styles.signDecree}
        onClick={() => onWelcomeCity?.(capital.id)}>Ver {capital.name}</button>}
      {care.length>0&&computed.started&&!computed.readOnly&&<section className={styles.cityCare} aria-label="Cidades que precisam de cuidado"><div><CozyArt src="/icons/influence-society.png" size={31}/><span><strong>{critical.length?`${critical.length} ${critical.length===1?'cidade em crise':'cidades em crise'}`:`${care.length} ${care.length===1?'cidade em tensão':'cidades em tensão'}`}</strong></span></div><p>{care[0].name} · confiança {computed.cityLife[care[0].id]?.contentment??state.satisfaction}%</p><button type="button" onClick={()=>onCity(care[0].id)}>Cuidar de {care[0].name}<ArrowRight size={15}/></button></section>}

    </CrownPanel>
  );
}
