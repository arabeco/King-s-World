"use client";

import { playUiTone } from "@/lib/ui-feedback";
import {AccountAppearance} from "../profile/AccountAppearance";
import {activeRoyalProfile} from "@/lib/cozy/royal-profiles";
import {influenceReference} from "@/lib/cozy/influence-reference";
import CozyInfluenceTrack,{InfluenceReferenceDetails} from "./CozyInfluenceTrack";
import CozySymbol from "./CozySymbol";
import CozyNavigationIcon from "./CozyNavigationIcon";
import {seasonDisplay,seasonPhaseLabel} from "@/lib/cozy/season-display";
import {kingdomJourney,type JourneyTarget} from "@/lib/cozy/kingdom-journey";
import {hordeForecast} from "@/lib/cozy/horde-forecast";
import {PORTAL_RITES} from "@/lib/cozy/portal-rites";
import {counselorRelationship} from "@/lib/cozy/council-relationship";
import CozyNextSteps from "./CozyNextSteps";
import CozyMiniMission from "./CozyMiniMission";
import {miniMissionOffer,usesOptionalHordes} from "@/lib/cozy/mini-missions";
import CozyRealmUpdates from "./CozyRealmUpdates";
import {CozyNovelty} from "./CozyNovelty";
import {allianceNoticeIds,councilNotice,isNewNotice,isUnreadReport,unreadAllianceGifts} from "@/lib/cozy/notices";
import {WorldLoadingScreen} from "../world-loading-screen";
import CozyAlliance from "./CozyAlliance";
import {WorldEquipmentSlots} from "./WorldEquipmentSlots";
import {COLLECTION_PRODUCTS} from "@/lib/collection";
import {SovereignStats} from "../profile/SovereignStats";
import CozyRoyalProfile from "./CozyRoyalProfile";
import CozyScreenHelp from "./CozyScreenHelp";
import {CozyHelpAnchor} from "./CozyHelpAnchor";

import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CozyMap from "./CozyMap";
import CozyArt from "./CozyArt";
import CozyCityInterior, {type CozyCityEntry} from "./CozyCityInterior";
import CozyOrders, { type OrderFilter } from "./CozyOrders";
import CozyTreasury from "./CozyTreasury";
import CozyModalBack from "./CozyModalBack";
import CozyReports from "./CozyReports";
import CozyWorldMenu from "./CozyWorldMenu";
import CozyMilitary from "./CozyMilitary";
import HordeCard from "./CozyHordeWarning";
import CozyGovernment from "./CozyGovernment";
import CozyCouncil from "./CozyCouncil";
import CozyRealmAdvice from "./CozyRealmAdvice";
import CozyFounding from "./CozyFounding";
import CozyAchievements from "./CozyAchievements";
import { commandFeedback } from "./cozy-feedback";
import CozyRealmPanorama from "./CozyRealmPanorama";
import { InfrastructureSummary } from "./CozyCities";
import game from "./cozy-game.module.css";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crown,
  Flag,
  LoaderCircle,
  Plus,
  RefreshCw,
  Shield,
  Trophy,
  X,
} from "lucide-react";
import type { CozyOrder, CozyPayload, CozyResearch, CozyResources } from "@/lib/cozy/types";
import { cityReadyForMonument } from "@/lib/cozy/catalog";
import { useCozyWorld, type CozyCommand } from "./useCozyWorld";
import styles from "./cozy.module.css";

type Screen = "crown" | "cities" | "map" | "alliance" | "reports";
type CrownPanel =
  "infrastructure" | "military" | "government" | "council" | "achievements";
const areaSound = {
  infrastructure: "forge",
  military: "barracks",
  government: "court",
  council: "council",
  achievements: "legacy",
} as const;
type ActionHandler = (action: CozyCommand) => Promise<boolean>;
type PanelProps = {
  data: CozyPayload;
  act: ActionHandler;
  locked: boolean;
  now: number;
};
const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const number = (value: number) => numberFormat.format(Math.floor(value || 0));

function ResourceCount({ value }: { value: number }) {
  const ref = useRef<HTMLElement>(null);
  const current = Math.floor(value);
  const previous = useRef(current);
  useEffect(() => {
    const before = previous.current;
    previous.current = current;
    if (before === current || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const movement = ref.current?.animate([
      { color: current > before ? "#f6dfa1" : "#ffc5a6", transform: "translateY(2px)" },
      { color: "#fff2dc", transform: "translateY(0)" },
    ], { duration: 230, easing: "ease-out" });
    return () => movement?.cancel();
  }, [current]);
  return <strong ref={ref} className={game.resourceCount}>{number(value)}</strong>;
}
const date = (value: number) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
const remaining = (at: number, now: number) => {
  const minutes = Math.max(0, Math.ceil((at - now) / 60_000));
  if (minutes === 0) return "Chegando…";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)
    return `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
};
const panels = [
  {
    id: "infrastructure",
    title: "Infraestrutura",
    label: "Infra",
    scoreKey: "infrastructure",
    image: "/icons/influence-infrastructure.png",
  },
  {
    id: "military",
    title: "Militar",
    label: "Militar",
    scoreKey: "military",
    image: "/icons/influence-military.png",
  },
  {
    id: "government",
    title: "Governo",
    label: "Governo",
    scoreKey: "government",
    image: "/icons/influence-government.png",
  },
  {
    id: "council",
    title: "Conselho",
    label: "Sociedade",
    scoreKey: "society",
    image: "/icons/nav-intel.png",
  },
  {
    id: "achievements",
    title: "Conquistas",
    label: "Legado",
    scoreKey: "legacy",
    image: "/icons/influence-legacy.png",
  },
] as const;
const influenceNames = {
  infrastructure: "Infraestrutura",
  government: "Governo",
  military: "Militar",
  society: "Conselho",
  legacy: "Conquistas",
};

const influenceDestinations:Record<keyof typeof influenceNames,CrownPanel>={infrastructure:'infrastructure',government:'government',military:'military',society:'council',legacy:'achievements'};

function ActionButton({
  children,
  onClick,
  disabled,
  quiet = false,
  title,
  className = "",
  ariaLabel,
  ariaDescription,
  ariaDescribedBy,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  quiet?: boolean;
  title?: string;
  className?: string;
  ariaLabel?: string;
  ariaDescription?: string;
  ariaDescribedBy?: string;
}) {
  return (
    <button
      type="button"
      className={`${quiet ? styles.secondaryButton : styles.button} ${className}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-description={ariaDescription}
      aria-describedby={ariaDescribedBy}
    >
      {children}
    </button>
  );
}
function Empty({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      {icon}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
function Heading({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}
function Progress({
  value,
  max,
  label,
  tone = "green",
}: {
  value: number;
  max: number;
  label: string;
  tone?: "green" | "gold";
}) {
  return (
    <div
      className={`${styles.progress} ${tone === "gold" ? styles.progressGold : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      <span
        style={{
          width: `${Math.min(100, Math.max(0, (value / Math.max(1, max)) * 100))}%`,
        }}
      />
    </div>
  );
}
type GameOverlay =
  CrownPanel | "orders" | "defense" | "influence" | "menu" | "resources" | "royalProfile" | "advice";

function isArea(panel: GameOverlay | null): panel is CrownPanel {
  return panels.some(area => area.id === panel);
}

function influenceSources(area:CrownPanel,{state,computed,world}:CozyPayload): [string,number|string][] {
  const d=computed.influenceDetails;
  if(area==="infrastructure")return state.cities.map(c=>[c.name,d.cities[c.id]??0]);
  if(area==="achievements")return [["Maravilhas",d.conquests.wonderPoints],
    ...(d.conquests.temples!==undefined?[["Templos",d.conquests.temples] as [string,number]]:[]),
    ...(d.conquests.missions?[["Marcos",d.conquests.missions] as [string,number]]:[]),
    ...(d.conquests.bookPoints?[["Livro do Reino",d.conquests.bookPoints] as [string,number]]:[]),
    ...(d.conquests.cooperation?[["Cooperação",d.conquests.cooperation] as [string,number]]:[]),
    ...(d.conquests.portalRite?[["Rito da Travessia",d.conquests.portalRite] as [string,number]]:[])];
  if(area==="government")return d.model==="legacy"?[["Heróis em função",d.government.heroes]]:[
    ["Heróis",d.government.heroes],["Pesquisas",d.government.research],
    ...(d.government.palaces!==undefined?[["Palácios",d.government.palaces] as [string,number]]:[])];
  if(area==="military"){
    if(d.model==="legacy")return [["Tropas e muralhas",Math.floor(d.military.capacity/6)],["Pesquisa militar",state.research.military*15]];
    return [["Preparo",d.military.readiness],[world.persistent?"Alvos vencidos":world.cityBuildings&&world.combatMode!=="competitive"?"Missões vencidas":"Hordas vencidas",d.military.victories.points]];
  }
  if(d.model==="legacy")return [["Satisfação",Math.round(state.satisfaction)+"%"],["Sociedade",state.cities.reduce((n,c)=>n+c.sectors.society,0)+" níveis"]];
  const sources=state.progression?.council.sources;
  const caps=state.progression?.balance?.councilSourceCaps;
  const rows:[string,number|string][]=sources&&caps?[["Decretos",`${sources.decree}/${caps.decree}`],["Cidades",`${sources.local}/${caps.local}`],["Constância",`${sources.stable}/${caps.stable}`]]:[["Mérito",d.council.merit]];
  return [...rows,["Estabilidade",Math.round(d.council.stability*100)+"%"]];
}

function GamePage({
  title,
  area,
  page,
  hidden,
  sourceData,
  positions,
  onClose,
  children,
}: {
  title: string;
  area?: CrownPanel;
  page: GameOverlay;
  hidden: boolean;
  sourceData?: CozyPayload;
  positions: Partial<Record<GameOverlay, number>>;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const sourcesId = useId();
  const [sourcesOpen,setSourcesOpen]=useState(false);
  const [helpAnchor,setHelpAnchor]=useState<HTMLSpanElement|null>(null);
  useEffect(() => {
    if (hidden) return;
    const section = ref.current;
    if (section) section.scrollTop = positions[page] ?? 0;
    section?.querySelector("h2")?.focus({ preventScroll: true });
  }, [hidden, page, positions]);
  useEffect(() => {
    if (area || hidden) return;
    const goBack = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      window.dispatchEvent(new Event("kw-android-back", { cancelable: true }));
    };
    window.addEventListener("keydown", goBack);
    return () => window.removeEventListener("keydown", goBack);
  }, [area, hidden]);

  const content = (
    <>
      <header className={game.sheetHeader}>
        {!area && <CozyModalBack label="Voltar" onClick={onClose} back inline />}
        {area ? <div className={game.areaHeading}>
          <CozyNavigationIcon name={area} className={game.areaHeadingGlyph} />
          <h2 className={game.pageTitle} tabIndex={-1}>{title}</h2>
          <button type="button" className={game.sourcesToggle} aria-label="Fontes de influência" aria-expanded={sourcesOpen} aria-controls={sourcesId} onClick={()=>setSourcesOpen(!sourcesOpen)}><ChevronRight size={17}/></button>
        </div> : <h2 className={game.pageTitle} tabIndex={-1}>{title}</h2>}
        <span className={game.sheetHelp} ref={setHelpAnchor}/>
      </header>
      {area && sourceData && <dl className={game.areaSources} id={sourcesId} hidden={!sourcesOpen}>{sourcesOpen&&influenceSources(area,sourceData).map(([label,value],index)=><div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      <CozyHelpAnchor.Provider value={helpAnchor}>
        <div className={`${game.sheetBody} ${styles.gamePanel}`}>
          {children}
        </div>
      </CozyHelpAnchor.Provider>
    </>
  );

  return (
    <section
      ref={ref}
      className={`${game.sheet} ${game.inlineArea}`}
      data-crown-tone={area}
      data-auxiliary-page={area ? undefined : page}
      onScroll={event => { if (!hidden) positions[page] = event.currentTarget.scrollTop; }}
      aria-label={title}
      hidden={hidden}
    >
      {content}
    </section>
  );
}

function WorldToast({ children }: { children: ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);

  useEffect(() => {
    const frame = anchor.current?.parentElement;
    if (!frame) return;
    const detect = () => {
      const dialogs = frame.querySelectorAll<HTMLDialogElement>("dialog:modal");
      setDialog(dialogs[dialogs.length - 1] ?? null);
    };
    detect();
    const observer = new MutationObserver(detect);
    observer.observe(frame, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
    return () => observer.disconnect();
  }, []);

  const toast = <div className={game.toastOverlay} data-toast-overlay data-modal-toast={Boolean(dialog) || undefined}>
    {children}
  </div>;
  return <><span ref={anchor} hidden />{dialog ? createPortal(toast, dialog) : toast}</>;
}

export function CozyWorldClient({ worldId }: { worldId: string }) {
  const {
    payload: data,
    loading,
    refreshing,
    pending,
    syncing,
    recruitmentPending,
    isWorkPending,
    error,
    uncertain,
    clock,
    lastSyncedAt,
    refresh,
    act,
    retryCommand,
    clearError,
    lastAction,
  } = useCozyWorld(worldId);
  const router = useRouter();
  const pagePositions = useRef<Partial<Record<GameOverlay, number>>>({});
  const [treasuryResource,setTreasuryResource]=useState<keyof CozyResources>("materials");
  const [screen, setScreen] = useState<Screen>("crown");
  const [governmentTab, setGovernmentTab] = useState<"heroes" | "research">(
    "heroes",
  );
  const [achievementEntry,setAchievementEntry]=useState<Extract<JourneyTarget,{kind:"achievements"}>["tab"]>();
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const openOrders = (filter: OrderFilter = "all") => { setOrderFilter(filter); setPanel("orders"); };
  const [panel, setActivePanel] = useState<GameOverlay | null>(null);
  const [backgroundArea, setBackgroundArea] = useState<CrownPanel | null>(null);
  const setPanel = (next: GameOverlay | null) => {
    setBackgroundArea(next && !isArea(next) ? isArea(panel) ? panel : backgroundArea : null);
    setActivePanel(next);
  };

  const [cityId, setCityId] = useState<string | null>(null);
  const [cityEntry, setCityEntry] = useState<CozyCityEntry>("sectors");
  const [cityVisit, setCityVisit] = useState(0);
  const [focusReportId,setFocusReportId] = useState<string>();
  const [governmentResearch, setGovernmentResearch] = useState<CozyResearch | undefined>();
  const [mapTarget, setMapTarget] = useState<{ q: number; r: number } | null>(
    null,
  );
  const [dismissedAction, setDismissedAction] = useState<string | null>(null);
  useEffect(() => {
    if (!lastAction) return;
    const timer = window.setTimeout(
      () => setDismissedAction(lastAction.requestId),
      4000,
    );
    return () => window.clearTimeout(timer);
  }, [lastAction]);
  const lastPanoramaCity = useRef<string>();
  const cityView = useRef<HTMLDivElement>(null);
  const fullView = useRef<HTMLDivElement>(null);
  const location = { screen, panel, backgroundArea, cityId, cityEntry, mapTarget, governmentTab, governmentResearch, achievementEntry, focusReportId };
  const previousLocation = useRef(location);
  const history = useRef<(typeof location)[]>([]);
  const restoring = useRef(false);
  useEffect(() => {
    const previous = previousLocation.current;
    previousLocation.current = location;
    if (restoring.current) {
      restoring.current = false;
      return;
    }
    if (previous.screen === screen && previous.panel === panel && previous.cityId === cityId) return;
    history.current = [...history.current.slice(-24), previous];
  });
  const leavePage = () => {
    const previous = history.current.pop();
    if (!previous) {
      router.replace("/lobby");
      return;
    }
    restoring.current = true;
    setScreen(previous.screen);
    setActivePanel(previous.panel);
    setBackgroundArea(previous.backgroundArea);
    setCityId(previous.cityId);
    setCityEntry(previous.cityEntry);
    setMapTarget(previous.mapTarget);
    setGovernmentTab(previous.governmentTab);
    setGovernmentResearch(previous.governmentResearch);
    setAchievementEntry(previous.achievementEntry);
    setFocusReportId(previous.focusReportId);
  };
  useEffect(() => {
    const heading = (
      screen === "cities" ? cityView.current : fullView.current
    )?.querySelector("h2");
    if (heading && !document.querySelector("dialog[open]")) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [screen, cityId]);
  const back = useRef<() => void>(() => {});
  back.current = leavePage;
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onBack = (event: Event) => {
      event.preventDefault();
      back.current();
    };
    window.addEventListener("kw-android-back", onBack);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("kw-android-back", onBack);
    };
  }, []);

  if (!data)
    return (
      <div className={`${styles.root} ${game.root}`}>
        <div className={game.loading}>
          <Crown size={40} />
          <h1>KING’S WORLD</h1>
          {loading ? (
<WorldLoadingScreen />
          ) : (
            <>
              <p role="alert">
                {error || "Não foi possível carregar o reino."}
              </p>
              <ActionButton
                onClick={() => void refresh()}
                disabled={refreshing}
              >
                Tentar novamente
              </ActionButton>
              <Link href="/lobby">Voltar aos mundos</Link>
            </>
          )}
        </div>
      </div>
    );

  const { state, computed, world } = data;
  const royalPortrait = activeRoyalProfile(state)?.image;
  const locked =
    pending || Boolean(uncertain) || computed.readOnly || !computed.started;
  const group=data.shared.alliances.find(a=>a.id===state.allianceId);
  const invitationCount=state.allianceId?0:data.shared.alliances.filter(a=>a.invitations?.includes(state.playerId)).length;
  const helpCount=data.shared.support.filter(s=>s.allianceId===group?.id&&s.arrivesAt>clock&&s.supporterId===null&&s.requesterId!==state.playerId).length;
  const entryCount=group?.founderId===state.playerId?group.requests?.length??0:0;
  const projectNotice=state.reports.some(r=>r.kind==='alliance'&&r.title==='Projeto da aliança concluído'&&r.at>state.readAt);
  const giftCount = world.persistent ? unreadAllianceGifts(state).length : 0;
  const allianceNew = world.persistent && (giftCount>0 ||
    data.allianceTrades?.some(trade=>trade.recipientId===state.playerId&&trade.expiresAt>clock) ||
    allianceNoticeIds(state,data.shared,clock).some(id=>isNewNotice(state,id)));
  const allianceNotice=invitationCount?`${invitationCount} convite${invitationCount>1?'s':''} de aliança`:helpCount?`${helpCount} pedido${helpCount>1?'s':''} de ajuda`:entryCount?`${entryCount} pedido${entryCount>1?'s':''} de entrada`:giftCount?`${giftCount} presente${giftCount===1?' recebido':'s recebidos'}`:!world.persistent&&projectNotice?'Projeto concluído':null;
  const councilNew = world.persistent && computed.decree && isNewNotice(state,councilNotice(computed.decree.id));
  const props: PanelProps = { data, act, locked, now: clock };
  const city =
    state.cities.find((entry) => entry.id === cityId) || state.cities[0];
  const canStart = (data as CozyPayload & { canStart?: boolean }).canStart;

  const wonderReady = state.cities.some(cityReadyForMonument);
  const bookRewardReady=computed.kingdomBook?.some(chapter=>
    chapter.goals.some(goal=>goal.complete&&!goal.claimed) || (
      chapter.goals.every(goal=>goal.complete) &&
      (chapter.id==="foundation"?!state.kingdomBook?.founderRewardClaimed:
        (chapter.id==="growth"||chapter.id==="glory")&&!state.kingdomBook?.chaptersClaimed?.[chapter.id])
    ));
  const areaNeedsAttention: Record<CrownPanel, boolean> = {
    infrastructure: wonderReady || Object.values(computed.cityLife).some(({ decision,attention }) => Boolean(decision || attention?.length))
      || Boolean(data.world.cityBuildings && computed.playerThreats?.length),
    military: hordeForecast(computed, clock).urgent,
    government: state.reports.some(report => report.title === "Pesquisa concluída" && isUnreadReport(state, report, world.persistent)),
    council: Boolean((world.cityBuildings&&state.counselors.some(id=>!id||counselorRelationship(state,id)==="Em tensão")) ||
      state.councilRescues?.some(entry=>!entry.reaction||entry.reaction.availableAt<=clock) || state.portalRite?.status==="ready" || councilNew || computed.decree || allianceNew || allianceNotice ||
      (usesOptionalHordes(world) && !state.firstAudience && miniMissionOffer(state,world,clock))),
    achievements: Boolean(bookRewardReady || (world.cityBuildings && computed.canEnterPortal) || computed.sanctuaryThreats?.length) ||
      computed.questProgress.some(quest => quest.complete && !quest.claimed),
  };
  const openSeasonPortal=()=>{setAchievementEntry("Vitória");setPanel("achievements");};
  const lowestScore = Math.min(...panels.map(({ scoreKey }) => computed.influence[scoreKey]));
  const focusArea = panels.find(({ scoreKey }) => computed.influence[scoreKey] === lowestScore);
  const journey=kingdomJourney(data,clock);
  const firstExplore=journey.find(step=>step.id==="first-explore");
  const reference=world.persistent ? null : influenceReference(data,clock);
  const calendar=seasonDisplay(computed.day,computed.durationDays,computed.realDurationDays,world.persistent);
  const seasonLabel=seasonPhaseLabel(world,computed);
  const realmMode = world.persistent
    ? world.mode === "express" ? "Cozy perpétuo · Expresso ×4" : "Cozy perpétuo"
    : seasonLabel ?? (world.mode === "express" ? world.economyVersion === 3 ? "Expresso ×4" : "Expresso" : "Clássico");
  const expressCalendar=world.cityBuildings && world.mode==="express" && !world.persistent;
  const modern = Boolean(world.cityBuildings || world.persistent);
  const councilResult = lastAction?.action.type === "decree"
    ? state.reports.find(report => report.kind === "council" && ["Decreto assinado", "A caravana voltou", "A caravana não voltou"].includes(report.title))
    : undefined;
  const todayCity = state.cities.find(city => computed.cityLife[city.id]?.attention?.length)
    ?? state.cities.find(city => computed.cityLife[city.id]?.decision);
  const rescue = (state.councilRescues ?? []).find(entry => !entry.reaction || entry.reaction.availableAt <= clock);
  const navigate = (next: Screen) => {
    setPanel(null);
    setScreen(next);
    if (next === "reports") setFocusReportId(undefined);
    if (next === "cities") {
      setCityId(world.foundingOnboarding && state.cities.length === 1 ? state.cities[0].id : null);
      setCityEntry("sectors");
      setCityVisit(visit => visit + 1);
    }
    if (next === "map") setMapTarget(null);
  };
  const openArea = (id: CrownPanel) => {
    if (panel === id) return;
    playUiTone(areaSound[id]);
    if (id === "government") {
      setGovernmentResearch(undefined);
      setGovernmentTab("heroes");
    }
    if (id === "achievements") setAchievementEntry(undefined);
    setPanel(id);
  };
  const societySections = (active: "council" | "alliance") => (
    <div className={game.societySections} role="group" aria-label="Sociedade">
      <button type="button" aria-current={active === "council" ? "page" : undefined}
        onClick={() => { if (active !== "council") openArea("council"); }}>Conselho</button>
      <button type="button" aria-current={active === "alliance" ? "page" : undefined}
        onClick={() => { if (active !== "alliance") navigate("alliance"); }}>Aliança</button>
    </div>
  );
  const openReports = (id?: string) => {
    navigate("reports");
    setFocusReportId(id);
  };
  const openTreasury=(resource:keyof CozyResources)=>{setTreasuryResource(resource);setPanel("resources");};
  const openCity = (id: string, entry: CozyCityEntry = "sectors", fromPanorama = false) => {
    lastPanoramaCity.current = fromPanorama ? id : undefined;
    setCityId(id);
    setCityEntry(entry);
    setCityVisit(visit => visit + 1);
    setPanel(null);
    setScreen("cities");
  };
  const openOrder = (order: CozyOrder) => {
    if (order.riteExpedition) {
      setAchievementEntry("Ascensão");
      setPanel("achievements");
    } else if (order.tradeRoute) {
      setGovernmentTab("heroes");
      setPanel("government");
    } else if (order.kind === "upgrade" && order.cityId) {
      openCity(order.cityId, order.sector ?? "sectors");
    } else if (order.kind === "portal") {
      setPanel("achievements");
    } else if (order.kind === "research") {
      setGovernmentResearch(order.research);
      setGovernmentTab("research");
      setPanel("government");
    } else {
      setMapTarget({ q: order.q ?? 0, r: order.r ?? 0 });
      setPanel(null);
      setScreen("map");
    }
  };
  const followJourney=(target:JourneyTarget)=>{
    if(target.kind==='city')openCity(target.cityId,target.entry);
    else if(target.kind==='map'){navigate('map');if(target.coord)setMapTarget(target.coord);}
    else if(target.kind==='reports')openReports(target.reportId);
    else if(target.kind==='achievements'){setAchievementEntry(target.tab);setPanel('achievements');}
    else if(target.kind==='research'){setGovernmentTab('research');setGovernmentResearch(target.research);setPanel('government');}
    else if(target.kind==='court'){setGovernmentTab('heroes');setGovernmentResearch(undefined);setPanel('government');}
    else setPanel(target.kind);
  };
  const overlayTitles: Record<GameOverlay, string> = {
    royalProfile: "Perfil do reinado",
    infrastructure: "Infraestrutura",
    military: "Militar",
    government: "Governo",
    council: "Conselho",
    advice: "Dicas",
    achievements: world.persistent ? "Legado" : "Conquistas",
    orders: "Ordens do reino",
    defense: "Defesa do reino",
    influence: "Influência",
    menu: "Seu mundo",
    resources: "Tesouro do reino",
  };
  const inlineArea = isArea(panel) ? panel : backgroundArea;
  const showConfirmation = Boolean(
    lastAction &&
    lastAction.requestId !== dismissedAction &&
    !error &&
    !pending &&
    !uncertain,
  );
  const feedback = (
    <>
      {showConfirmation && lastAction && (
        <div
          className={game.confirmation}
          role="status"
          aria-label="Ação confirmada"
        >
          <CozyArt src="/icons/status-success.png" size={32} />
          <span>{commandFeedback(lastAction.action, data)}</span>
          <button
            type="button"
            onClick={() => setDismissedAction(lastAction.requestId)}
            aria-label="Fechar confirmação"
          >
            <X size={17} />
          </button>
        </div>
      )}
      {error && (
        <div className={`${styles.error} ${styles.syncError}`} role="alert">
          <span>{error}</span>
          {!uncertain&&<button type="button" className={styles.syncRetry} onClick={()=>void refresh()} disabled={refreshing||pending}>{refreshing?"Sincronizando…":"Tentar sincronizar"}</button>}
          {!uncertain && (
            <button
              type="button"
              className={styles.iconButton}
              onClick={clearError}
              aria-label="Fechar aviso"
            >
              <X size={16} />
            </button>
          )}
        </div>
      )}
      {uncertain && (
        <div className={styles.notice}>
          <p>Conexão interrompida. Confira se sua ordem chegou ao reino.</p>
          <ActionButton onClick={() => void retryCommand()} disabled={pending}>
            <RefreshCw size={16} />
            Confirmar resultado
          </ActionButton>
        </div>
      )}
    </>
  );

  if (state.founding)
    return <CozyFounding key={`${world.id}:${state.playerId}`} data={data} act={act}
      locked={pending || Boolean(uncertain)} feedback={(error || uncertain) && feedback} now={clock} />;

  return (
    <div className={`${styles.root} ${game.root} kw-scenic-page`} data-kw-scene={panel ?? (screen === "cities" && cityId ? "city" : screen)}
      data-first-audience={Boolean(state.firstAudience) || undefined}>
      <div className={game.frame}>
        <header className={game.hud} data-compact={modern || undefined}>
          <div className={game.realmBar}>
            <button type="button" className={game.accountPortrait} onClick={()=>setPanel("royalProfile")} aria-label="Perfil do reinado">
              <span className={game.crownSeal}><AccountAppearance compact sovereignId={state.king?.sovereignId} fallback={royalPortrait??"/icons/nav-empire.png"}/></span>
            </button>
            <button type="button" className={game.realmBadge} onClick={()=>setPanel("menu")} aria-label="Menu do reino">
              {modern ? <span className={game.realmMenuLabel}>Mundo</span> : <span>
                <strong>{world.name}</strong>
                <small>
                  {state.ascension
                    ? "Reinado arquivado"
                    : state.defeat&&state.finalizedAt===null
                    ? `Império derrotado · Dia ${calendar.day} / ${calendar.duration}`
                    : computed.readOnly
                    ? "Temporada encerrada"
                    : computed.started
                      ? `Dia${expressCalendar ? " real" : ""} ${calendar.day}${world.persistent ? "" : ` / ${calendar.duration}`} · ${realmMode}`
                      : "Aguardando abertura"}
                </small>
              </span>}
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            <span className={game.hudHelp}>
              {(!panel||panels.some(area=>area.id===panel))&&<CozyScreenHelp key={panel??(screen==="cities"&&cityId?"city":screen)} screen={(panel as CrownPanel|null)??(screen==="cities"&&cityId?"city":screen)} playerId={state.playerId} enabled={Boolean(state.king?.profileId)} inHeader={false} persistent={world.persistent} world={world} automatic={!(world.foundingOnboarding&&(panel==="council"||(!panel&&screen==="crown")))}/>}
            </span>
          </div>
          <CozyInfluenceTrack score={computed.influence.total} onOpen={() => setPanel("influence")} />
          <button
            type="button"
            className={game.resources}
            onClick={() => openTreasury("materials")}
            aria-label="Tesouro do reino"
          >
            <span>
              <CozySymbol name="gold" size={29}/>
              <span>
                <small>Ouro</small>
                <ResourceCount value={state.resources.gold} />
              </span>
            </span>
            <span>
              <CozySymbol name="materials" size={29}/>
              <span>
                <small>Materiais</small>
                <ResourceCount value={state.resources.materials} />
              </span>
            </span>
            <span>
              <CozySymbol name="supplies" size={29}/>
              <span>
                <small>Suprimentos</small>
                <ResourceCount value={state.resources.supplies} />
              </span>
            </span>
          </button>
        </header>

        <main id="cozy-main" className={game.playfield} data-inline-area={inlineArea ?? undefined}>
          {!inlineArea && <div className={game.screenContent} hidden={Boolean(panel)}>
          {screen === "crown" && (
            <section className={game.kingdom} data-today-home={modern || undefined} aria-label="Seu reino">
              {state.defeat&&<section className={game.defeatSummary} aria-label="Fim do império"><CozyArt src="/icons/action-defend.png" size={50}/><h2>Seu império foi derrotado</h2><p>{state.finalizedAt!==null?'O resultado da temporada está registrado.':'O mundo continua. Seu resultado será fechado no fim da temporada.'}</p><button type="button" className="primary-button" onClick={()=>navigate('reports')}>Ver relatos</button><button type="button" onClick={()=>setPanel('achievements')}>Ver ranking</button><Link href="/lobby">Voltar ao lobby</Link></section>}
              {!state.defeat&&state.capitalSelectionPending&&<button type="button" className="primary-button" onClick={()=>navigate('cities')}>Escolher nova capital</button>}
              {!state.defeat&&<CozyRealmPanorama cities={state.cities} tiles={data.tiles} orders={state.orders} cityLife={modern ? computed.cityLife : undefined} now={clock}
                restoreCityFocus={lastPanoramaCity.current} onCity={id => openCity(id, "sectors", true)} owner={state.playerId} royal={<CozyRoyalProfile key={`${state.playerId}:${state.king?.generation??0}:${state.king?.alive??false}`} data={data} act={act} locked={pending||Boolean(uncertain)||computed.readOnly} />} />}
              {!state.defeat && <div className={game.kingdomMapSpace} aria-hidden="true" />}
              <div className={game.realmShortcuts} role="group" aria-label="Atalhos do Reino">
                {computed.started && !computed.readOnly && !state.defeat && state.cities.length > 0 && (
                  <button type="button" data-metal="advice" onClick={() => setPanel("advice")}>
                    <CozyNavigationIcon name="advice" /><span>Dica</span>
                  </button>
                )}
                <button type="button" data-metal="map" onClick={() => navigate("map")}>
                  <CozyNavigationIcon name="map" /><span>Mapa</span>
                </button>
                <button type="button" data-metal="reports" onClick={() => openReports()}
                  aria-label="Relatos" aria-description={computed.unreadReports ? "Relatos não lidos" : undefined}>
                  <CozyNavigationIcon name="reports" /><span>Relatos</span>
                  {computed.unreadReports > 0 && <CozyNovelty />}
                </button>
              </div>
              {!modern && state.firstAudience&&<div className={game.foundingWelcome}>
                <ActionButton onClick={()=>setPanel("council")}><CozyArt src="/icons/nav-intel.png" size={24}/>Ouvir o Conselho</ActionButton>
                {firstExplore&&<ActionButton quiet onClick={()=>followJourney(firstExplore.target)}>Explorar arredores</ActionButton>}
              </div>}


              <div className={game.cityDock}>
                {world.persistent&&!usesOptionalHordes(world)&&computed.started&&!state.firstAudience&&!state.orders.some(order => order.miniMission)&&<CozyMiniMission data={data} now={clock} locked={locked} act={act}/>}
                {!state.defeat&&<>
                {!computed.started && !computed.readOnly && !(modern && state.firstAudience) ? (
                  <div className={game.seasonPrompt}>
                    <span>
                      {canStart
                        ? "Seu mundo está pronto."
                        : "Aguardando o criador abrir os portões."}
                    </span>
                    {canStart && (
                      <ActionButton
                        onClick={() => void act({ type: "start_world" })}
                        disabled={pending || Boolean(uncertain)}
                      >
                        <Flag size={17} />
                        Abrir os portões
                      </ActionButton>
                    )}
                  </div>
                ) : modern && (computed.started || state.firstAudience) && !computed.readOnly ? (
                  <section className={game.today} aria-label="Hoje no reino">
                    <h2>Hoje no reino</h2>
                    {computed.decree && <button type="button" aria-label={state.firstAudience ? "Ouvir o Conselho" : undefined} onClick={() => setPanel("council")}>
                      <CozyNavigationIcon name="council" className={game.todayGlyph} />
                      <span><small>Decisão do Conselho</small><strong>{computed.decree.title}</strong></span><ChevronRight size={18} />
                    </button>}
                    {rescue && <button type="button" disabled={locked} onClick={() => void act({type:"council_claim_rescue",id:rescue.id})}>
                      <CozySymbol name="gold" size={23} />
                      <span><small>{rescue.title}</small><strong>Recolher {number(rescue.gold)} de ouro</strong></span><ChevronRight size={18} />
                    </button>}
                    {todayCity && <button type="button" onClick={() => openCity(todayCity.id,"decisions")}>
                      <CozyNavigationIcon name="realm" className={game.todayGlyph} />
                      <span><small>{todayCity.name}</small><strong>{computed.cityLife[todayCity.id]?.attention?.[0] ?? computed.cityLife[todayCity.id]?.decision?.title}</strong></span><ChevronRight size={18} />
                    </button>}
                    {!computed.decree && !rescue && !todayCity && (
                      <p>Por hoje, tudo cuidado.{state.orders.length > 0 ? " Suas ordens seguem em andamento." : ""}</p>
                    )}
                  </section>
                ) : !state.firstAudience && (
                  <CozyNextSteps steps={journey} now={clock} onNavigate={followJourney}/>
                )}
                </>}
              </div>
              {!state.defeat&&<CozyRealmUpdates data={data} now={clock} onOrders={() => openOrders()} compact={modern} onDefense={() => setPanel("defense")} />}
            </section>
          )}
          {screen === "cities" && (
            <div
              ref={cityView}
              className={`${game.fullPanel} ${game.citySurface} ${styles.gamePanel}`}
              key={cityId || "city-list"}
              data-city-visit={Boolean(cityId && city?.id === cityId) || undefined}
            >
              {cityId && city && city.id===cityId ? (
                <section aria-label={`Cidade ${city.name}`}>
                  <CozyCityInterior
                    key={`${cityId}:${cityVisit}`}
                    {...props}
                    cityId={cityId}
                    initialEntry={cityEntry}
                    onBack={lastPanoramaCity.current === cityId ? leavePage : undefined}
                    confirmedAction={lastAction?.action}
                    isWorkPending={isWorkPending}
                    onGovernment={() => {
                      setGovernmentTab("heroes");
                      setPanel("government");
                    }}
                  />
                </section>
              ) : (
                <InfrastructureSummary onWorks={() => openOrders("cities")} data={data} now={clock} onCity={id => openCity(id)} />
              )}
            </div>
          )}
          {screen === "map" && (
            <CozyMap
              key={`${data.world.id}:${data.state.playerId}`}
              {...props}
              onCity={openCity}
              onAlliance={() => navigate("alliance")}
              onPortal={openSeasonPortal}
              initialTarget={mapTarget}
            />
          )}
          {(screen === "alliance" || screen === "reports") && (
            <div
              ref={fullView}
              className={`${game.fullPanel} ${game.citySurface} ${styles.gamePanel} ${styles.companion}`}
              key={screen}
            >
              {screen === "alliance" ? (
                <>
                  {societySections("alliance")}
                  <CozyAlliance {...props} />
                </>
              ) : (
                <CozyReports
                  data={data}
                  act={act}
                  busy={syncing || Boolean(uncertain)}
                  focusReportId={focusReportId}
                  onFollowUp={(target,report)=>{
                    if(target==='rite'){setAchievementEntry('Ascensão');setPanel('achievements');return;}
                    if(target==='world'){navigate('map');const location=report?.location??report?.battle?.city;if(location)setMapTarget({q:location.q,r:location.r});return;}
                    if (target === "cities" && report?.location) {
                      const location = report.location;
                      const city = state.cities.find(entry => entry.q === location.q && entry.r === location.r);
                      if (city) { openCity(city.id,report.kind==="council"?"decisions":"sectors"); return; }
                    }
                    if(target==='alliance'){navigate('alliance');return;}
                    if(target==='treasury'){openTreasury('materials');return;}
                    if(target==='government'){setGovernmentResearch(undefined);setGovernmentTab('research');}
                    setPanel(target==='cities'?'infrastructure':target);
                  }}
                />
              )}
            </div>
          )}

          </div>}
        {panel === "resources" && (
          <CozyTreasury
            initialResource={treasuryResource}
            data={data}
            onBack={leavePage}
            onResearch={()=>{setGovernmentResearch(undefined);setGovernmentTab("research");setPanel("government");}}
            onRecruit={()=>setPanel("military")}
            onProduction={() => setPanel("infrastructure")}
            onExplore={() => navigate("map")}
            onGovernment={() => {
              setGovernmentTab("heroes");
              setPanel("government");
            }}
          />
        )}
        {[...new Set([backgroundArea, panel])].map((target) => {
          if (!target || target === "resources") return null;
          const hidden = target !== panel;
          const page = target;
          return (
          <GamePage
            key={page}
            page={page}
            positions={pagePositions.current}
            hidden={hidden}
            title={overlayTitles[page]}
            sourceData={data}
            area={isArea(page) ? page : undefined}
            onClose={leavePage}
          >
            {page === "advice" && <CozyRealmAdvice worldId={worldId} />}
            {page === "royalProfile" && (
              <ReignProfile data={data} />
            )}
            {page === "infrastructure" && (
              <InfrastructureSummary
                onWorks={() => openOrders("cities")}
                data={data}
                now={clock}
                onCity={id => openCity(id)}
              />
            )}
            {page === "military" && (
              <CozyMilitary
                {...props}
                recruitmentPending={recruitmentPending}
                onOrders={() => openOrders("journeys")}
                onExpedition={()=>{
                  const victories = state.progression?.feats.frontier?.victories ?? [];
                  const target = data.tiles.filter(tile=>tile.attackable && state.explored.includes(tile.id) &&
                    !tile.occupation?.canAnnex && !victories.includes(tile.id))
                    .sort((a,b)=>Number(Boolean(b.combat?.attackWins))-Number(Boolean(a.combat?.attackWins)) || a.distance-b.distance)[0];
                  navigate("map");
                  if(target)setMapTarget({q:target.q,r:target.r});
                }}
                onThreat={()=>setPanel('defense')}
                onMission={()=>setPanel("council")}
                onResources={()=>openTreasury("materials")}
                onCities={()=>navigate("cities")}
                onAlliance={()=>navigate("alliance")}
                onCity={id => openCity(id,(state.cities.find(city=>city.id===id)?.integrity??100)<100?"decisions":"defense")}
                onResearch={research => {
                  setGovernmentResearch(research);
                  setGovernmentTab("research");
                  setPanel("government");
                }}
              />
            )}
            {page === "government" && (
              <CozyGovernment {...props} onResources={()=>openTreasury("gold")} initialTab={governmentTab} initialResearch={governmentResearch} onCity={id=>openCity(id,"decisions")} />
            )}
            {page === "council" && <>{societySections("council")}<CozyCouncil {...props} result={councilResult}
              locked={state.firstAudience ? pending || Boolean(uncertain) || computed.readOnly : locked}
              onCity={id=>openCity(id,"decisions")} onWelcomeCity={id=>openCity(id,"society")} onPortal={openSeasonPortal} /></>}
            {page === "achievements" && (
              <CozyAchievements
                {...props}
                onCouncil={()=>setPanel("council")}
                riteRecovery={{error,uncertain:Boolean(uncertain),busy:pending,retry:retryCommand}}
                initialTab={achievementEntry??(state.defeat?'Ranking':world.cityBuildings?'Livro do Reino':'Conquistas')}
                onWonderCity={id=>openCity(id,world.cityBuildings?"sectors":"decisions")}
                onTower={(q,r)=>{setMapTarget({q,r});setPanel(null);setScreen("map");}}
                onCities={() => navigate("cities")}
                onAlliance={() => navigate("alliance")}
                onQuest={id=>{
                  if(id==="city")navigate("cities");
                  else if(id==="exploration"||id==="expansion")navigate("map");
                  else if(id==="research"){setGovernmentResearch(undefined);setGovernmentTab("research");setPanel("government");}
                  else if(id==="defense"){
                    if(!world.persistent){setPanel("military");return;}
                    const target = data.tiles.filter(tile=>tile.area?.canAnnex && tile.area.owners.length===0)
                      .sort((a,b)=>a.distance-b.distance)[0];
                    navigate("map");
                    if(target)setMapTarget({q:target.q,r:target.r});
                  }
                  else if(id==="council")setPanel("council");
                }}
              />
            )}
            {page === "defense" && (
              <HordeCard {...props} onMilitary={()=>setPanel("military")} onCity={id=>openCity(id,'defense')} onThreatCity={id=>openCity(id,'decisions')} onAlliance={() => navigate("alliance")} />
            )}
            {page === "orders" && (
              <CozyOrders
                data={data}
                now={clock}
                act={act}
                locked={locked}
                initialFilter={orderFilter}
                onOrder={openOrder}
                onCities={() => navigate("cities")}
                onExplore={() => navigate("map")}
                onGovernment={()=>{setGovernmentResearch(undefined);setGovernmentTab("research");setPanel("government");}}
              />
            )}
            {page === "influence" && (
              <>
                <CozyScreenHelp screen="influence" playerId={state.playerId} persistent={world.persistent} world={world}/>
                <Heading
                  eyebrow="A força do seu reino"
                  title={`${number(computed.influence.total)} / 2.500`}
                />
                <span className={styles.eyebrow}><Trophy size={16}/> Selo · 1.500</span>
                <InfluenceReferenceDetails reference={reference}/><div className={game.influenceList} data-influence-overview>
                  {Object.entries(influenceNames).map(([id, name]) => (
                    <button type="button" key={id} className={game.influenceArea} aria-label={`Abrir progresso de ${name}`} onClick={()=>setPanel(influenceDestinations[id as keyof typeof influenceNames])}>
                      <div>
                        <span>{name}</span>
                        <strong>
                          {number(
                            computed.influence[
                              id as keyof typeof influenceNames
                            ],
                          )}{" "}
                          / 500
                        </strong>
                      </div>
                      <Progress
                        value={
                          computed.influence[id as keyof typeof influenceNames]
                        }
                        max={500}
                        label={name}
                      />
                      <ArrowRight size={16} aria-hidden="true"/>
                    </button>
                  ))}
                </div>
                <ActionButton onClick={() => setPanel("achievements")}>
                  <Trophy size={16} />
                  Ver conquistas
                </ActionButton>
              </>
            )}
            {page === "menu" && (
              <CozyWorldMenu data={data} lastSyncedAt={lastSyncedAt} refreshing={refreshing}
                pending={syncing} onOrders={() => openOrders()} onSync={() => void refresh()} />
            )}
          </GamePage>
          );
        })}
        </main>

        <nav className={game.navigation} aria-label="Áreas do reino">
          <button type="button" onClick={() => navigate("crown")}
            data-area="realm" data-haptic-select aria-current={!panel && screen === "crown" ? "page" : undefined}>
            <span className={game.areaIcon}><CozyNavigationIcon name="realm" className={game.navGlyph} /></span>
            <span>Reino</span>
          </button>
          {panels.map(({ id, label, scoreKey }) => {
            const score = Math.max(0, Math.min(500, computed.influence[scoreKey]));
            const needsAttention = areaNeedsAttention[id] && !computed.readOnly;
            const isFocus = focusArea?.id === id && score < 500 && !computed.readOnly;
            const current = inlineArea === id || (!inlineArea && (
              (id === "council" && screen === "alliance") ||
              (id === "infrastructure" && screen === "cities")
            ));
            return (
              <button type="button" key={id} aria-label={label} data-area={id} data-haptic-select
                aria-current={current ? "page" : undefined}
                aria-description={`${number(score)} de 500${needsAttention ? ". Tem pendências" : ""}${isFocus ? ". Área com menor pontuação" : ""}`}
                data-focus-area={isFocus || undefined} onClick={() => openArea(id)}>
                <span className={game.areaIcon} aria-hidden="true">
                  <svg className={game.areaRing} viewBox="0 0 36 36" focusable="false">
                    <circle cx="18" cy="18" r="16" />
                    <circle cx="18" cy="18" r="16" pathLength="500" strokeDasharray={`${score} 500`} />
                  </svg>
                  <CozyNavigationIcon name={id} className={game.navGlyph} />
                  {needsAttention && <span className={game.areaNotification} />}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
          <span
            className={game.syncState}
            role="status"
            aria-label={
              uncertain ? "Ordem aguardando verificação" : syncing
                ? recruitmentPending ? "Recrutamento aguardando confirmação" : "Registrando ordem"
                : refreshing
                  ? "Sincronizando reino"
                  : "Reino sincronizado"
            }
          >
            {(syncing || refreshing) && (
              <LoaderCircle size={11} className={styles.spin} />
            )}
          </span>
        </nav>
        {(showConfirmation || error || uncertain) && <WorldToast>{feedback}</WorldToast>}
      </div>
    </div>
  );
}

function ReignProfile({data}: {data: CozyPayload}) {
  const {state}=data;
  const king=state.king;
  const sovereign=COLLECTION_PRODUCTS.find(product=>product.kind==="king"&&product.id===king?.sovereignId);
  const portrait=sovereign?.body??activeRoyalProfile(state)?.image??"/icons/nav-empire.png";
  const portalTitle=state.portalPath?PORTAL_RITES[state.portalPath]:undefined;

  return (
    <section className={game.reignProfile} aria-label="Seu rei neste mundo">
      <header>
        <img src={portrait} alt="" />
        <div>
          <h3>{king?.nickname??state.playerName}</h3>
          {sovereign&&<p>{sovereign.name}</p>}
          {portalTitle&&<p><CozyArt src={portalTitle.art} size={20}/> {portalTitle.title}</p>}
          {state.kingdomBook?.chaptersClaimed?.glory&&<p><CozyArt src="/icons/influence-legacy.png" size={20}/> Guardião do Reino</p>}
          <small>{king?.profileId?`Reinado ${king.generation}`:"Aguardando coroação"}</small>
          {king?.profileId&&!king.alive&&<small>Reinado encerrado</small>}
        </div>
      </header>
      {king?.attributes&&<SovereignStats values={king.attributes} label="Atributos deste reinado" />}
      {king?.profileId&&<WorldEquipmentSlots value={king.equipment??[]} />}
      <Link href="/lobby" className="primary-button"><ArrowLeft size={18}/>Voltar ao lobby</Link>
    </section>
  );
}

function Ranking({ data }: { data: CozyPayload }) {
  const players = [...data.players].sort(
    (a, b) => b.influence - a.influence || a.playerId.localeCompare(b.playerId),
  );
  return (
    <div className={styles.ranking}>
      <Heading
        eyebrow={
          data.computed.readOnly
            ? "Resultado da temporada"
            : "O mundo, até aqui"
        }
        title="Ranking da temporada"
      />
      <div className={styles.rankList}>
        {players.map((player, index) => (
          <div
            key={player.playerId}
            className={
              player.playerId === data.state.playerId ? styles.rankSelf : ""
            }
          >
            <span className={styles.rankNumber}>
              {index === 0 ? (
                <Crown size={18} />
              ) : (
                String(index + 1).padStart(2, "0")
              )}
            </span>
            <div>
              <strong>
                {player.playerName}
                {player.playerId === data.state.playerId && (
                  <small> você</small>
                )}
              </strong>
              <small>
                {player.cities} cidades
                {player.portalCrossedAt ? " · Selo de Vitória" : ""}
              </small>
            </div>
            <span>
              {number(player.influence)}
              <small>Influência</small>
            </span>
          </div>
        ))}
      </div>
      <p className={styles.footnote}>
        Alcançar 1.500 de influência garante o Selo de Vitória. O maior placar ao fim da
        temporada recebe o troféu do primeiro lugar.
      </p>
    </div>
  );
}


export default CozyWorldClient;
