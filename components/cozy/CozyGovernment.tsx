"use client";

import {orderQueued,orderStartsAt,researchQueueQuote} from '@/lib/cozy/order-presentation';
import CozyModalBack from "./CozyModalBack";
import CozyPresentValue from "./CozyPresentValue";
import {TRADE_ROUTE_TRIPS} from '@/lib/cozy/frontier-renewal';
import {realmCareCity} from "@/lib/cozy/council-context";



import CozyTimedOrder from "./CozyTimedOrder";
import CozySymbol from "./CozySymbol";
import CozyPlans from './CozyPlans';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, BookOpen, Check, UserPlus, Users } from "lucide-react";
import type { CozyHeroRole, CozyResearch } from "@/lib/cozy/types";
import { HERO_ROLES, HERO_CITY_SPECIALTIES, RESEARCHES, RESEARCH_GRID, requiredBarracks, researchCost, researchRequirement, getCozyResearchDurationMs } from "@/lib/cozy/catalog";
import {usesMobileReviewRules} from "@/lib/cozy/progression";
import CozyArt from "./CozyArt";
import {heroPortraits} from "./cozy-portraits";
import {
  CrownButton,
  CrownActionQuote,
  CrownCost,
  CrownPanel,
  CrownProgress,
  crownRemaining,
  type CrownPanelProps,
} from "./CozyCrownUI";
import styles from "./cozy-government.module.css";
import craft from "./cozy-craft.module.css";

const roleEffect: Record<CozyHeroRole, string> = {
  general: "+8% de poder · até 40% no reino",
  engineer: "Obras 25% mais rápidas na cidade",
  administrator: "+15% de produção na cidade",
  explorer: "Viagens 10% mais rápidas · até 40%",
  sage: "Pesquisas 15% mais rápidas · até 60%",
};
const researchArt: Record<CozyResearch, string> = {
  economy: "/icons/building-production.png",
  military: "/icons/influence-military.png",
  exploration: "/icons/action-explore.png",
  fortification: "/icons/building-wall.png",
};

const heroBadge: Record<CozyHeroRole, {icon:string;value:string;label:string}> = {
  general:{icon:researchArt.military,value:"+8%",label:"Poder"},
  engineer:{icon:"/buildings/palacio.png",value:"−25%",label:"Obras"},
  administrator:{icon:researchArt.economy,value:"+15%",label:"Produção"},
  explorer:{icon:researchArt.exploration,value:"−10%",label:"Viagens"},
  sage:{icon:"/icons/building-government.png",value:"−15%",label:"Pesquisa"},
};
const researchBadge: Record<CozyResearch, {perLevel:number;label:string}> = {
  economy:{perLevel:8,label:"Produção"}, military:{perLevel:20,label:"Poder"},
  exploration:{perLevel:-8,label:"Exploração"}, fortification:{perLevel:15,label:"Muralhas"},
};
function GovernmentDetail({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!,trigger=document.activeElement;
    dialog.showModal();
    return ()=>{dialog.close();if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus({preventScroll:true});};
  },[]);
  return <dialog ref={ref} className={`${styles.detailDialog} kw-floating-modal`} aria-label={title} onCancel={e=>{e.preventDefault();onClose();}}>
    <CozyModalBack label="Fechar detalhes do governo" onClick={onClose} />
    <div className="kw-modal-pane"><header><h2>{title}</h2></header>
    <div className={styles.detailBody}>{children}</div>
  </div></dialog>;
}

export default function CozyGovernment({
  data,
  act,
  locked,
  now,
  initialTab = "heroes",
  initialResearch,
  onCity,onResources,
}: CrownPanelProps & { initialTab?: "heroes" | "research"; initialResearch?: CozyResearch; onCity: (id:string)=>void;onResources:()=>void }) {
  const [tab, setTab] = useState<"heroes" | "research">(initialTab);
  const [picker,setPicker]=useState(false);
  const pickerSection = useRef<HTMLElement>(null);
  useEffect(() => {
    if (picker && tab === "heroes") pickerSection.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [picker, tab]);
  const [member,setMember]=useState<string|null>(null);
  const [tradeTrips,setTradeTrips]=useState<(typeof TRADE_ROUTE_TRIPS)[number]>(1);
  const [confirmTradeCancel,setConfirmTradeCancel]=useState<string|null>(null);
  const heroTab = useRef<HTMLButtonElement>(null);
  const researchTab = useRef<HTMLButtonElement>(null);
  const [detail,setDetail]=useState<{kind:"hero";id:CozyHeroRole}|{kind:"research";id:CozyResearch}|null>({kind:"research",id:initialResearch??"economy"});
  const [researchLevel,setResearchLevel]=useState<{id:CozyResearch;level:number}|null>(null);
  const researchDetails=useRef<HTMLElement>(null);
  const researchId=useId();
  useEffect(()=>{
    if (!researchLevel || tab !== "research") return;
    researchDetails.current?.scrollIntoView({block:"nearest",behavior:"instant"});
    researchDetails.current?.querySelector("h3")?.focus({preventScroll:true});
  },[researchLevel,tab]);
  useEffect(()=>{if(initialTab==="research"&&initialResearch){setTab("research");setDetail({kind:"research",id:initialResearch});}},[initialTab,initialResearch]);
  function moveTab(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? "heroes"
        : event.key === "End"
          ? "research"
          : tab === "heroes"
            ? "research"
            : "heroes";
    setTab(next);
    (next === "heroes" ? heroTab : researchTab).current?.focus();
  }
  const { state, computed } = data;
  const researchOrders = state.orders.filter(entry => entry.kind === "research");
  const order = researchOrders.find(entry => !orderQueued(entry));
  const queuedResearch = researchOrders.filter(orderQueued).length;
  const canPlanResearch = data.world.mode==="express" || data.world.economyVersion===3;
  const showDirectQueue = data.world.persistent && canPlanResearch;
  const full = state.heroes.length >= 10;
  const heroPoints = usesMobileReviewRules(state) ? 30 : 0;
  const poor = state.resources.gold < computed.heroCost;
  const trade = computed.tradeRoute;
  const tradeOrders = state.orders.filter(order=>order.tradeRoute).sort((a,b)=>a.arrivesAt-b.arrivesAt);
  const nextTrade = tradeOrders[0];
  const queuedTrades = tradeOrders.filter(orderQueued);
  const tradeSpend = (trade?.supplies ?? 0)*tradeTrips;
  const tradeReturns = (trade?.gold ?? 0)*tradeTrips;
  const cancelTrade = queuedTrades[0];
  const researchChoices=[...RESEARCHES].sort((a,b)=>Number(b.id===order?.research)-Number(a.id===order?.research));
  const needsCare=realmCareCity(state);
  const detailHero=detail?.kind==="hero"?HERO_ROLES.find(role=>role.id===detail.id):undefined;
  const detailResearch=detail?.kind==="research"?RESEARCHES.find(research=>research.id===detail.id):undefined;
  return (
    <CrownPanel tone="government">
      {trade && <details className={styles.realmStatus} open={(!full && poor) || tradeOrders.length>0}>
        <summary>Caravana comercial</summary>
        {nextTrade ? <div className={styles.tradePlan}>
          <span><CrownCost kind="gold" amount={tradeOrders.reduce((sum,order)=>sum+(order.cargo?.gold??0),0)}/> a caminho</span>
          <CozyTimedOrder order={nextTrade} data={data} now={now} />
          {queuedTrades.length > 0 && <small>{queuedTrades.length} {queuedTrades.length === 1 ? "viagem reservada" : "viagens reservadas"}</small>}
          {cancelTrade && (confirmTradeCancel===cancelTrade.id ? <div className={styles.tradePlan} role="group" aria-label="Cancelar caravanas">
            <small>Retornam {queuedTrades.length*trade.supplies} suprimentos das viagens que ainda não partiram.</small>
            <CrownButton disabled={locked} onClick={async()=>{
              if(await act({type:"cancel_plan",orderId:cancelTrade.id}))setConfirmTradeCancel(null);
            }}>Confirmar cancelamento</CrownButton>
            <CrownButton quiet onClick={()=>setConfirmTradeCancel(null)}>Manter viagens</CrownButton>
          </div> : <CrownButton quiet disabled={locked} onClick={()=>setConfirmTradeCancel(cancelTrade.id)}>Cancelar viagens na fila</CrownButton>)}
        </div> : <div className={styles.tradePlan}>
          <div role="group" aria-label="Quantidade de viagens" className={styles.tradeChoices}>
            {TRADE_ROUTE_TRIPS.map(trips=><button type="button" key={trips} aria-pressed={tradeTrips===trips}
              onClick={()=>setTradeTrips(trips)}>{trips} {trips===1 ? "viagem" : "viagens"}</button>)}
          </div>
          <span><CrownCost kind="supplies" amount={tradeSpend}/> → <CrownCost kind="gold" amount={tradeReturns}/></span>
          <small>{trade.nextAt>now ? `Disponível em ${crownRemaining(trade.nextAt,now)}` :
            `Primeira volta em ${crownRemaining(now+trade.durationMs,now)}${tradeTrips>1 ?
              ` · última em ${crownRemaining(now+trade.durationMs+(tradeTrips-1)*trade.intervalMs,now)}` : ""}`}</small>
          <CrownButton disabled={locked || trade.nextAt>now || state.resources.supplies<tradeSpend}
            onClick={()=>void act({type:"trade_route",trips:tradeTrips})}>{tradeTrips===1 ? "Enviar caravana" : `Reservar ${tradeTrips} viagens`}</CrownButton>
          {state.resources.supplies<tradeSpend&&<small>Faltam {Math.ceil(tradeSpend-state.resources.supplies)} suprimentos.</small>}
        </div>}
      </details>}
      
      <aside className={styles.realmStatus} data-care={!!needsCare || undefined} aria-label="Estado do reino"><CozyArt src={needsCare?"/icons/status-warning.png":"/icons/status-success.png"} size={26}/><div><strong>{Object.values(computed.cityLife).some(c=>c.contentment<35)?"Crise no reino":needsCare?"Cidades precisam de reparos":"Reino estável"}</strong>{needsCare&&<p>{`${Object.values(computed.cityLife).filter(c=>c.contentment<35).length} cidades em crise · ${state.cities.filter(c=>(c.integrity??100)<100).length} com estruturas danificadas.`}</p>}{needsCare&&<button type="button" className={styles.cityLink} onClick={()=>onCity(needsCare.id)}>Cuidar de {needsCare.name}<ArrowRight size={14}/></button>}</div></aside>

      <div className={styles.tabs} role="tablist" aria-label="Governo">
        <button
          ref={heroTab}
          type="button"
          role="tab"
          aria-label="Heróis"
          id="government-heroes-tab"
          aria-controls="government-heroes"
          aria-selected={tab === "heroes"}
          tabIndex={tab === "heroes" ? 0 : -1}
          onKeyDown={moveTab}
          onClick={() => setTab("heroes")}
        >
          <Users size={16} aria-hidden="true" />
          Heróis<span>{state.heroes.length}/10</span>
        </button>
        <button
          ref={researchTab}
          type="button"
          role="tab"
          aria-label="Pesquisas"
          id="government-research-tab"
          aria-controls="government-research"
          aria-selected={tab === "research"}
          tabIndex={tab === "research" ? 0 : -1}
          onKeyDown={moveTab}
          onClick={() => setTab("research")}
        >
          <BookOpen size={16} aria-hidden="true" />
          Pesquisas{order && <i aria-hidden="true" />}
        </button>
      </div>

      {tab === "heroes" ? (
        <div
          role="tabpanel"
          id="government-heroes"
          aria-labelledby="government-heroes-tab"
        >
          <section aria-label="Heróis da corte">
            <h2 className={styles.courtTitle}>Sua corte</h2>
            <div className={styles.courtMembers}>
              {state.heroes.map((hero, index) => {
                const role = HERO_ROLES.find(entry => entry.id === hero.role)?.name;
                const city = state.cities.find(entry => entry.id === hero.cityId);
                const onMission = state.orders.some(order => order.heroId === hero.id);
                return (
                  <button
                    type="button"
                    className={styles.courtCard}
                    key={hero.id}
                    data-court-slot={index + 1}
                    aria-label={`Gerenciar ${hero.name}`}
                    onClick={() => setMember(hero.id)}
                  >
                    <span className={styles.courtPortrait}>
                      <Image src={heroPortraits[hero.role]} alt="" fill sizes="(max-width: 350px) 44vw, (max-width: 520px) 30vw, 150px" />
                    </span>
                    <span className={styles.courtIdentity}>
                      <strong>{hero.name}</strong>
                      <small>{role}</small>
                      <small className={styles.courtPosting}>{onMission ? "Em missão" : city?.name ?? "Na reserva"}</small>
                    </span>
                  </button>
                );
              })}
              {!full && (
                <button
                  type="button"
                  className={`${styles.courtCard} ${styles.courtVacancy}`}
                  aria-expanded={picker}
                  onClick={() => setPicker(true)}
                >
                  <span className={styles.courtVacancyMark}><UserPlus size={27} aria-hidden="true" /></span>
                  <strong>Contratar herói</strong>
                </button>
              )}
            </div>
          </section>
          {member&&<GovernmentDetail title="Herói da corte" onClose={()=>setMember(null)}>
              {state.heroes.filter(hero=>hero.id===member).map((hero) => {
                const role = HERO_ROLES.find(
                  (entry) => entry.id === hero.role,
                )!;
                const busy = state.orders.find(
                  (entry) => entry.heroId === hero.id,
                );
                return (
                  <article className={styles.hero} key={hero.id}>
                    <div className={styles.heroPortrait}>
                      <Image
                        src={heroPortraits[hero.role]}
                        alt=""
                        fill
                        sizes="72px"
                      />
                    </div>
                    <div className={styles.heroInfo}>
                      <h3>{hero.name}</h3>
                      <span>
                        {role.name}
                        {busy
                          ? " · em conquista"
                          : hero.cityId
                            ? " · designado"
                            : " · na reserva"}
                      </span>
                      <button type="button" className={styles.rosterEffect} aria-label={`Detalhes de ${role.name}`} onClick={()=>{setMember(null);setDetail({kind:"hero",id:hero.role});}}><CozyArt src={heroBadge[hero.role].icon} size={24}/><strong>{heroBadge[hero.role].value}</strong>{heroBadge[hero.role].label}<span>ⓘ</span></button>
                      <select
                        aria-label={`Cidade de ${hero.name}`}
                        value={hero.cityId || ""}
                        disabled={locked || Boolean(busy)}
                        aria-describedby={busy?`hero-availability-${hero.id}`:undefined}
                        onChange={async (event) => {
                          if(await act({
                            type: "assign",
                            heroId: hero.id,
                            cityId: event.target.value || null,
                          }))setMember(null);
                        }}
                      >
                        <option value="" disabled={data.world.persistent && Boolean(hero.cityId)}>Na reserva</option>
                        {state.cities.map((city) => (
                          <option
                            value={city.id}
                            key={city.id}
                            disabled={data.world.persistent && hero.cityId
                              ? hero.cityId !== city.id
                              : Boolean(city.heroId && city.heroId !== hero.id)}
                          >
                            {city.name}
                            {city.heroId && city.heroId !== hero.id
                              ? " · ocupada"
                              : ""}
                          </option>
                        ))}
                      </select>
                      {busy?<p id={`hero-availability-${hero.id}`} className={styles.heroEffect}>Disponível após a conquista · {crownRemaining(busy.arrivesAt,now)}.</p>:hero.cityId&&<button type="button" className={styles.cityLink} aria-label={`Ver cidade de ${hero.name}`} onClick={()=>onCity(hero.cityId!)}>Ver cidade <ArrowRight size={14}/></button>}
                    </div>
                  </article>
                );
              })}
            </GovernmentDetail>}
          {picker&&<section ref={pickerSection} className={styles.inlinePicker} aria-label="Escolher herói">
            <header><h2>Escolher herói</h2><CozyModalBack label="Voltar à corte" back inline onClick={()=>setPicker(false)} /></header>
            {(full || poor) && (
              <div className={styles.fundingNotice}><p id="hire-blocked" className={styles.notice}>
                {full
                  ? "Sua corte está completa: 10 heróis."
                  : `Faltam ${Math.ceil(computed.heroCost - state.resources.gold).toLocaleString("pt-BR")} de ouro para contratar.`}
              </p>{poor&&!full&&!computed.readOnly&&computed.started&&<button type="button" onClick={onResources}>Ver ouro e onde encontrar<ArrowRight size={15}/></button>}</div>
            )}
            <div className={styles.hireGrid}>
              {HERO_ROLES.map((role) => (
                <article className={styles.specialist} key={role.id}>
                  <button type="button" className={styles.specialistArt} aria-label={`Detalhes de ${role.name}`} onClick={()=>setDetail({kind:"hero",id:role.id})}>
                    <Image
                      src={heroPortraits[role.id]}
                      alt=""
                      fill
                      sizes="(max-width: 520px) 42vw, 220px"
                    />
                    <span className={styles.infoMark} aria-hidden="true">i</span>
                    <strong className={styles.portraitTitle}>{role.name}</strong>
                  </button>
                  <div className={styles.specialistBody}>
                    <div className={styles.boon}><CozyArt src={heroBadge[role.id].icon} size={26}/><strong>{heroBadge[role.id].value}</strong><span>{heroBadge[role.id].label}</span></div>
                    <CrownButton
                      disabled={locked || full || poor}
                      aria-label={`Contratar ${role.name}`}
                      aria-describedby={
                        full || poor ? "hire-blocked" : undefined
                      }
                      onClick={()=>{setPicker(false);void act({type:"hire",role:role.id});}}
                    >
                      
                      <CrownCost amount={computed.heroCost} kind="gold" />{heroPoints>0&&<small>+{heroPoints} influência</small>}
                    </CrownButton>
                  </div>
                </article>
              ))}
            </div>

          </section>}
        </div>
      ) : (
        <div
          role="tabpanel"
          id="government-research"
          aria-labelledby="government-research-tab"
        >
          <div className={styles.researchTreasury}>
            <CozyArt src="/icons/building-government.png" size={34}/>
            <strong>Biblioteca</strong>
          </div>
          {order && (
            <div className={styles.activeResearch} role="status">
              <CozySymbol name="time" size={19}/>
              <div>
                <span>Em pesquisa{queuedResearch>0 && ` · ${queuedResearch} na fila`}</span>
                <strong>
                  {
                    RESEARCHES.find((entry) => entry.id === order.research)
                      ?.name
                  }
                </strong>
                <CrownProgress
                  value={now - orderStartsAt(order)}
                  max={order.arrivesAt - orderStartsAt(order)}
                  label="Andamento da pesquisa"
                />
              </div>
              <b>{crownRemaining(order.arrivesAt, now)}</b>
            </div>
          )}
          {data.world.cityBuildings ? <>
            <div className={styles.researchMatrix} aria-label="Nove níveis de pesquisa" role="group">
              {RESEARCH_GRID.map(id=>[1,2,3].map(level=>{
                const completed=state.research[id]>=level;
                const reserved=!completed&&level<=state.research[id]+researchOrders.filter(entry=>entry.research===id).length;
                const label=id==="military"?"Militar":id==="economy"?"Economia":"Exploração";
                return <button type="button" key={`${id}-${level}`} className={styles.researchCell}
                  data-completed={completed||undefined}
                  aria-pressed={researchLevel?.id===id&&researchLevel.level===level}
                  aria-label={`${label} nível ${level}`} aria-description={completed?"Pesquisada":reserved?"Programada":"Disponível para consultar"}
                  onClick={()=>setResearchLevel({id,level})}>
                  <CozyArt src={researchArt[id]} size={42}/>
                  <strong>{label} {level}</strong>
                  {completed?<Check size={14} aria-hidden="true"/>:reserved?<CozySymbol name="time" size={15}/>:null}
                </button>;
              }))}
            </div>
            {researchLevel&&(()=>{
              const {id,level}=researchLevel;
              const research=RESEARCHES.find(entry=>entry.id===id)!;
              const quote=researchQueueQuote(state,id,computed.dayMs,now);
              const barracks=requiredBarracks(data.world,id,level);
              const completed=state.research[id]>=level;
              const reserved=!completed&&level<=quote.level;
              const duration=getCozyResearchDurationMs(state,id,computed.dayMs,level-1);
              const cost=researchCost(state,level-1);
              const reason=level>quote.level+1 ? `Pesquise ou programe o nível ${level-1} primeiro.`
                : researchRequirement(state,data.world,id,level)
                  ?? (quote.full?"Fila de pesquisas cheia.":computed.endsAt!==null&&quote.arrivesAt>computed.endsAt
                    ?"Não termina antes do fim da temporada.":state.resources.gold<cost?"Ouro insuficiente.":null);
              const append=researchOrders.length>0;
              return <section ref={researchDetails} className={styles.researchSelection} aria-label={`${research.name} · nível ${level}`}>
                <header className={styles.researchIdentity}>
                  <h3 tabIndex={-1}>{research.name}</h3>
                  <CozyPresentValue label="Nível" current={state.research[id]}/>
                </header>
                <p>{research.description}</p>
                {barracks>0&&<p className={styles.detailHint}>Requisito: Quartel nível {barracks} em uma cidade.</p>}
                {completed||reserved ? <p role="status">{completed?"Pesquisa concluída.":"Pesquisa em andamento ou na fila."}</p> : <>
                  {reason&&<p className={styles.detailHint} id={`${researchId}-reason`}>{reason}</p>}
                  <CrownButton className={`${craft.action} ${craft.upgradeAction}`} disabled={locked||Boolean(reason)}
                    aria-label={`${append?"Adicionar à fila":"Pesquisar"} - ${level}`}
                    aria-describedby={`${researchId}-quote${reason ? ` ${researchId}-reason` : ""}`}
                    onClick={()=>void act({type:append?"plan_research":"research",research:id,expectedLevel:level-1})}>
                    <span>{append?"Adicionar à fila":"Pesquisar"} - {level}</span>
                    <CrownActionQuote id={`${researchId}-quote`} amount={cost} kind="gold"
                      duration={crownRemaining((append ? quote.startsAt : now)+duration,now)} />
                  </CrownButton>
                </>}
              </section>;
            })()}
          </> : <><div className={styles.discoveryGrid}>
            {researchChoices.map(research=>{
              const level=state.research[research.id],complete=level>=research.maxLevel,active=order?.research===research.id;
              const reserved=researchOrders.filter(entry=>orderQueued(entry)&&entry.research===research.id).length;
              return <button type="button" className={styles.researchTile} data-active={active||undefined} aria-pressed={detailResearch?.id===research.id} key={research.id} aria-label={`Ver pesquisa ${research.name}`} onClick={()=>setDetail({kind:"research",id:research.id})}>
                <span className={styles.researchTileLevel}><b>{level}</b><small>/{research.maxLevel}</small></span>
                <CozyArt src={researchArt[research.id]} size={64}/>
                <strong className={styles.researchName}>{research.name}</strong>
                <span className={styles.researchBoon}><b>{level===0?"0%":`${researchBadge[research.id].perLevel>0?"+":"−"}${Math.abs(researchBadge[research.id].perLevel)*level}%`}</b> {researchBadge[research.id].label}</span>
                <span className={styles.levelSteps} role="img" aria-label={`Nível ${level} de ${research.maxLevel}`}>{Array.from({length:research.maxLevel},(_,i)=><i key={i} data-filled={i<level||undefined}/>)}</span>
                {(complete||active||reserved>0)&&<span className={styles.tileQuote}>{complete?<><Check size={18}/>Máximo</>:active?<><CozySymbol name="time" size={18}/>{crownRemaining(order!.arrivesAt,now)}</>:<span><CozySymbol name="time" size={18}/>{reserved} na fila</span>}</span>}
              </button>;
            })}
          </div>
      {detailResearch&&(()=>{
        const research=detailResearch,level=state.research[research.id];
        const append=showDirectQueue&&researchOrders.length>0;
        const quote=researchQueueQuote(state,research.id,computed.dayMs,now);
        const nextLevel=(append?quote.level:level)+1;
        const cost=append?quote.cost:computed.researchCosts[research.id];
        const duration=append?quote.duration:getCozyResearchDurationMs(state,research.id,computed.dayMs);
        const complete=level>=research.maxLevel,allReserved=nextLevel>research.maxLevel&&!complete;
        const needsGold=state.resources.gold<cost;
        const noTime=computed.endsAt!==null&&(append?quote.arrivesAt:now+duration)>computed.endsAt;
        const reason=allReserved?"Todos os níveis restantes já estão programados.":!append&&order
          ?`Pesquisa em andamento · ${crownRemaining(order.arrivesAt,now)}`
          :append&&quote.full?"Fila de pesquisas cheia.":noTime?"Não termina antes do fim da temporada."
          :needsGold?`Faltam ${Math.ceil(cost-state.resources.gold).toLocaleString("pt-BR")} de ouro.`:null;
        return <section className={styles.researchSelection} aria-label={`Pesquisa selecionada: ${research.name}`}>
          <header className={styles.researchIdentity}>
            <h3>{research.name}</h3>
            <CozyPresentValue label="Nível" current={level}/>
          </header>
          <details className={styles.researchExplanation}><summary>ⓘ Efeito por nível</summary><p>{research.description}</p></details>
          {!complete&&!allReserved&&<CrownButton className={`${craft.action} ${craft.upgradeAction}`}
            disabled={locked||Boolean(reason)} aria-label={append?`Adicionar ${research.name} à fila`:`Pesquisar ${research.name}`}
            aria-describedby={`${researchId}-quote${reason ? ` ${researchId}-reason` : ""}`}
            onClick={()=>void act({type:append?"plan_research":"research",research:research.id})}>
            <span>{append?"Adicionar à fila":"Pesquisar"} - {nextLevel}</span>
            <CrownActionQuote id={`${researchId}-quote`} level={nextLevel} amount={cost} kind="gold"
              duration={crownRemaining(append?quote.arrivesAt:now+duration,now)}/>
          </CrownButton>}
          {complete&&<span className={styles.completed}><Check size={20}/>Nível máximo</span>}
          {reason&&!complete&&<p id={`${researchId}-reason`} className={styles.detailHint}>{reason}</p>}
          {needsGold&&!complete&&!order&&!noTime&&<button type="button" className={styles.cityLink} onClick={()=>{setDetail(null);onResources();}}>Ver tesouro <ArrowRight size={16}/></button>}
        </section>;
      })()}</>}
          {canPlanResearch&&<details className={styles.queueDrawer}><summary><CozySymbol name="time" size={24}/>Fila de pesquisas <b>{queuedResearch}</b></summary><CozyPlans key={detailResearch?.id??initialResearch??"economy"} data={data} act={act} locked={locked} now={now} initialResearch={detailResearch?.id??initialResearch}/></details>}

        </div>
      )}
      {detailHero&&<GovernmentDetail title={detailHero.name} onClose={()=>setDetail(null)}>
        <div className={styles.heroDetailArt}><Image src={heroPortraits[detailHero.id]} alt="" fill sizes="240px"/></div>
        <div className={styles.detailEffect}><CozyArt src={heroBadge[detailHero.id].icon} size={44}/><p>{roleEffect[detailHero.id]}</p></div>
        {data.world.cityBuildings&&<p>{HERO_CITY_SPECIALTIES[detailHero.id]}</p>}
        <p className={styles.detailHint}>O bônus entra em vigor ao designar o herói para uma cidade.</p>
        <CrownButton className={`${craft.action} ${craft.upgradeAction}`} disabled={locked||full||poor}
          aria-label={`Contratar ${detailHero.name}`} aria-describedby={`${researchId}-hero-cost`}
          onClick={()=>{setDetail(null);setPicker(false);void act({type:"hire",role:detailHero.id});}}>
          <span>Contratar</span><CrownActionQuote id={`${researchId}-hero-cost`} amount={computed.heroCost} kind="gold"/>
        </CrownButton>
        {(full||poor)&&<p className={styles.detailHint}>{full?"Corte completa · 10/10":`Faltam ${Math.ceil(computed.heroCost-state.resources.gold).toLocaleString("pt-BR")} de ouro.`}</p>}
      </GovernmentDetail>}

    </CrownPanel>
  );
}
