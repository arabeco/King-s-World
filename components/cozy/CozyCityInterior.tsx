"use client";



import {cityDecisionStory,cityDecisionWeight} from "@/lib/cozy/decision-presentation";
import type {CityLifeView,CityOutcome} from "@/lib/cozy/city-life";
import {cityNotice,isNewNotice} from "@/lib/cozy/notices";
import {cityTerritoryCells} from "@/lib/cozy/city-territory";
import CozySymbol from "./CozySymbol";
import { CrownActionQuote } from "./CozyCrownUI";
import CozyModalBack from "./CozyModalBack";
import {cityUpgradeReadout} from "@/lib/cozy/upgrade-preview";
import CozyPresentValue from "./CozyPresentValue";
import {cityWorkQuote} from "@/lib/cozy/city-works";
import DecisionEffects,{resourceEffects,type DecisionEffect} from "./DecisionEffects";
import CozyPlans from './CozyPlans';
import { orderExpectedLevel, orderQueued, orderStartsAt } from "@/lib/cozy/order-presentation";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Hammer,
  Pencil,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  HERO_ROLES, HERO_CITY_SPECIALTIES,
  cityBuiltLevels, cityReadyForMonument, cityStructureLimit, cityStructures,
  CITY_TYPES, getCityAppearance,
  getCityInfrastructure,
  planningCapacity,
} from "@/lib/cozy/catalog";
import type { CozyPayload, CozySector } from "@/lib/cozy/types";
import type { CozyRoyalOrder } from "@/lib/cozy/royal-orders";
import type { CozyCommand } from "./useCozyWorld";
import CozyArt from "./CozyArt";
import { cityBuildingArt } from "./cozy-building-art";
import CozyMapArt from "./CozyMapArt";
import styles from "./cozy-interior.module.css";
import craft from "./cozy-craft.module.css";
import {CozyNovelty,useNoticeVisible} from "./CozyNovelty";
import {heroPortraits} from "./cozy-portraits";

export type CozyCityEntry = "sectors" | "decisions" | CozySector;
type Props = {
  data: CozyPayload;
  act: (action: CozyCommand) => Promise<boolean>;
  locked: boolean;
  now: number;
  cityId: string;
  initialEntry?: CozyCityEntry;
  feedback?: ReactNode;
  onBack?: () => void;
  confirmedAction?: CozyCommand;
  isWorkPending: (cityId: string, sector: CozySector) => boolean;
  onGovernment: () => void;
};
const art: Record<CozySector, string> = {
  administration: "/buildings/palacio.png",
  economy: "/buildings/fazenda.png",
  society: "/buildings/habitacao.png",
  recruitment: "/buildings/quartel.png",
  defense: "/images/cozy-interface/torre.webp",
};
const number = (value: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
    Math.floor(value),
  );

function cityOutcomeEffects(outcome: CityOutcome, life: CityLifeView): DecisionEffect[] {
  const satisfaction = Math.max(-life.contentment, Math.min(100-life.contentment,outcome.contentment));
  const repair = Math.min(outcome.integrityRestore ?? 0, 100-life.integrity);
  return [
    ...resourceEffects({...outcome.rewards,materials:(outcome.rewards?.materials??0)+(outcome.materialsReward??0)}),
    ...(satisfaction ? [{key:"trust",label:"Satisfação nesta cidade",icon:"/icons/influence-society.png",value:`${satisfaction>0?"+":""}${number(satisfaction)}`,negative:satisfaction<0}] : []),
    ...(outcome.loyalty ? [{key:"loyalty",label:"Lealdade da cidade",icon:"/icons/influence-legacy.png",value:`${outcome.loyalty>0?"+":""}${outcome.loyalty}`,negative:outcome.loyalty<0}] : []),
    ...(repair > 0 ? [{key:"repair",label:"Integridade das estruturas",icon:"/icons/building-wall.png",value:`+${number(repair)}%`}] : []),
    ...(outcome.productionBonus ? [{key:"production",label:"Eficiência-base por 2 dias de jogo",icon:"/icons/building-production.png",value:`+${outcome.productionBonus}%`}] : []),
  ];
}
const remaining = (at: number, now: number) => {
  const minutes = Math.max(0, Math.ceil((at - now) / 60_000));
  if (!minutes) return "Concluindo…";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24
    ? `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`
    : `${Math.floor(hours / 24)} d ${hours % 24} h`;
};

function SectorSheet({
  title,
  children,
  onClose,
  tone,
  closeLabel = "Fechar setor",
}: {
  tone?: CozySector;
  closeLabel?: string;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    if (tone) {
      page.current?.scrollIntoView({ block: "start", behavior: "instant" });
      page.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
      return;
    }
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      requestAnimationFrame(() => {
        if (
          trigger instanceof HTMLElement &&
          trigger.isConnected &&
          !document.querySelector("dialog[open]")
        )
          trigger.focus({ preventScroll: true });
      });
    };
  }, [tone]);
  if (tone) return (
    <section ref={page} className={`${styles.workshop} ${craft.workshop}`} data-city-workspace data-sector={tone} aria-label={title}>
      <CozyModalBack label={closeLabel} onClick={onClose} back inline />
      {children}
    </section>
  );
  return (
    <dialog
      ref={ref}
      className={`${styles.sheet} kw-floating-modal`}
      data-sector={tone}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <CozyModalBack label={closeLabel} onClick={onClose} back />
      <div className="kw-modal-pane">
        <header className={styles.sheetHeader}><span>{title}</span></header>
        <div className={styles.sheetBody}>{children}</div>
      </div>
    </dialog>
  );
}

export default function CozyCityInterior({
  data,
  act,
  locked,
  now,
  cityId,
  initialEntry = "sectors",
  feedback,
  onBack,
  confirmedAction,
  isWorkPending,
  onGovernment,
}: Props) {
  const [localPick,setLocalPick]=useState<{decisionId:string;optionId:string}|null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [royalPick,setRoyalPick]=useState<CozyRoyalOrder | null>(null);
  const [tab, setTab] = useState<"sectors" | "decisions">(initialEntry === "decisions" ? "decisions" : "sectors");
  const [selected, setSelected] = useState<CozySector | null>(initialEntry === "sectors" || initialEntry === "decisions" ? null : initialEntry);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [typeOpen,setTypeOpen]=useState(false);
  const [candidate,setCandidate]=useState<keyof typeof CITY_TYPES|null>(null);
  const [heroPicker,setHeroPicker]=useState(false);
  const [chosenHero, setChosenHero] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const interior = useRef<HTMLDivElement>(null);
  const lastSector = useRef(selected);
  const id = useId();
  useEffect(() => {
    const previous = lastSector.current;
    lastSector.current = selected;
    if (selected || !previous) return;
    const target = tab === "sectors" ? interior.current?.querySelector<HTMLButtonElement>(`button[data-sector="${previous}"]`) : tabRefs.current[1];
    target?.focus({ preventScroll: true });
  }, [selected, tab]);
  useEffect(() => {
    if (renaming) nameInput.current?.focus({ preventScroll: true });
  }, [renaming]);
  const { state, computed } = data;
  const life = computed.cityLife[cityId];
  const cityEvents = new Set<string>(life?.royalEvents?.map(event=>event.name));
  if (life?.event) cityEvents.add(life.event);
  if (data.world.cityBuildings && computed.playerThreats?.some(attack=>attack.cityId===cityId)) cityEvents.add("Ataque a caminho");
  const royalQuote = life?.royalOrders?.find(quote=>quote.id===royalPick);
  const author = life?.decision?.author;
  const noticeId = data.world.persistent && life?.decision ? cityNotice(life.decision.id) : undefined;
  const unseen = Boolean(noticeId && isNewNotice(state,noticeId));
  const noticeRef = useNoticeVisible(unseen && tab==="decisions" && !selected && !heroPicker && !typeOpen && !renaming ? noticeId : undefined,act);
  const city = state.cities.find((entry) => entry.id === cityId);
  if (!city) return <p>Escolha outra cidade do seu reino.</p>;
  const decisionAction = confirmedAction?.type === "city_decision" && confirmedAction.cityId === cityId ? confirmedAction : undefined;
  const resolvedDecision = decisionAction && state.reports.find(report => report.cityDecision
    ? report.cityDecision.id === decisionAction.decisionId && report.cityDecision.optionId === decisionAction.optionId
    : report.kind === "council" && report.title === `${city.name}: decisão concluída` &&
      (!report.location || report.location.q === city.q && report.location.r === city.r));
  const receiptAuthor = resolvedDecision?.decisionAuthor;
  const setback = resolvedDecision?.cityDecision?.succeeded === false;
  async function confirmLocalDecision(decisionId: string, optionId: string) {
    setSavingDecision(true);
    try { await act({type:"city_decision", cityId, decisionId, optionId}); }
    finally { setSavingDecision(false); }
  }

  const benefits={neutral:"Sem especialização",metropole:"+5% de materiais nesta cidade",celeiro:"+5% de suprimentos nesta cidade",
    bastiao:city.cityBuildings?"+5% à defesa do Quartel":"+5% à força das muralhas desta cidade",
    posto_avancado:"+10 vagas no exército do reino"};
  const territory=cityTerritoryCells(state,data.shared,city.id);
  const infrastructure = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(computed.influenceDetails.cities[city.id] ?? getCityInfrastructure(city));
  const hero = state.heroes.find((entry) => entry.id === city.heroId);
  const cityOrders = state.orders.filter(entry => entry.kind === "upgrade" && entry.cityId === city.id)
    .sort((a, b) => a.arrivesAt - b.arrivesAt);
  const order = cityOrders.find(entry => !orderQueued(entry));
  const waiting = cityOrders.filter(orderQueued);
  const allowsPlans = data.world.mode === "express" || data.world.economyVersion === 3;
  const addToQueue = allowsPlans && cityOrders.length > 0;
  const structures = cityStructures(city);
  const maxLevel = cityStructureLimit(city);
  const monumentReady = cityReadyForMonument(city);
  const rulerGoverns = Boolean(data.world.foundingOnboarding && city.cityBuildings && city.capital);
  const structureName = city.cityBuildings ? "edifício" : "setor";
  const structureArt = (key: CozySector) => city.cityBuildings ? cityBuildingArt[key] : art[key];
  const appearance = getCityAppearance(city);
  const freeHeroes = state.heroes.filter(
    (entry) =>
      !entry.cityId && !state.orders.some((item) => item.heroId === entry.id),
  );
  const nextHero =
    freeHeroes.find((entry) => entry.id === chosenHero) || freeHeroes[0];
  const swapHeroes = data.world.persistent && hero && !freeHeroes.length ? state.heroes.filter(
    entry => entry.cityId && entry.cityId!==city.id && !state.orders.some(item => item.heroId===entry.id),
  ) : [];
  const swapHero = swapHeroes.find(entry => entry.id===chosenHero) ?? swapHeroes[0];
  const swapCity = state.cities.find(entry => entry.id===swapHero?.cityId);
  const lockReason = computed.readOnly
    ? "A temporada terminou."
    : !computed.started
      ? "As ações ficam disponíveis ao iniciar a temporada."
      : locked
        ? "Aguarde a confirmação da ação."
        : "";
  const startsAt = addToQueue ? Math.max(now, ...cityOrders.map(entry => entry.arrivesAt)) : now;
  const queueFull = addToQueue && waiting.length >= planningCapacity(state);
  const upgradeQuote = (key: CozySector) => {
    const level = city.sectors[key] + (addToQueue ? cityOrders.filter(entry => entry.sector === key).length : 0);
    const { materials: cost, duration } = level < maxLevel
      ? cityWorkQuote(state, city, key, level, computed.dayMs) : { materials: 0, duration: 0 };
    const reason = lockReason || (
      level >= maxLevel ? city.sectors[key] >= maxLevel ? "Nível máximo." : `O nível ${maxLevel} já está previsto.`
      : queueFull ? "Fila cheia."
      : order && !allowsPlans ? order.sector === key ? `Em evolução · ${remaining(order.arrivesAt, now)}`
        : "Conclua a obra atual desta cidade para iniciar outra."
      : computed.endsAt !== null && startsAt + duration > computed.endsAt ? "Não há tempo para concluir antes do fim da temporada."
      : state.resources.materials < cost ? `Faltam ${number(Math.ceil(cost - state.resources.materials))} materiais.` : ""
    );
    return { level, cost, arrivesAt: startsAt + duration, reason };
  };
  const sector = structures.find((entry) => entry.id === selected);
  const isEconomy = selected === "economy";
  const detailQuote = selected ? upgradeQuote(selected) : null;
  const preview = selected && detailQuote ? cityUpgradeReadout(data, cityId, selected, detailQuote.level) : null;
  const workProgress = order
    ? Math.max(0, Math.min(1, (now - orderStartsAt(order)) / Math.max(1, order.arrivesAt - orderStartsAt(order)))) * 100
    : 0;
  const sectorBenefit = (key: CozySector) => {
    if (!life) return null;
    if (city.cityBuildings) {
      if (key === "administration") return <span>{rulerGoverns ? "Bônus do soberano" : "Especialidade do herói"}</span>;
      if (key === "economy") return <><CozySymbol name="materials" size={21}/><b>{number(life.production.materials)}</b><span>materiais/dia</span></>;
      if (key === "defense") return <><b>{number(life.loyalty ?? 0)}%</b><span>lealdade</span></>;
    }
    if (key === 'administration') return <><CozySymbol name="materials" size={21}/><b>+{number(life.administrationMaterials)}</b><span>/dia por nível</span></>;
    if (key === 'economy') return <><CozySymbol name="materials" size={21}/><b>{number(life.production.materials)}</b><CozySymbol name="supplies" size={21}/><b>{number(life.production.supplies)}</b><span>/dia</span></>;
    if (key === 'society') return <><CozyArt src="/icons/influence-society.png" size={21}/><b>{number(life.contentment)}%</b><span>{life.status}</span></>;
    if (key === 'recruitment') return <><CozyArt src="/icons/building-barracks.png" size={21}/><b>+{number(life.recruitmentCapacity)}</b><span>vagas · +30 / nível</span></>;
    return <><CozyArt src="/icons/building-wall.png" size={21}/><b>{number(life.fortification)}</b><span>defesa · {life.integrity}% íntegra</span></>;
  };
  const heroRole = hero
    ? HERO_ROLES.find((entry) => entry.id === hero.role)
    : null;

  const monument = (
    <article className={`${styles.decisionCard} ${styles.wonderCard}`}>
            <div className={styles.decisionHeading}>
              <CozyArt src="/buildings/maravilha.png" size={64} />
              <div>
                <h3>{city.cityBuildings ? "Monumento" : "Maravilha"}</h3>
                <p>
                  {city.wonder
                    ? "Um marco na história da sua cidade."
                    : !monumentReady
                      ? "Disponível com os cinco setores no nível 10."
                      : "Celebre o auge da sua cidade."}
                </p>
              </div>
            </div>
            {city.wonder ? (
              <span className={styles.complete}>
                <CheckCircle2 size={16} />
                Construída
              </span>
            ) : (
              monumentReady && (
                <>
                  {computed.influenceDetails.conquests.wonders>=2&&<p className={styles.notice}>A parcela de Conquistas por Maravilhas está completa. Esta obra não acrescenta pontos nessa parcela.</p>}
                  <div className={styles.wonderAction}>
                    <button
                      type="button"
                      className={`${styles.primary} ${craft.action} ${craft.upgradeAction}`}
                      aria-label="Construir"
                      aria-describedby={`${id}-monument-quote`}
                      disabled={
                        locked ||
                        state.resources.materials < computed.wonderCost
                      }
                      onClick={() =>
                        void act({ type: "wonder", cityId: city.id })
                      }
                    >
                      <span>Construir</span>
                      <CrownActionQuote amount={computed.wonderCost} id={`${id}-monument-quote`}/>
                    </button>
                  </div>
                  {state.resources.materials < computed.wonderCost && (
                    <p className={styles.notice}>
                      Faltam{" "}
                      {number(
                        Math.ceil(
                          computed.wonderCost - state.resources.materials,
                        ),
                      )}{" "}
                      materiais.
                    </p>
                  )}
                </>
              )
            )}
          </article>
  );

  return (
    <div className={styles.interior} ref={interior}>
      <div hidden={Boolean(selected)}>
      <header className={styles.cityHeader} data-from-panorama={Boolean(onBack) || undefined}>
        {onBack && <CozyModalBack label="Voltar para o Reino" onClick={onBack} back inline />}
        <div className={styles.identity}>
          <h2>{city.name}</h2><button type="button" className={styles.editIdentity} aria-label="Editar cidade" onClick={()=>{setName(city.name);setRenaming(true);}}><Pencil size={17}/></button>
          {data.world.persistent&&!rulerGoverns&&<button type="button" className={styles.cityHero} aria-label="Gerenciar herói da cidade" title={hero?.name}
            onClick={()=>{setSelected(null);setTab("decisions");setHeroPicker(true);}}>
            {hero?<CozyArt src={heroPortraits[hero.role]} size={30}/>:<Plus size={18}/>}
          </button>}
          {city.capital
            ? city.name.trim().toLocaleLowerCase("pt-BR") !== "capital" && <small className={styles.capitalBadge}>Capital</small>
            : <button type="button" className={styles.typeBadge} onClick={()=>{setCandidate(null);setTypeOpen(true);}}>
              {city.cityClass&&city.cityClass!=="neutral"?`${CITY_TYPES[city.cityClass]} · fixo`:"Escolher tipo ▾"}
            </button>}
        </div>
        <div className={styles.infraScore}>
          {city.cityBuildings && <strong aria-label={`Nível da cidade: ${cityBuiltLevels(city)} de ${maxLevel * structures.length}`}>
            <small>Nível </small>{cityBuiltLevels(city)}<small>/{maxLevel * structures.length}</small>
          </strong>}
          <span className={styles.infraCaption} aria-label={`Influência desta cidade: ${infrastructure} pontos`}>
            {infrastructure} influência
          </span>
          {!city.cityBuildings && <small aria-label={`Território desta cidade: ${territory.length} hexágonos`}>{territory.length} hex</small>}
        </div>
        
      </header>
      {data.world.combatMode==='competitive'&&state.capitalSelectionPending&&!state.defeat&&<div className={styles.construction} aria-label="Escolha da nova capital"><strong>{city.capital?'Capital provisória':city.name}</strong><button type="button" className={styles.primary} disabled={Boolean(lockReason)||(city.integrity??100)<=0} onClick={()=>void act({type:'capital_choose',cityId:city.id})}>Confirmar como capital</button></div>}
      {renaming&&<SectorSheet title="Identidade da cidade" onClose={()=>setRenaming(false)}>
        {!city.renamedBy?.includes(state.playerId)?              <form
                className={styles.renameForm}
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (await act({ type: "rename_city", cityId: city.id, name }))
                    setRenaming(false);
                }}
              >
                <label htmlFor={`${id}-name`}>Nome da cidade</label>
                <input
                  ref={nameInput}
                  id={`${id}-name`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={32}
                  required
                  disabled={locked}
                />
                <div>
                  <button
                    type="button"
                    className={styles.textButton}
                    disabled={locked}
                    onClick={() => setRenaming(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={styles.primary}
                    disabled={locked || name.trim().length<2 || name.trim()===city.name}
                  >
                    <Check size={15} />
                    Salvar nome
                  </button>
                </div>
              </form>:<p>Nome escolhido · {city.name}</p>}
        <button type="button" className={styles.typeOption} disabled={city.capital} onClick={()=>{setRenaming(false);setCandidate(null);setTypeOpen(true);}}><strong>{city.capital?"Capital":city.cityClass&&city.cityClass!=="neutral"?CITY_TYPES[city.cityClass]:"Escolher tipo"}</strong><small>{city.capital?"Sede do reino":benefits[city.cityClass??"neutral"]}</small></button>
      </SectorSheet>}
      {typeOpen&&<SectorSheet title={candidate?"Confirmar tipo":"Tipo de aldeia"} onClose={()=>setTypeOpen(false)}>
        {city.cityClass&&city.cityClass!=="neutral"?<p>{CITY_TYPES[city.cityClass]} · {benefits[city.cityClass]}</p>:candidate?<><h3>{CITY_TYPES[candidate]}</h3><p>{benefits[candidate]}</p><p>A escolha é permanente, inclusive após uma conquista.</p><button className={styles.primary} disabled={Boolean(lockReason)} onClick={async()=>{if(await act({type:"city_class",cityId:city.id,cityClass:candidate}))setTypeOpen(false);}}>Confirmar {CITY_TYPES[candidate]}</button></>:Object.entries(CITY_TYPES).filter(([k])=>k!=="neutral").map(([k,label])=><button key={k} className={styles.typeOption} onClick={()=>setCandidate(k as keyof typeof CITY_TYPES)}><strong>{label}</strong><small>{benefits[k as keyof typeof CITY_TYPES]}</small></button>)}
      </SectorSheet>}
      <div className={styles.tabs} role="tablist" aria-label="Áreas da cidade">
        {(
          [
            ["sectors", city.cityBuildings ? "Edifícios" : "Setores"],
            ["decisions", "Decisões"],
          ] as const
        ).map(([value, label], index) => (
          <button
            key={value}
            type="button"
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            role="tab"
            aria-label={label}
            aria-description={value==="decisions" && (unseen || life?.decision || life?.attention?.length) ? "Há situações para acompanhar" :
              value==="sectors" && city.cityBuildings && monumentReady ? "Monumento disponível" : undefined}
            id={`${id}-${value}`}
            aria-controls={`${id}-${value}-panel`}
            aria-selected={tab === value}
            tabIndex={tab === value ? 0 : -1}
            onClick={() => setTab(value)}
            onKeyDown={(event) => {
              if (
                !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
              )
                return;
              event.preventDefault();
              const next =
                event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
              setTab(next === 0 ? "sectors" : "decisions");
              tabRefs.current[next]?.focus();
            }}
          >
            {label}
            {value==="decisions"&&(unseen || Boolean(life?.decision) || Boolean(life?.attention?.length))&&<> <CozyNovelty/></>}
          </button>
        ))}
      </div>
      {tab === "sectors" ? (
        <section
          role="tabpanel"
          id={`${id}-sectors-panel`}
          aria-labelledby={`${id}-sectors`}
        >
          {order&&!data.world.foundingOnboarding&&!computed.readOnly&&<aside className={styles.construction} aria-label="Obra em andamento"><CozyMapArt name={appearance.stage===1?"cityConstructionStage1":appearance.stage===2?"cityConstructionStage2":"cityConstructionStage3"} size={78}/><div><small>Obra em andamento</small><strong>{structures.find(s=>s.id===order.sector)?.name??'Melhoria da cidade'}</strong><span><CozySymbol name="time" size={18}/>{remaining(order.arrivesAt,now)}</span></div><button type="button" onClick={()=>order.sector&&setSelected(order.sector)} aria-label="Ver detalhes da obra"><ChevronRight size={19}/></button></aside>}
          <div className={`${styles.sectors} ${styles.townscape}`} data-city-buildings={city.cityBuildings || undefined}>
            {structures.map((item) => {
              const active = order?.sector === item.id ? order : undefined;
              const position = waiting.findIndex(entry => entry.sector === item.id);
              const job = active ?? waiting[position];
              const target = job ? orderExpectedLevel(job, city.sectors[item.id]) + 1 : 0;
              const later = waiting.filter(entry => entry.sector === item.id).length - (active ? 0 : 1);
              const quote = upgradeQuote(item.id);
              const quoteId = `${id}-quick-upgrade-${item.id}`;
              const waitingForConfirmation = isWorkPending(city.id, item.id);
              return (
              <div key={item.id} className={styles.sectorTile}>
                <button
                  type="button"
                  className={styles.sectorCard}
                  data-sector={item.id}
                  data-upgrading={order?.sector === item.id || undefined}
                  onClick={() => setSelected(item.id)}
                  aria-label={`Ver ${structureName} ${item.name}`}
                  aria-describedby={`${id}-level-${item.id}${job ? ` ${id}-work-${item.id}` : ""}`}
                >
                  <span className={styles.sectorImage}>
                    <CozyArt src={structureArt(item.id)} size={100} />
                  </span>
                  <span
                    className={styles.level}
                    id={`${id}-level-${item.id}`}
                    role="img"
                    data-sector-level={city.sectors[item.id]}
                    aria-label={`Nível ${city.sectors[item.id]} de ${maxLevel}`}
                  >
                    <span>{city.sectors[item.id]}</span>
                  </span>
                  <span className={styles.sectorCopy}>
                    <strong>{item.name}</strong>
                    <small className={styles.sectorMetric}>{sectorBenefit(item.id)}</small>
                    {job ? (
                      <span className={styles.cardFoot} id={`${id}-work-${item.id}`}>
                        <span>{active ? `Obra · ${target}` : `Na fila · ${target}`}</span>
                        {later > 0 && <span>+{later} na fila</span>}
                      </span>
                    ) : <span className={styles.sectorProgress} aria-hidden="true">{Array.from({length:maxLevel},(_,i)=><i key={i} data-filled={i<city.sectors[item.id]||undefined}/>)}</span>}
                  </span>
                </button>
                {(!computed.readOnly && computed.started) && (quote.level < maxLevel ? <>
                  <button type="button" className={styles.quickUpgrade} data-command-feedback
                    aria-label={addToQueue ? `Agendar ${item.name}` : `Evoluir ${item.name}`}
                    aria-describedby={`${quoteId}${quote.reason ? ` ${quoteId}-reason` : ""}`}
                    disabled={Boolean(quote.reason) || waitingForConfirmation}
                    onClick={() => void act({type:addToQueue ? "plan_upgrade" : "upgrade", cityId, sector:item.id, expectedLevel:quote.level})}>
                    <span>{waitingForConfirmation ? "Confirmando…" : `${addToQueue ? "Agendar" : "Evoluir"} · ${quote.level + 1}`}</span>
                    <CrownActionQuote id={quoteId} amount={quote.cost} duration={remaining(quote.arrivesAt, now)} />
                  </button>
                  {quote.reason && <span className={styles.quickReason} id={`${quoteId}-reason`}>{quote.reason}</span>}
                </> : <small className={styles.quickStatus}>{city.sectors[item.id] >= maxLevel ? "Nível máximo" : "Último nível reservado"}</small>)}
              </div>
            );})}
          </div>
          {city.cityBuildings && (city.wonder || monumentReady) && monument}
        </section>
      ) : (
        <section
          role="tabpanel"
          id={`${id}-decisions-panel`}
          aria-labelledby={`${id}-decisions`}
          className={styles.decisions}
        >
          {life?.loyalty !== undefined && <div className={styles.cityWellbeing}>
            <label>Satisfação <strong>{number(life.contentment)}%</strong><meter aria-label="Satisfação da cidade" min={0} max={100} value={life.contentment} /></label>
            <label>Lealdade <strong>{number(life.loyalty)}%</strong><meter aria-label="Lealdade da cidade" min={0} max={100} value={life.loyalty} /></label>
          </div>}
          {cityEvents.size > 0 && <p className={styles.cityEvents} aria-label="Acontecimentos da cidade">
            {[...cityEvents].map((event,index)=><span key={event}>{index>0&&<span aria-hidden="true"> · </span>}<span>{event}</span></span>)}
          </p>}
          {lockReason && <p className={styles.notice}>{lockReason}</p>}
          {life&&life.contentment<60&&<aside className={styles.crisisNotice} role="status"><strong>{life.status} · satisfação {number(life.contentment)}%</strong><p>{life.daysToRupture!==null?`Recupere a satisfação para pelo menos 35%. Se a crise continuar por mais ${life.daysToRupture} dias de jogo, esta cidade pode se separar.`:"A confiança no governo precisa de atenção. As decisões locais ajudam a recuperar a cidade."}</p></aside>}
          {life&&life.integrity<100&&<aside className={styles.crisisNotice}><strong>Integridade das estruturas: {life.integrity}%</strong><p>Produção e defesa estão reduzidas. {data.world.persistent ? '' : city.capital?"A capital permanece no reino, mesmo após uma derrota.":"Novos ataques podem causar a perda desta colônia."} Os reparos preservam os níveis que você construiu.</p></aside>}

          {life&&<article className={styles.decisionCard} aria-label="Decisão local da cidade">
            <div className={styles.localScene} data-quiet={!life.decision || undefined} data-sector={life.decision?.sector??'society'}
              data-scene={life.decision?.id.split(":").at(-1)} ref={noticeRef}>
              <span className={styles.localDay}>{life.decision?`Dia de jogo ${life.decision.day??computed.day} · Na cidade`:computed.readOnly?"Memórias da cidade":!computed.started?"Aguardando a abertura":"Por hoje, tudo cuidado"}</span>
              {city.cityBuildings&&life.decision&&<span className={styles.localDay}>Peso {cityDecisionWeight(life.decision.id)}</span>}
              <h3>{life.decision?.title??(computed.readOnly?"Histórico da cidade":!computed.started?"Um novo começo":"Decisão registrada")}</h3>
            </div>
            {author&&<div className={styles.localAuthor}><CozyArt src={heroPortraits[author.role]} size={36}/><span><strong>{author.name}</strong><small>{city.name}</small></span></div>}
            {rulerGoverns&&state.king?.alive&&<div className={styles.localAuthor}>
              <CozyArt src="/icons/nav-empire.png" size={36}/><span><strong>{state.king.nickname}</strong><small>Governa a capital</small></span>
            </div>}
            {life.decision&&<p className={styles.localStory}>{cityDecisionStory(life.decision.id)}</p>}
            {life.decision?.options.map(option=>{
              const affordable=Object.entries(option.cost).every(([resource,cost])=>state.resources[resource as keyof typeof state.resources]>=cost!);
              const cost=resourceEffects(option.cost,true);
              const effects=cityOutcomeEffects(option,life);
              const failure=option.chance ? cityOutcomeEffects(option.chance.failure,life) : [];
              const chosen=localPick?.decisionId===life.decision?.id&&localPick.optionId===option.id;
              return <div key={option.id} className={styles.localChoiceFrame} data-selected={chosen||undefined}>
            <button className={styles.localChoice} disabled={Boolean(lockReason)||!affordable} onClick={()=>state.progression?.balance?.unifiedRules?setLocalPick({decisionId:life.decision!.id,optionId:option.id}):void act({type:"city_decision",cityId:city.id,decisionId:life.decision!.id,optionId:option.id})} aria-pressed={state.progression?.balance?.unifiedRules?localPick?.decisionId===life.decision?.id&&localPick.optionId===option.id:undefined} aria-label={`${state.progression?.balance?.unifiedRules?'Escolher':'Decidir'}: ${option.label}`}>
              <strong>{option.label}</strong>

              {!affordable&&<small>Recursos insuficientes.</small>}
            </button>
            {option.chance ? <div className={styles.localRisk}>
              <strong>{option.chance.successPercent}% de sucesso</strong>
              {cost.length>0&&<div><span>Custo em qualquer resultado</span><DecisionEffects label="Custo da decisão com risco" items={cost}/></div>}
              <div><span>Se der certo</span>{effects.length>0 ? <DecisionEffects label="Se a decisão local der certo" items={effects}/> : <small>Sem efeito adicional.</small>}</div>
              <div><span>Se falhar</span>{failure.length>0 ? <DecisionEffects label="Se a decisão local falhar" items={failure}/> : <small>Sem efeito adicional.</small>}</div>
            </div> : <DecisionEffects flow label="Efeitos da decisão local" items={[...cost,...effects]}/>}
            {state.progression?.balance?.unifiedRules&&chosen&&localPick&&<button type="button"
              className={`${styles.localConfirm} ${craft.action}`} disabled={Boolean(lockReason)||!affordable}
              onClick={()=>void confirmLocalDecision(localPick.decisionId, option.id)}>
              <Check size={18}/>Confirmar decisão
            </button>}
</div>;})}
            {savingDecision && !life.decision && !resolvedDecision && <p className={styles.localStory} role="status">Registrando decisão…</p>}
            {resolvedDecision && !life.decision && <aside className={styles.localReceipt} data-setback={setback || undefined} role="status" aria-label="Resultado da decisão local">
              {setback ? <Hammer size={20} aria-hidden="true" /> : <CheckCircle2 size={20} aria-hidden="true" />}
              <div>
                <strong>{resolvedDecision.cityDecision ? setback ? "O plano falhou" : "O plano deu certo" : "Decisão concluída"}</strong>
                {receiptAuthor && receiptAuthor.kind !== "counselor" && <small>{receiptAuthor.name}</small>}
                <p>{resolvedDecision.body}</p>
              </div>
            </aside>}
            {life.effectEndsAt&&<p className={styles.description}>Produção com {life.efficiency}% de eficiência · {remaining(life.effectEndsAt,now)} restantes.</p>}
          </article>}
          {life?.royalOrders && !computed.readOnly && <details className={styles.royalOrders}>
            <summary>Ordens do rei</summary>
            <div className={styles.royalOrderChoices} role="group" aria-label="Escolher ordem do rei">
              {life.royalOrders.map(quote=><button type="button" key={quote.id} aria-pressed={royalPick===quote.id}
                onClick={()=>setRoyalPick(quote.id)}>
                <strong>{quote.name}</strong>
                {quote.readyAt!==null && quote.readyAt>now && <small>Em {remaining(quote.readyAt,now)}</small>}
              </button>)}
            </div>
            {royalQuote && <div className={styles.royalOrderPreview}>
              <p>{royalQuote.description}</p>
              <DecisionEffects label="Custos e efeitos da ordem" items={[
                ...resourceEffects(royalQuote.cost,true),
                ...(royalQuote.satisfaction?[{key:"satisfaction",label:"Satisfação",icon:"/icons/influence-society.png",value:`+${royalQuote.satisfaction}`}]:[]),
                ...(royalQuote.loyalty?[{key:"loyalty",label:"Lealdade",icon:"/icons/influence-legacy.png",value:`+${royalQuote.loyalty}`}]:[]),
              ]}/>
              <button type="button" className={styles.primary}
                disabled={Boolean(lockReason)||!state.king?.profileId||!state.king.alive||(royalQuote.readyAt??0)>now||
                  Object.entries(royalQuote.cost).some(([resource,cost])=>state.resources[resource as keyof typeof state.resources]<cost)}
                onClick={async()=>{if(await act({type:"city_royal_order",cityId,order:royalQuote.id}))setRoyalPick(null);}}>
                Confirmar ordem
              </button>
            </div>}
          </details>}
          {(!city.renamedBy?.includes(state.playerId)||(!city.capital&&(!city.cityClass||city.cityClass==="neutral")))&&<div className={styles.firstChoices}>
            {!city.renamedBy?.includes(state.playerId)&&<button type="button" onClick={()=>{setName(city.name);setRenaming(true);}}><Pencil size={20}/><span>Dar um nome à cidade</span><ArrowRight size={17}/></button>}
            {!city.capital&&(!city.cityClass||city.cityClass==="neutral")&&<button type="button" onClick={()=>{setCandidate(null);setTypeOpen(true);}}><Sparkles size={20}/><span>Escolher especialização</span><ArrowRight size={17}/></button>}
          </div>}

          {!data.world.persistent&&!rulerGoverns&&<button type="button" className={styles.heroSlot} onClick={()=>setHeroPicker(true)} aria-label="Gerenciar herói da cidade"><CozyArt src="/icons/influence-government.png" size={42}/><span><strong>{hero?.name??"+"}</strong><small>{heroRole?.name??"Designar herói"}</small></span></button>}
          {heroPicker&&          <SectorSheet title="Herói da cidade" onClose={()=>setHeroPicker(false)}> 
            <div className={styles.decisionHeading}>
              <CozyArt src="/icons/influence-government.png" size={42} />
              <div>
                <h3>Herói da cidade</h3>
                <p>
                  {hero
                    ? `${hero.name} · ${heroRole?.name}`
                    : "Escolha um herói para acompanhar a cidade."}
                </p>
              </div>
            </div>
            {heroRole && (
              <p className={styles.description}>{city.cityBuildings ? HERO_CITY_SPECIALTIES[heroRole.id] : heroRole.description}</p>
            )}
            {nextHero ? (
              <>
                <label className={styles.fieldLabel} htmlFor={`${id}-hero`}>
                  {hero ? "Trocar por" : "Herói disponível"}
                </label>
                <select
                  id={`${id}-hero`}
                  aria-label="Herói da cidade"
                  value={nextHero.id}
                  onChange={(event) => setChosenHero(event.target.value)}
                  disabled={locked}
                >
                  {freeHeroes.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name} ·{" "}
                      {HERO_ROLES.find((role) => role.id === entry.role)?.name}
                    </option>
                  ))}
                </select>
                <p className={styles.description}>
                  {
                    HERO_ROLES.find((entry) => entry.id === nextHero.role)
                      ?.description
                  }
                </p>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={locked}
                  onClick={() =>
                    void act({
                      type: "assign",
                      heroId: nextHero.id,
                      cityId: city.id,
                    })
                  }
                >
                  {hero ? "Trocar herói" : "Designar herói"}
                  <ArrowRight size={15} />
                </button>
              </>
            ) : (
              !hero && (
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={onGovernment}
                >
                  Escolher herói no Governo
                  <ArrowRight size={15} />
                </button>
              )
            )}
            {hero && swapHero && swapCity && <>
              <label className={styles.fieldLabel} htmlFor={`${id}-swap-hero`}>Permutar responsáveis</label>
              <select id={`${id}-swap-hero`} value={swapHero.id} disabled={locked}
                onChange={event=>setChosenHero(event.target.value)}>
                {swapHeroes.map(entry=><option value={entry.id} key={entry.id}>{entry.name} · {state.cities.find(other=>other.id===entry.cityId)?.name}</option>)}
              </select>
              <div className={styles.description}>
                <p>{city.name} recebe {swapHero.name} · {HERO_ROLES.find(role=>role.id===swapHero.role)?.description}</p>
                <p>{swapCity.name} recebe {hero.name} · {heroRole?.description}</p>
              </div>
              <button type="button" className={styles.primary} disabled={locked}
                onClick={async()=>{if(await act({type:"assign",heroId:swapHero.id,cityId:city.id}))setHeroPicker(false);}}>Permutar heróis</button>
            </>}
            {hero && !data.world.persistent && (
              <button
                type="button"
                className={styles.textButton}
                disabled={locked}
                onClick={() =>
                  void act({ type: "assign", heroId: hero.id, cityId: null })
                }
              >
                Liberar herói
              </button>
            )}
          </SectorSheet>}

          {!city.cityBuildings && monument}
        </section>
      )}
      </div>
      {sector && selected && detailQuote && (
        <SectorSheet tone={selected} title={sector.name} closeLabel={`Fechar ${structureName}`} onClose={() => setSelected(null)}>
          <div className={craft.scene}>
            <div className={`${styles.upgradeHero} ${craft.hero}`} data-sector={selected}
              data-working={order?.sector === selected || undefined}>
              <div className={`${styles.detailArt} ${craft.art}`}>
                {isEconomy
                  ? <CozyArt src="/images/cozy-interface/forja-de-ferro.webp" size={420} priority />
                  : <CozyArt src={structureArt(selected)} size={148} />}
              </div>
              <div className={`${styles.upgradeIdentity} ${craft.identity}`}>
                <div className={craft.title}>
                  <span className={styles.detailCity}>{city.name}</span>
                  <h3 className={styles.detailTitle} tabIndex={-1}>{sector.name}</h3>
                </div>
                <div className={craft.level}>
                  <CozyPresentValue label="Nível" current={city.sectors[selected]} />
                </div>
              </div>
            </div>
            <div className={`${craft.ledger} ${craft.glass}`}>
              {preview&&<section className={`${styles.upgradePreview} ${craft.metrics}`} aria-label="Prévia da evolução" title="Atributos atuais e estimativa após a obra.">
                {preview.metrics.map(metric=>{
                  const suffix = metric.percent ? "%" : "";
                  return <div key={metric.key}>
                    {metric.key==="materials" ? <CozyArt src="/icons/upgrade-materials.svg" size={26}/>
                      : metric.key==="supplies" ? <CozySymbol name="supplies" size={26}/> : <CozyArt src={metric.icon} size={26}/>}
                    <CozyPresentValue label={metric.label} current={number(metric.before)+suffix}
                      future={metric.after===undefined ? undefined : `→ ${number(metric.after)}${suffix}`} />
                  </div>;
                })}
                <div><CozyArt src="/icons/upgrade-influence.svg" size={26}/>
                  <CozyPresentValue label="Influência total" current={number(preview.influenceBefore)}
                    future={preview.influenceAfter===undefined ? undefined : `→ ${number(preview.influenceAfter)}`} />
                </div>
              </section>}

              {isEconomy && life && <p className={craft.efficiency}>
                Eficiência <strong>{number(life.efficiency)}%</strong>
              </p>}
              <div className={styles.upgradeCommit}>
                {order?.sector === selected && <div className={craft.workStatus}>
                  <span role="status">Obra em andamento</span><span>{remaining(order.arrivesAt,now)}</span>
                  <div className={craft.workProgress} role="progressbar" aria-label="Progresso da obra"
                    aria-valuenow={Math.floor(workProgress)}>
                    <span style={{ width: `${workProgress}%` }} />
                  </div>
                </div>}
                {detailQuote.reason && city.sectors[selected] < maxLevel && <p className={styles.notice} role="status">{detailQuote.reason}</p>}
                {detailQuote.level < maxLevel ? <button type="button" data-command-feedback className={`${styles.primary} ${styles.upgradeButton} ${craft.action} ${craft.upgradeAction}`}
                  aria-label={addToQueue ? `Adicionar ${sector.name} à fila` : `Evoluir ${sector.name}`} disabled={!!detailQuote.reason || isWorkPending(city.id, selected)}
                  aria-describedby={`${id}-upgrade-quote`}
                  onClick={()=>void act({type:addToQueue ? 'plan_upgrade' : 'upgrade',cityId:city.id,sector:selected,expectedLevel:detailQuote.level})}>
                  <span>{addToQueue ? "Adicionar à fila" : "Evoluir"} - {detailQuote.level + 1}</span>
                  <CrownActionQuote id={`${id}-upgrade-quote`} level={detailQuote.level + 1}
                    amount={detailQuote.cost} duration={remaining(detailQuote.arrivesAt, now)}/>
                </button>:city.sectors[selected] >= maxLevel && <span className={styles.complete}><CheckCircle2 size={19}/>Nível máximo</span>}
              </div>
            </div>
          </div>
          {feedback}
          {life&&selected==="society"&&<section className={`${styles.localIndicators} ${craft.indicators}`} aria-label={`Indicadores de ${sector.name}`}>
            <div><strong>Satisfação local</strong><span>{number(life.contentment)}%</span></div>
            <meter min={0} max={100} value={life.contentment} aria-label="Satisfação da cidade"/>
            <p>{life.status}. {data.world.persistent ? 'As decisões locais podem melhorar a confiança.' : city.capital?"A capital permanece no reino. Cuide da confiança e da recuperação da cidade.":"Abaixo de 35%, uma crise persistente pode levar à separação. Decisões locais e escolhas do Conselho afetam a confiança."}</p>
          </section>}

          {life&&selected==="defense"&&!city.cityBuildings&&<section className={styles.localIndicators}><div><strong>Integridade das estruturas</strong><span>{life.integrity}%</span></div><meter min={0} max={100} value={life.integrity} aria-label="Integridade da cidade"/><button className={styles.textButton} onClick={()=>{setSelected(null);setTab("decisions");}}>Ver reparos e decisões <ArrowRight size={15}/></button></section>}
          {(data.world.mode==="express"||data.world.economyVersion===3)&&<details className={styles.optionalPlans}><summary>Fila automática</summary><CozyPlans data={data} act={act} locked={locked} now={now} cityId={city.id} sector={selected}/></details>}
        </SectorSheet>
      )}
    </div>
  );
}
