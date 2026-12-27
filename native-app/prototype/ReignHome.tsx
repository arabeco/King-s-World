import {ProgressionTrail} from "./ProgressionTrail";
import type {ArmyOrder} from "./army";
import {RiverStory,goals,riverScenes} from "./RiverAudience";
import {riverStory,type RiverChoice} from "./riverStory";
import {isCityRequest} from "./councilDesk";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, ArrowLeft, ArrowRight, Coins, Compass, Crown, Flag, Hammer, Handshake, Landmark, Map, Route, ScrollText, Shield, Store, UsersRound, Wheat, type LucideIcon } from "lucide-react";
import { ascensionQuote, canApproveMandate, canPay, costLabel, decisionTitle, storyReason, formatProduction, foundationQuote, legacyCandidates, legacyCost, resources, type Campaign, type cityNetwork, type developmentAdvice, type mandateProposals, type mandateProspect, type Resource } from "./campaign";
import { crews, discoveries, exhibitEffects, expeditionSites, journeyIds, journeys, type Journey } from "./expeditions";
import { governorAvailable, governorsFor, priorities, type Council, type Governor, type Policy, type Priority } from "./governance";
import { CrestMark, type RealmIdentity, type ReignSection } from "./ReignHud";
import type { CouncilTab } from "./CampaignPanel";
import type { City } from "./cities";
import { luxuryLevels, type Kind, type Luxury } from "./valley";
import { ResourceMark, RealmStock, ResourceCost } from "./ResourceMark";
import { BuildingBenefits, NewCityBenefits } from "./BuildingBenefits";
import { reignScenes } from "./reignScenes";
import { citadelIllustrations, crownRoomArt } from "./reignCrown";
import { reignDay } from "./reignHistory";
import { buildingUnlocked, realmInfluence, foundationInfluence, type InfluenceArea } from "./campaign";
import {AreaScore,leastSatisfied,Infrastructure,Legacy,Military,RealmSummary,Society} from "./RealmRooms";
import type {Crew} from "./expeditions";
import {CouncilRoom,type RoomActions} from "./CouncilRoom";
import { RealmTabs,areaForPage,areaLink } from "./RealmTabs";
import { InfluenceScreen, influenceSeal, peopleSeal, areaLabels, InfluenceGain, type Projection } from "./RealmInfluence";
import { CapitalView, RealmChoices, type Panorama, type RealmChoice } from "./RealmOverview";
import { housingStep, nextObjective, withBudget, type GuidedBuilding, type NextStep } from "./reignGuide";
import "./reign-home.css";
import "./reign-command.css";
import "./reign-crown.css";
import "./reign-crown-art.css";

const sections = {
  today:{label:"Decisões",icon:Crown}, cities:{label:"Cidades",icon:Landmark},
  council:{label:"Conselho",icon:ScrollText}, world:{label:"Rotas",icon:Compass},
  legacy:{label:"Legado",icon:Flag},
} as const;
export type ReignHomePage=keyof typeof sections|"court"|"expedition"|"society";
export type ReignInterface="sala"|"agenda"|"coroa"|"galeria";
const crownPages=["today","cities","court","world","expedition","legacy"] as const;
export function CrownShortcuts({onPage,onMap,active}:{active?:ReignHomePage;onPage:(page:ReignHomePage)=>void;onMap?:()=>void}){
  const labels=["Reinado","Cidades","Corte","Economia","Expedições","Ascensão"];
  const icons=[ScrollText,Landmark,UsersRound,Coins,Compass,Crown];
  return <nav className="reign-crown-shortcuts" aria-label="Navegação da Coroa">
    {crownPages.map((id,index)=>{const Icon=icons[index];return <button key={id} type="button" aria-current={active===id?"page":undefined} onClick={()=>onPage(id)}><Icon aria-hidden="true"/>{labels[index]}</button>;})}
    {onMap&&<button type="button" onClick={onMap}><Map aria-hidden="true"/>Mapa</button>}
  </nav>;
}
const roomTitles={society:"Sociedade",cities:"Cidades",court:"Corte",world:"Economia",expedition:"Expedições",legacy:"Ascensão"} as const;
const roleBuildings={crown:"citadel",trade:"market",care:"infirmary",food:"mill",craft:"forge",heritage:"library",settlement:"house"} as const;

const projectNames:Record<GuidedBuilding,string>={
  house:"Casa rural",garden:"Jardim",crop:"Fazenda",barracks:"Quartel",well:"Poço",infirmary:"Enfermaria",
  market:"Mercado",plaza:"Praça",watchtower:"Torre de vigia",monument:"Monumento",library:"Biblioteca",forge:"Forja",
};
const areaProjects:Record<InfluenceArea,GuidedBuilding[]>={
  infrastructure:["house","market","forge"],government:["plaza"],military:["watchtower","barracks"],
  society:["well","garden","infirmary","library"],legacy:["monument","plaza","library"],
};
const images={
  market:new URL("./art/interface/market-hall.webp",import.meta.url).href,
  trade:reignScenes.town,
  realm:new URL("./art/interface/ascension-valley.webp",import.meta.url).href,
  expedition:new URL("./art/interface/expedition-ruins.webp",import.meta.url).href,
  council:reignScenes.council,
  legacy:new URL("./art/interface/royal-arcade.webp",import.meta.url).href,
  book:new URL("./art/interface/capital.webp",import.meta.url).href,
};
type Network=ReturnType<typeof cityNetwork>;
const cityResources=Object.keys(resources) as Resource[];
type Proposal=ReturnType<typeof mandateProposals>[number];
const attention={decision:"Aguardando decisão",need:"Cidade precisa de atenção",opportunity:"Oportunidade",plan:"Projeto do reino"} as const;
type ReignAction={title:string;detail:string;label:string;run:()=>void;portrait?:Governor;art?:string;impact?:string;attention?:keyof typeof attention};
function cityRole({stats,status,balance}:Network["cities"][number],priority?:Priority){
  if(stats.city.id==="capital")return {title:"Sede da Coroa",key:"crown",Icon:Crown};
  if(status.commercialBonus>0||stats.market&&status.gold>=3)return {title:"Entreposto comercial",key:"trade",Icon:Store};
  if(priority==="welfare"&&stats.serviceTypes>=2&&status.structuralSatisfaction>=82)
    return {title:"Polo de serviços",key:"care",Icon:Landmark};
  if(balance>=2)return {title:status.connected?"Celeiro do Vale":"Polo agrícola",key:"food",Icon:Wheat};
  if(status.materials>=4)return {title:"Cidade de ofícios",key:"craft",Icon:Hammer};
  if(stats.landmarkTypes>=2)return {title:"Centro de patrimônio",key:"heritage",Icon:Landmark};
  if(stats.serviceTypes>=2)return {title:"Polo de serviços",key:"care",Icon:Landmark};
  return {title:"Povoado em formação",key:"settlement",Icon:Flag};
}

function ReignLink({icon:Icon,label,detail,onClick,signal}:{icon:LucideIcon;label:string;detail?:string;onClick:()=>void;signal?:boolean}) {
  return <button className="reign-home-link" type="button" aria-label={label} aria-description={detail} data-signal={signal||undefined} onClick={onClick}>
    <Icon aria-hidden="true"/><span><strong>{label}</strong>{detail&&<small>{detail}</small>}</span><ArrowRight aria-hidden="true"/>
  </button>;
}

function Opportunity({image,title,action,onClick,children}:{image:string;title:string;action:string;onClick:()=>void;children:ReactNode}) {
  return <article className="reign-opportunity">
    <img src={image} alt=""/>
    <div><h3>{title}</h3><p>{children}</p>
      <button type="button" onClick={onClick}>{action}<ArrowRight aria-hidden="true"/></button></div>
  </article>;
}

export function ReignHome({onArmy,onPeople,onRiver,citiesFromMap,onWellbeing,onRecruit,seats,onReply,onOffice,replySync,accountStatus,onWorlds,onCities,panorama,quickPrice,soloInfluence,openInfluence,mode,castleLuxury,firstSteps,onFirstSteps,page,onPage,state,identity,network,council,works,proposals,hasGarrison,onClose,onOpen,onCouncil,onProposal,onCity,onBuild,onFound,onPolicy,forecastPolicy,onNeighborhoods,neighborhoodOptions,onDiscovery,onExplore,onQuickBuild,projectBuilding,constructionReceipt,cityFocus,cityFromTrade,onGovernor,cityArt,artPreview,artEdition,refined,continuity}:RoomActions & {
  onPeople:()=>void;
  onRiver:(choice:RiverChoice)=>boolean;
  accountStatus?:string;onWorlds?:()=>void;
  onCities:(city?:City,decisions?:boolean)=>void;
  projectBuilding:(city:City,kind:GuidedBuilding)=>Projection;
  mode?:ReignInterface;artPreview?:boolean;artEdition?:boolean;refined?:boolean;continuity?:boolean;firstSteps?:"house"|"city"|null;onFirstSteps:()=>void;
  castleLuxury?:Luxury;
  soloInfluence:boolean; openInfluence:boolean;
  panorama:Panorama;quickPrice:(city:City,kind:GuidedBuilding)=>Campaign["stock"];
  page:ReignHomePage;onPage:(page:ReignHomePage)=>void;state:Campaign;identity:RealmIdentity;
  network:Network;council:Council;works:ReturnType<typeof developmentAdvice>;proposals:ReturnType<typeof mandateProposals>;
  hasGarrison:boolean;onClose:()=>void;onOpen:(section:ReignSection)=>void;onCouncil:(tab:CouncilTab)=>void;onCity:(city:City)=>void;onFound:()=>void;
  onProposal:(proposal:Proposal)=>void;
  onBuild:(city:City,backToTrade?:boolean)=>void;
  onPolicy:(city:City,policy:Policy)=>void;
  forecastPolicy:(city:City,policy:Policy)=>{before:ReturnType<typeof mandateProspect>;after:ReturnType<typeof mandateProspect>}|undefined;
  onNeighborhoods:(city:City)=>void;
  neighborhoodOptions:(city:City)=>string[];
  onDiscovery:(mission:Journey)=>void;
  onExplore:(mission:Journey)=>void;
  onArmy:(city:City["id"],order:ArmyOrder,count:number)=>void;
  citiesFromMap:boolean;onRecruit:(crew:Crew)=>void;onWellbeing:(city:City)=>void;
  onQuickBuild?:(city:City,kind:GuidedBuilding)=>void;
  constructionReceipt?:ReactNode;
  cityFocus?:City["id"];cityFromTrade?:boolean;
  onGovernor:(governor:Governor)=>void;
  cityArt:(kind:Kind)=>string|undefined;
}) {
  const governors=governorsFor(state);
  const dialog=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const node=dialog.current;
    node?.showModal();
    node?.querySelector<HTMLButtonElement>(".stage-primary")?.focus({preventScroll:true});
    return ()=>node?.close();
  },[]);
  const [readingRiver,readRiver]=useState(false);
  const content=useRef<HTMLElement>(null);
  const [stageCity,setStageCity]=useState<City["id"]>(cityFocus);
  const [selectedCity,setSelectedCity]=useState<City["id"]>(cityFocus);
  const [influenceArea,setInfluenceArea]=useState<InfluenceArea>(openInfluence?"infrastructure":undefined);
  const [backToTrade,setBackToTrade]=useState<City["id"]>(cityFromTrade?cityFocus:undefined);
  const [tradeCity,setTradeCity]=useState<City["id"]>();
  const [featuredGovernor,setFeaturedGovernor]=useState<Governor>();
  const [draftPolicy,setDraftPolicy]=useState<{city:City["id"];priority:Priority}>();
  const unified=mode==="coroa";
  const premium=unified||mode==="galeria";
  useLayoutEffect(()=>{
    if(continuity&&draftPolicy)content.current?.querySelector(".reign-crown-policy-preview")?.scrollIntoView({block:"nearest"});
  },[continuity,draftPolicy]);
  useLayoutEffect(()=>{
    if(unified&&page==="cities"&&selectedCity)
      content.current?.querySelector(".reign-home-city-name[aria-expanded=true]")?.scrollIntoView({block:"nearest"});
  },[page,selectedCity,unified]);
  useLayoutEffect(()=>{
    if(continuity&&cityFocus&&page==="cities")
      content.current?.querySelector<HTMLButtonElement>(".reign-home-city-name[aria-expanded=true]")?.focus({preventScroll:true});
  },[continuity,cityFocus,page]);
  const navigate=(target:ReignHomePage)=>{
    setInfluenceArea(undefined);
    setDraftPolicy(undefined);
    if(target!=="cities"){setSelectedCity(undefined);setBackToTrade(undefined);}
    onPage(target);content.current?.scrollTo(0,0);
  };
  const cities=network.cities;
  const assignments=cities.flatMap(({stats:{city}})=>{
    const governor=council[city.id]?.governor;
    return governor?[{city,governor}]:[];
  });
  const courtSpotlight=assignments.find(item=>item.governor===featuredGovernor)??assignments[0];
  const courtCandidate=artPreview&&!courtSpotlight?(Object.keys(governors) as Governor[])
    .find(id=>governorAvailable(id,state.rank,council,state.people)):undefined;
  const courtHeroId=courtSpotlight?.governor??courtCandidate;
  const courtHero=courtHeroId&&governors[courtHeroId];
  const manageCity=(city:City)=>{setBackToTrade(undefined);setStageCity(city.id);setSelectedCity(city.id);navigate("cities");};
  const manageTradeCity=(city:City)=>{manageCity(city);if(continuity)setBackToTrade(city.id);};
  const tradeEntry=cities.find(entry=>entry.stats.city.id===tradeCity)??cities.find(entry=>entry.outgoing>0)??cities[0];
  const tradeTies=network.ties.filter(({from,to})=>from.id===tradeEntry?.stats.city.id||to.id===tradeEntry?.stats.city.id);
  const ascent=ascensionQuote(state,cities.map(city=>city.stats),soloInfluence);
  const proposal=proposals[0];
  const route=works.find(work=>work.kind==="route");
  const localWork=works.find(work=>work.kind==="works");
  const expansion=foundationQuote(state,cities.map(t=>t.stats));
  const foundationCost=expansion.cost;
  const canFound=expansion.available;
  const expedition=state.adventure.order;
  const discovered=journeyIds.filter(id=>state.adventure.discoveries[id])
    .sort((a,b)=>state.adventure.discoveries[b]!.at-state.adventure.discoveries[a]!.at);
  const mission=discovered.find(id=>!state.adventure.discoveries[id]?.showcase)??discovered[0];
  const recorded=mission&&state.adventure.discoveries[mission];
  const discovery=expedition?undefined:recorded;
  const openSites=expeditionSites(state);
  const goExpedition=()=>discovery?onDiscovery(mission):onOpen("expedition");
  const fieldDecision=expedition&&!expedition.choice&&state.simulatedHours+1e-7>=expedition.arrives;
  const expeditionTitle=discovery?discoveries[discovery.object].title:expedition?
    fieldDecision&&expedition.mission==="bridge"?"Uma decisão nas ruínas":journeys[expedition.mission].name:"Expedições do Vale";
  const expeditionAction=discovery?"Abrir Livro":fieldDecision?"Decidir na expedição":expedition?"Acompanhar expedição":"Ver expedição";
  const expeditionDetail=discovery?exhibitEffects[discovery.object]:fieldDecision
    ?governors[expedition.hero].name+" aguarda sua decisão em campo.":expedition?.choice
    ?"O destacamento está voltando com o que encontrou.":expedition
    ?"O destacamento já partiu.":openSites.map(id=>journeys[id].name).join(" · ")||journeys.bridge.lead;
  const supplier=[...cities].sort((a,b)=>b.balance-a.balance).find(city=>city.status.connected&&city.balance>=2);
  const tradingTown=[...cities].sort((a,b)=>b.status.commercialBonus-a.status.commercialBonus).find(city=>
    city.stats.city.id!=="capital"&&city.stats.city.id!==supplier?.stats.city.id&&city.status.connected&&city.stats.market);
  const actionableProposals=proposals.filter(item=>(!continuity||!isCityRequest(item.kind))&&canApproveMandate(state,item));
  const pending=actionableProposals.find(item=>item.kind==="provisions"||item.kind==="convoy")
    ??actionableProposals.find(item=>item.kind==="lumber"||item.kind==="clinic")
    ??actionableProposals.find(item=>item.kind==="market")??actionableProposals.find(item=>storyReason(item.kind))??actionableProposals[0];
  const cityName=(id:City["id"])=>cities.find(item=>item.stats.city.id===id)?.stats.city.name??"Vale";
  const governorCount=cities.filter(item=>council[item.stats.city.id]?.governor).length;
  const unassigned=(Object.keys(governors) as (keyof typeof governors)[])
    .filter(id=>state.history.court[id]?.invitedAt!==undefined&&!cities.some(item=>council[item.stats.city.id]?.governor===id)&&expedition?.hero!==id).length;
  const attentionCities=new Set(works.map(work=>work.city.id)).size;
  const actions:ReignAction[]=[];
  if(firstSteps)actions.push(firstSteps==="house"?
    {title:"A primeira casa da Capital",detail:"Abre 4 vagas para novos moradores.",label:"Construir a primeira casa",run:onFirstSteps}:
    {title:"Sua primeira casa está pronta",detail:"Confira as vagas e a produção da Capital.",label:"Visitar a Capital",run:onFirstSteps});
  if(fieldDecision)actions.push({title:expedition.mission==="bridge"?"O destacamento chegou às ruínas":journeys[expedition.mission].name,detail:governors[expedition.hero].name+" aguarda sua escolha em campo.",label:"Decidir na expedição",portrait:expedition.hero,attention:"decision",run:()=>onOpen("expedition")});
  if(pending)actions.push({
    title:pending.kind==="market"?governors[pending.governor].name.split(" ")[0]+" encontrou um comprador":decisionTitle(pending.kind),
    detail:cityName(pending.cityId)+" · "+(pending.satisfaction>0?costLabel(pending.cost)+" por +"+pending.satisfaction+" de satisfação":costLabel(pending.cost)+" por "+costLabel(pending.reward)),
    label:"Avaliar proposta",portrait:pending.governor,attention:pending.kind==="provisions"?"need":"opportunity",
    impact:pending.kind==="market"?formatProduction(state.stock.food-pending.cost.food)+" alimentos ficam no tesouro":undefined,
    run:()=>onProposal(pending),
  });
  if(ascent?.available)actions.push({title:identity.name+" pode ascender",detail:luxuryLevels[ascent.target]+" · "+ascent.qualified+" cidades aptas",label:"Revisar ascensão",run:()=>onCouncil("ascension")});
  const legacyReady=legacyCandidates(state,cities.map(city=>city.stats))[0];
  if(premium&&legacyReady&&canPay(state.stock,legacyCost))actions.push({
    title:legacyReady.city.name+" tem uma obra de legado disponível",detail:costLabel(legacyCost),label:"Visitar legado",run:()=>navigate("legacy"),
  });
  if(route)actions.push({title:route.title+" de "+route.city.name,detail:route.reason,label:"Ver ligação",run:()=>onCouncil("network")});
  const housingFull=localWork?.title==="Abrir espaço para moradores";
  const workCity=cities.find(item=>item.stats.city.id===localWork?.city.id);
  const artwork=castleLuxury??"rustic";
  if(localWork)actions.push({
    title:housingFull?localWork.city.name+" chegou ao limite de moradias":localWork.title+" em "+localWork.city.name,
    detail:housingFull&&workCity?Math.floor(workCity.status.population)+" moradores · "+workCity.status.capacity+" vagas":localWork.reason,
    impact:housingFull?"Sem novas vagas, a população não cresce.":undefined,
    portrait:localWork.governor,art:localWork.city.id==="capital"?citadelIllustrations[artwork]:reignScenes.works,attention:"need",
    label:housingFull&&onQuickBuild?"Construir casa":"Escolher obra",
    run:()=>housingFull&&onQuickBuild?onQuickBuild(localWork.city,"house"):onBuild(localWork.city),
  });
  if(canFound)actions.push({title:"Uma nova cidade no Vale",detail:"Compare terrenos e o caminho até a rede do Vale.",label:"Procurar terrenos",run:onFound});
  if(!actions.length)actions.push({title:"A crônica de "+identity.name,detail:"Acompanhe os governadores e as obras do reino.",label:"Abrir crônica",run:()=>onCouncil("chronicle")});
  const destinations=[
    {label:"Reinado",signal:actionableProposals.length>0,detail:actionableProposals.length?actionableProposals.length+(actionableProposals.length===1?" proposta para decidir":" propostas para decidir"):state.visit?"Despacho de retorno":"Conselho e crônica",icon:ScrollText,run:()=>onCouncil(proposal?"proposals":"chronicle")},
    {label:"Cidades",signal:attentionCities>0,detail:attentionCities?attentionCities+(attentionCities===1?" cidade pede atenção":" cidades pedem atenção"):cities.length+(cities.length===1?" cidade":" cidades"),icon:Landmark,run:()=>onPage("cities")},
    {label:"Corte",signal:unassigned>0,detail:unassigned?unassigned+(unassigned===1?" herói livre":" heróis livres"):governorCount+" / "+cities.length+" com governador",icon:UsersRound,run:()=>onOpen("court")},
    {label:"Economia",signal:Boolean(route),detail:route?route.city.name+" · revisar ligação":"Tesouro, produção e comércio",icon:Coins,run:()=>onPage("world")},
    {label:"Expedições",signal:Boolean(fieldDecision||discovery&&!discovery.showcase),detail:fieldDecision?"Decisão nas ruínas":expedition?expedition.choice?"Em retorno":"A caminho":discovery?discovery.showcase?"Descoberta em exposição":"Descoberta para consultar":hasGarrison?"Quartel disponível":"Ruínas da velha ponte",icon:Compass,run:()=>onOpen("expedition")},
    {label:"Ascensão",signal:Boolean(ascent?.available),detail:ascent?luxuryLevels[ascent.target]+" · "+(ascent.available?"disponível":ascent.qualified+"/"+ascent.cities+" cidades"):"Patrimônio Imperial",icon:Crown,run:()=>onCouncil("ascension")},
  ];
  const population=Math.floor(cities.reduce((sum,city)=>sum+city.status.population,0));
  const connected=cities.filter(city=>city.status.connected).length;
  const capital=cities[0]?.stats.city;
  const guide=continuity&&onQuickBuild?{
    state,network,ascent,build:onQuickBuild,found:onFound,quickPrice,
    influence:()=>navigate(governorCount<connected?"court":"society"),
    manage:(city:City)=>{setStageCity(city.id);setSelectedCity(undefined);navigate("cities");},
    economy:()=>navigate("world"),objectives:()=>onCouncil("ascension"),routes:()=>onCouncil("network"),
  }:undefined;
  const objective=guide&&nextObjective(guide);
  const fullTown=cities.find(entry=>entry.status.connected&&entry.status.population>=entry.status.capacity&&entry.status.capacity>0);
  const newTown=cities.find(entry=>entry.status.connected&&entry.status.capacity<6);
  const housingTown=newTown??fullTown;
  const housingAction=guide&&housingTown&&housingStep(housingTown,guide);
  const recommended:NextStep=firstSteps==="house"&&guide?withBudget({...actions[0],building:"house",detail:"",city:capital},quickPrice(capital,"house"),state.stock,guide.economy):
    firstSteps||fieldDecision?actions[0]:
    (ascent?.available||network.supply+1e-7<network.demand||objective?.label==="Ver ligação"?objective:undefined)
      ??housingAction??objective??actions[0];
  const lockedBarracks=!buildingUnlocked("barracks",state.rank);
  const preparation:NextStep|undefined=guide&&capital&&!expedition&&!discovery?
    !state.adventure.discoveries.trail?{title:"Uma trilha perto de casa",detail:"Batedores podem explorar os arredores da Capital em 5 minutos.",
      label:"Conhecer a trilha",run:()=>onExplore("trail")}:
    !hasGarrison?(lockedBarracks?{title:"Prepare viagens maiores",detail:"O Quartel é liberado no patamar Nobre.",
      label:"Ver como avançar",run:()=>navigate("legacy")}:
      withBudget({title:"Prepare a próxima expedição",detail:capital.name,
        label:"Construir Quartel",building:"barracks",city:capital,run:()=>guide.build(capital,"barracks")},quickPrice(capital,"barracks"),state.stock,guide.economy)):undefined:undefined;
  const activeRoom=crownPages.indexOf(page==="council"?"today":page==="society"?"cities":page);
  const orderedActions=premium&&!firstSteps?actions.map(action=>({
    ...action,attention:action.attention??(action.label==="Revisar ascensão"?"opportunity":
      action.label==="Ver ligação"?(route?.title==="Reabrir a ligação"?"need":"opportunity"):"plan"),
  })).sort((a,b)=>Number(b.attention==="decision")-Number(a.attention==="decision")||
    Number(b.attention!=="plan")-Number(a.attention!=="plan")):actions;
  const latest=state.decisions.at(-1);
  const recentTrade=latest?.kind==="market"&&state.simulatedHours-latest.at<24?latest:undefined;
  const proposalsInCouncil=pending?actionableProposals.filter(item=>item!==pending):actionableProposals;
  const areaStatus=[
    actionableProposals.length?actionableProposals.length+(actionableProposals.length===1?" proposta":" propostas"):state.visit?"Despacho de retorno":"Conselho e crônica",
    attentionCities?attentionCities+(attentionCities===1?" pede atenção":" pedem atenção"):cities.length+(cities.length===1?" cidade":" cidades"),
    unassigned?unassigned+(unassigned===1?" herói livre":" heróis livres"):governorCount+" / "+cities.length+" governadas",
    route?"Revisar ligação":"Tesouro e rotas",
    fieldDecision?"Escolha em campo":expedition?expedition.choice?"Em retorno":"Em viagem":discovery?.showcase?"Em exposição":discovery?"Nova descoberta":hasGarrison?"Quartel pronto":"Ruínas da ponte",
    ascent?luxuryLevels[ascent.target]+" · "+ascent.qualified+"/"+ascent.cities:"Legado Imperial",
  ];
  function cityDetails({stats,status,balance,incoming,outgoing}:Network["cities"][number]){
    const city=stats.city, policy=council[city.id], governor=policy?.governor;
    const preview=policy&&draftPolicy?.city===city.id?{...policy,priority:draftPolicy.priority}:undefined;
    const projected=preview?forecastPolicy(city,preview):undefined;
    if(guide&&projected&&preview){
      const changes=cityResources.filter(key=>formatProduction(projected.before[key])!==formatProduction(projected.after[key]));
      const before=projected.before.fullSupplySatisfaction,after=projected.after.fullSupplySatisfaction;
      return <section className="reign-home-city-details reign-crown-policy-preview" aria-label="Prévia da prioridade">
        <strong>Priorizar {priorities[preview.priority].toLowerCase()}?</strong>
        <div>
          {changes.map(key=><p key={key}>{resources[key]} por hora · {formatProduction(projected.before[key])} → {formatProduction(projected.after[key])}</p>)}
          {before!==after&&<p>Satisfação com abastecimento · {formatProduction(before)}% → {formatProduction(after)}%</p>}
          {!changes.length&&before===after&&<p>A produção e a satisfação previstas permanecem iguais.</p>}
        </div>
        <div className="stage-actions">
          <button type="button" className="stage-primary" onClick={()=>{onPolicy(city,preview);setDraftPolicy(undefined);}}>Confirmar prioridade</button>
          <button type="button" onClick={()=>setDraftPolicy(undefined)}>Cancelar</button>
        </div>
      </section>;
    }
    return <div className="reign-home-city-details">
      {!guide&&backToTrade===city.id&&<button className="crown-return-trade" type="button" onClick={()=>{
        setTradeCity(city.id);navigate("world");
      }}><ArrowLeft aria-hidden="true"/> Voltar à Economia</button>}
      {guide&&!governor&&<button type="button" onClick={()=>onOpen("court")}><UsersRound aria-hidden="true"/>Escolher governador</button>}
      {unified&&governor&&<button className="reign-city-governor" type="button" onClick={()=>onGovernor(governor)}>
        <img src={governors[governor].portrait} alt=""/><span><strong>{governors[governor].name}</strong><small>{priorities[policy.priority]}</small></span><ArrowRight aria-hidden="true"/>
      </button>}
      {guide?<div className="town-numbers" role="group" aria-label="Produção e consumo por hora">
        {cityResources.map(id=><span key={id} title={resources[id]}><ResourceMark resource={id}/>+{formatProduction(status[id])}/h</span>)}
        <span className="town-demand" title="Consumo de alimentos"><ResourceMark resource="food"/>−{formatProduction(status.demand)}/h</span>
        {status.commercialBonus>0&&<small>Comércio +{formatProduction(status.commercialBonus)} ouro/h</small>}
      </div>:<p>{Math.floor(status.population)} / {status.capacity} moradores · {Math.round(status.structuralSatisfaction)}% de satisfação · {status.connected
        ?formatProduction(Math.abs(balance))+" alimentos/h "+(balance>=0?"de excedente":"de déficit local")
        :"Sem ligação com a Capital"}</p>}
      {stats.memorial&&discovered.filter(id=>state.adventure.discoveries[id]?.showcase===city.id).map(id=>{
        const object=state.adventure.discoveries[id]!.object;
        return <ReignLink key={id} icon={Landmark} label={discoveries[object].title}
          detail={exhibitEffects[object]} onClick={()=>onDiscovery(id)}/>;
      })}
      {(incoming>0||outgoing>0)&&<ul className="reign-home-city-supply" aria-label="Abastecimento entre cidades">
        {network.ties.filter(({from,to})=>from.id===city.id||to.id===city.id).map(({from,to,quantity})=>{
          const sends=from.id===city.id;
          const partner=sends?to:from;
          return <li key={partner.id}>
            <button type="button" onClick={()=>onCity(partner)}>
              <Wheat aria-hidden="true"/><span>{sends?"Envia":"Recebe"} <strong>{formatProduction(quantity)==="0"?"<0,1":formatProduction(quantity)} alimentos/h</strong> {sends?"para":"de"} {partner.name}</span>
              <Map aria-hidden="true"/>
            </button>
          </li>;
        })}
      </ul>}
      {governor&&policy&&<fieldset>
        <legend>Prioridade de {governors[governor].name}</legend>
        {(Object.entries(priorities) as [Priority,string][]).map(([priority,label])=><button type="button" key={priority}
          aria-pressed={(preview?.priority??policy.priority)===priority} onClick={()=>{
            if(!premium){onPolicy(city,{...policy,priority});return;}
            setDraftPolicy(priority===policy.priority?undefined:{city:city.id,priority});
          }}>{label}</button>)}
      </fieldset>}
      {projected&&preview&&<section className="reign-crown-policy-preview" aria-label="Prévia da prioridade">
        <dl>{cityResources.map(resource=><div key={resource}><dt>{resources[resource]}/h</dt>
          <dd>{formatProduction(projected.before[resource])} → {formatProduction(projected.after[resource])}</dd></div>)}
          <div><dt>Satisfação com abastecimento</dt><dd>{formatProduction(projected.before.fullSupplySatisfaction)}% → {formatProduction(projected.after.fullSupplySatisfaction)}%</dd></div>
        </dl>
        <button type="button" onClick={()=>setDraftPolicy(undefined)}>Cancelar</button>
        <button type="button" onClick={()=>{onPolicy(city,preview);setDraftPolicy(undefined);}}>Confirmar prioridade</button>
      </section>}
      <button type="button" onClick={()=>onCouncil("network")}><Route aria-hidden="true"/> Ver rede do Vale</button>
    </div>;
  }
  if(guide){
    const balance=network.supply-network.demand;
    const home=page==="today";
    const influence=ascent?.influence??realmInfluence(state,cities.map(city=>city.stats));
    const area=influenceArea&&influence.areas[influenceArea];
    const pageArea:InfluenceArea=areaForPage(page)??(page==="legacy"?(ascent?governorCount<connected?"government":"society":"legacy"):"infrastructure");
    const town=(page==="society"?leastSatisfied(cities):cities.find(entry=>entry.stats.city.id===stageCity))??cities[0];
    const city=town?.stats.city;
    const managing=page==="cities"&&selectedCity===city?.id;
    const scene={today:images.realm,society:images.trade,cities:reignScenes.works,court:images.council,world:images.market,
      expedition:expedition||discovery?reignScenes.fieldwork:images.expedition,legacy:images.realm,council:images.legacy}[page];
    const back=()=>{
      if(influenceArea){setInfluenceArea(undefined);return;}
      if(draftPolicy){setDraftPolicy(undefined);return;}
      if(managing){
        if(backToTrade===selectedCity){setTradeCity(selectedCity);navigate("world");}
        else {setDraftPolicy(undefined);setSelectedCity(undefined);}
      }else if(page==="cities"&&citiesFromMap)onClose();
      else if(!home)navigate("today");
      else onClose();
    };
    const stepButton=(step:NextStep)=><div className="stage-actions">
      <button type="button" className="stage-primary" onClick={step.run}>{step.label}<ArrowRight aria-hidden="true"/></button>
      {step.cost&&<ResourceCost cost={step.cost} stock={state.stock}/>}
      {step.building&&step.building!=="foundation"&&<InfluenceGain preview={projectBuilding(step.city??capital,step.building)}/>}
    </div>;
    const stepDetails=(step:NextStep)=>step.building==="foundation"?<NewCityBenefits/>:step.building?<div className="step-benefit">
      {step.detail&&<span>{step.detail}</span>}<BuildingBenefits kind={step.building}/>
    </div>:<p>{step.detail}</p>;
    const goalTitle=ascent?luxuryLevels[state.rank]+" → "+luxuryLevels[ascent.target]:"Legado imperial";
    const unlock=ascent&&({prosperous:"Torres de vigia e bibliotecas",noble:"Quartel e expedições",royal:"Cavaleiros e a Abadia dos Copistas",imperial:"Estradas imperiais e obras de legado",rustic:""})[ascent.target];
    const legacyComplete=!ascent&&cities.every(({stats})=>state.legacyCities.includes(stats.city.id));
    const goalProgress=ascent?ascent.available?"Ascensão disponível":ascent.qualified>=ascent.cities?"Cidades aptas":ascent.qualified+"/"+ascent.cities+" cidades aptas":state.legacyCities.length+"/"+cities.length+" cidades com legado";
    const river=riverStory(state,cities.map(t=>t.stats));
    const cards:RealmChoice[]=[];
    if(home&&!area){
      const foundationPreview=canFound?foundationInfluence(state,cities.map(entry=>entry.stats)):undefined;
      const add=(choice:RealmChoice)=>{
        if(!cards.some(item=>item.label===choice.label))cards.push(choice);
      };
      const fromStep=({title,...step}:NextStep)=>{
        const kind=step.building;
        if(kind==="foundation")return add({...step,title:"Fundar cidade",preview:foundationPreview,icon:Flag});
        if(kind)return add({...step,image:cityArt(kind),title:projectNames[kind]+(step.city&&step.city.id!=="capital"?" · "+step.city.name:""),preview:projectBuilding(step.city??capital,kind),
          note:kind==="house"?<span className="choice-gain">+4 <img src={peopleSeal} alt="vagas"/></span>:undefined});
        if(step.purpose==="influence")return add({...step,label:"Próximo patamar",title:ascent?luxuryLevels[ascent.target]:"Ascensão",
          icon:Crown,note:ascent?.influence&&(ascent.influence.points-influence.total)+" pts para avançar",run:()=>navigate("legacy")});
        if(step.purpose==="production")return add({...step,icon:Coins,note:"Tesouro do reino"});
        if(step.purpose==="ascension")return add({...step,icon:Crown,title:ascent?luxuryLevels[ascent.target]:step.label});
        add({...step,icon:Compass,note:step.city?.name??(step.label==="Ver cidade"?title:undefined)});
      };
      const proposalCard=pending?{label:"Avaliar proposta",title:decisionTitle(pending.kind),image:governors[pending.governor].portrait,
        portrait:true,note:cityName(pending.cityId),run:()=>onProposal(pending)}:undefined;
      if(!firstSteps&&expedition){
        const deadline=expedition.returned??expedition.arrives;
        const minutes=Math.max(1,Math.ceil((deadline-state.simulatedHours)*60));
        const remaining=minutes<60?minutes+" min":Math.ceil(minutes/60)+" h";
        const hero=governors[expedition.hero];
        add({
          label:expeditionAction,
          title:fieldDecision?hero.name.split(" ")[0]+" aguarda":(expedition.choice?"Volta em ":"Chega em ")+remaining,
          note:journeys[expedition.mission].name,
          image:hero.portrait,portrait:true,run:goExpedition,
        });
      }
      if(!firstSteps&&discovery&&!discovery.showcase){
        add({label:"Escolher onde expor",title:"Expor descoberta",note:expeditionTitle,icon:BookOpen,run:goExpedition});
      }
      if(proposalCard&&!firstSteps&&!fieldDecision&&pending&&["provisions","convoy","lumber","clinic"].includes(pending.kind))add(proposalCard);
      if(recommended.purpose!=="influence"&&recommended.label!=="Avaliar proposta")fromStep(recommended);
      if(river.current){
        const storyCard={
          label:"A carroça do rio",title:river.goal?"A carroça do rio":river.current.title,
          note:river.goal?goals[river.goal]:"Decisão · "+(river.path.length+1)+" de 4",
          image:riverScenes[river.current.scene],portrait:true,run:()=>readRiver(true),
        };
        const urgent=expedition||discovery&&!discovery.showcase||balance<-.05;
        cards.splice(urgent||river.goal?1:0,0,storyCard);
      }
      if(!firstSteps&&river.path&&preparation&&!state.adventure.discoveries.trail)
        add({label:preparation.label,title:preparation.title,icon:Compass,note:"5 min de ida · 3 min de volta",run:preparation.run});
      if(proposalCard)add(proposalCard);
      if(ascent?.available)add({label:"Revisar ascensão",title:luxuryLevels[ascent.target],icon:Crown,cost:ascent.cost,run:guide.objectives});
      if(legacyReady&&canPay(state.stock,legacyCost))add({label:"Visitar legado",title:"Dedicar obra",note:legacyReady.city.name,
        icon:Landmark,cost:legacyCost,run:()=>navigate("legacy")});
      const availableHero=(Object.keys(governors) as Governor[]).find(id=>governorAvailable(id,state.rank,council,state.people)&&
        !assignments.some(item=>item.governor===id)&&expedition?.hero!==id);
      if(availableHero&&governorCount<connected)add({label:"Escolher governador",title:"Governador",note:governors[availableHero].name,
        image:governors[availableHero].portrait,portrait:true,run:()=>navigate("court")});
      const buildCard=(kind:GuidedBuilding,label:string)=>{
        const cost=quickPrice(capital,kind);
        if(cost&&buildingUnlocked(kind,state.rank)&&canPay(state.stock,cost))add({
          label,title:projectNames[kind],preview:projectBuilding(capital,kind),run:()=>guide.build(capital,kind),image:cityArt(kind),cost});
      };
      if(balance>=0&&balance<1)buildCard("crop","Construir fazenda");
      const capitalStats=cities[0].stats;
      if(!capitalStats.gardenService)buildCard("garden","Construir jardim");
      else if(!capitalStats.waterService)buildCard("well","Construir poço");
      else if(!capitalStats.institutionService)buildCard("infirmary","Abrir enfermaria");
      else if(!capitalStats.market)buildCard("market","Abrir mercado");
      else if(!capitalStats.plaza)buildCard("plaza","Criar praça");
      if(objective)fromStep(objective);
      if(canFound)add({label:"Procurar terrenos",title:"Fundar cidade",cost:foundationCost,preview:foundationPreview,icon:Flag,run:onFound});
      if(!capitalStats.tower)buildCard("watchtower","Erguer torre");
      if(preparation&&!lockedBarracks)fromStep(preparation);
      if(!expedition&&(discovery?discovery.showcase:hasGarrison))add({label:"Ver expedição",icon:Compass,note:expeditionTitle,run:goExpedition});
      if(ascent?.influence&&!ascent.influenceReady&&ascent.qualified>=ascent.cities&&balance>=0){
        const linked=cities.filter(t=>t.status.connected);
        const opportunity=linked.find(t=>!t.stats.market&&t.stats.city.id!=="capital"&&t.stats.routeQuality>=2)
          ??linked.find(t=>!t.stats.tower&&t.stats.city.id!=="capital");
        if(opportunity){
          const city=opportunity.stats.city;
          const kind=!opportunity.stats.market&&opportunity.stats.routeQuality>=2?"market":"watchtower";
          const cost=quickPrice(city,kind);
          if(buildingUnlocked(kind,state.rank)&&canPay(state.stock,cost)){
            const preview=projectBuilding(city,kind);
            if(preview.gain>0)add({label:projectNames[kind]+" em "+city.name,title:projectNames[kind]+" · "+city.name,
              preview,run:()=>guide.build(city,kind),image:cityArt(kind),cost});
          }
        }
      }
      add({label:"Escolher obra",title:"Construções",note:capital.name,icon:Hammer,run:()=>onBuild(capital)});
      add({label:"Economia",note:"Tesouro e reservas",icon:Coins,run:()=>navigate("world")});
      add({label:"Registros",note:reignDay(state.simulatedHours),icon:BookOpen,run:()=>navigate("council")});
    }
    const tip=fieldDecision?{label:"Decidir em campo",run:goExpedition}:
      balance<-.05?{label:"Comida em queda",run:()=>navigate("world")}:
      ascent?.available?{label:"Ascensão disponível",run:guide.objectives}:
      pending?{label:"Proposta de "+governors[pending.governor].name.split(" ")[0],run:()=>onProposal(pending)}:
      river.current&&!river.goal?{label:river.path?governors.lina.name+" tem novidades":"Pedido na travessia",run:()=>readRiver(true)}:
      firstSteps==="house"?{label:"Abrir 4 vagas na Capital",run:onFirstSteps}:
      housingAction?{label:"Faltam moradias",run:housingAction.run}:
      governorCount<connected?{label:"Há um cargo livre",run:()=>navigate("court")}:
      {label:ascent?"Rumo a "+luxuryLevels[ascent.target]:"Ver seu legado",run:()=>navigate(ascent?"legacy":"council")};
    const sectionArea=!home&&!area&&!managing&&page!=="world"?areaForPage(page):undefined;
    const score=sectionArea&&<AreaScore id={sectionArea} areas={influence.areas}/>;
    const projects=sectionArea&&["military","legacy"].includes(sectionArea)?areaProjects[sectionArea]
      .filter(kind=>buildingUnlocked(kind,state.rank)&&!(sectionArea==="military"&&kind===preparation?.building))
      .map(kind=>({kind,preview:projectBuilding(city,kind)}))
      .filter(item=>item.preview.changes.some(change=>change.id===sectionArea))
      .slice(0,2):[];
    const projectButtons=projects.map(({kind,preview})=><button type="button" className="area-project" key={kind} title={city.name}
            aria-label={"Construir "+projectNames[kind]} onClick={()=>guide.build(city,kind)}>
            <span>{projectNames[kind]}</span><InfluenceGain preview={preview}/><ChevronRight aria-hidden="true"/>
          </button>);
    return <dialog ref={dialog} className="reign-home realm-stage" data-scene={page} data-influence={!!area||undefined} data-managing={managing||undefined} aria-label="Reinado"
      onCancel={event=>{event.preventDefault();back();}}>
      {home&&!area?<CapitalView panorama={panorama}/>:<img key={scene} src={area?images.legacy:scene} alt="" className="stage-landscape"/>}
      <header className="stage-top">
        {area?<button type="button" onClick={back}><ArrowLeft aria-hidden="true"/>Voltar</button>:home?<button type="button" className="stage-brand realm-account" aria-label={onWorlds?"Trocar de Vale":accountStatus}
          onClick={()=>onWorlds?onWorlds():location.assign("./conta.html"+(accountStatus==="Salvar na conta"?"?salvar=1":""))}>
          <CrestMark crest={identity.crest}/><div><strong>{identity.name}</strong>
          <small>{onWorlds?"Meus Vales":accountStatus} ›</small></div></button>:
          <button type="button" onClick={back}><ArrowLeft aria-hidden="true"/>Voltar</button>}
        {!area&&home&&<button className="town-shortcut" type="button" aria-label="Cidades" onClick={()=>navigate("cities")}>
          <Landmark aria-hidden="true"/>Cidades{proposals.length>0&&<b className="town-count" title="Decisões pendentes">{proposals.length}</b>}
        </button>}
        {area?<h2>Influência do reino</h2>:!home&&<h2>{sectionArea?areaLabels[sectionArea]:page==="council"?"Legado":roomTitles[page]}</h2>}
        <RealmStock onHousing={()=>{setInfluenceArea(undefined);guide.manage(fullTown?.stats.city??town.stats.city);}}
          onInfluence={()=>setInfluenceArea(area?undefined:pageArea)}/>
        <div className="stage-top-right">
          {!area&&!home&&<>
          {managing&&!draftPolicy&&<button type="button" onClick={()=>onBuild(city,backToTrade===city.id)}><Hammer aria-hidden="true"/>Construir</button>}
          </>}
        </div>
      </header>
      {influenceArea?<InfluenceScreen score={influence} ascent={ascent} selected={influenceArea} onSelect={setInfluenceArea}
        action={"Abrir "+areaLabels[influenceArea]} onAction={()=>navigate(areaLink[influenceArea])}
        onAscension={()=>navigate("legacy")}/>:<section key={page} ref={content} className="stage-body" data-focus={sectionArea}
          data-room={!home&&page!=="world"&&!managing||undefined}
          aria-label={sectionArea?areaLabels[sectionArea]:destinations[activeRoom]?.label}>
        {!home&&page!=="court"&&page!=="cities"&&constructionReceipt}
        {home&&<>
          <div className="realm-overview">
            <div className="realm-power">
              <RealmSummary tip={tip} towns={cities} balance={balance} state={state} advance={()=>navigate("legacy")}
                society={()=>navigate("society")} economy={()=>navigate("world")}/>
            </div>
            <div className="realm-destinations">
            {onWorlds&&<button type="button" onClick={()=>onOpen("diplomacy")}><Handshake aria-hidden="true"/>Diplomacia</button>}
            <button type="button" className="enter-realm stage-primary" aria-label="Explorar meu reino" onClick={onClose}>
              <Map aria-hidden="true"/>Entrar no mapa<ArrowRight aria-hidden="true"/>
            </button>
            </div>
            {constructionReceipt}
          </div>
          <ProgressionTrail art={cityArt} state={state} economy={cities.map(t=>t.stats)} soloInfluence={soloInfluence} onAction={goal=>{
            const place=cities.find(t=>t.stats.city.id===goal.city)?.stats.city??cities[0]?.stats.city;
            if(goal.action==="found"||goal.action==="storage"){onFound();return;}
            if(goal.action==="ascend"){navigate("legacy");return;}
            if(goal.action==="army"){navigate("expedition");return;}
            if(goal.action==="council"){river.current&&!river.goal?readRiver(true):navigate("court");return;}
            if(goal.action==="governor"){goal.city&&goal.city!=="capital"?onCities(place):navigate("court");return;}
            if(goal.action==="economy"||goal.action==="routes"){navigate("world");return;}
            if(place&&(goal.action==="housing"||goal.action==="water"||goal.action==="supply")){guide.build(place,goal.action==="housing"?"house":goal.action==="water"?"well":"crop");return;}
            onCities(place);
          }}><RealmChoices cards={cards}/></ProgressionTrail>
        </>}
        {page==="society"&&<Society council={council} onPolicy={onPolicy} onOffice={onOffice} onPeople={onPeople} towns={cities} score={score} wellbeing={onWellbeing}
          seats={seats} state={state} onReply={onReply} sync={replySync}
          build={(place,kind)=>guide.build(place,kind)} price={quickPrice}
          chronicle={()=>onCouncil("chronicle")}/>}
        {page==="cities"&&town&&(managing?<section className="stage-story"><h3>{city.name}</h3>{cityDetails(town)}</section>:
          <Infrastructure found={onFound} towns={cities} score={score} open={place=>{setStageCity(place.id);onCities(place);}}
            pending={place=>seats.find(s=>s.city.id===place.id)?.mail.filter(m=>m.proposals.length&&!m.saved).length??0}/>)}
        {page==="court"&&<CouncilRoom onStory={()=>readRiver(true)} onMilitary={()=>navigate("expedition")} seats={seats} state={state} council={council} onReply={onReply} replySync={replySync}
          score={score} onOffice={onOffice}
          onPolicy={onPolicy} onChronicle={()=>onCouncil("chronicle")}/>}
        {page==="world"&&<section className="stage-story">
          <small>{cities.length===1?"Produção da Capital":connected+" de "+cities.length+" cidades ligadas"}</small>
          <h3>{balance>=0?"Colheita em dia":"Falta comida no reino"}</h3>
          <p>{Math.abs(balance)<.05?"A colheita e o consumo estão em equilíbrio.":(balance>0?"Sobram ":"Faltam ")+formatProduction(Math.abs(balance))+" alimentos por hora após o consumo."}</p>
          <div className="stage-actions">
            <button type="button" className="stage-primary" onClick={()=>onCouncil("treasury")}>Tesouro e reservas</button>
            <button type="button" onClick={()=>onCouncil("network")}>Rede de produção</button>
            <button type="button" onClick={()=>onCouncil("proposals")}>Conselho e comércio</button>
          </div>
          {pending?.kind==="market"&&<ReignLink icon={Coins} label="Avaliar venda" detail={costLabel(pending.cost)+" por "+costLabel(pending.reward)} onClick={()=>onProposal(pending)}/>}
          <div className="stage-actions stage-secondary">
            {cities.length===1?<button type="button" onClick={()=>manageTradeCity(city)}>Gerir {city.name}<ChevronRight aria-hidden="true"/></button>:
              <select aria-label="Gerir uma cidade" value="" onChange={event=>{
                const entry=cities.find(item=>item.stats.city.id===event.target.value);
                if(entry)manageTradeCity(entry.stats.city);
              }}><option value="" disabled>Gerir uma cidade</option>{cities.map(({stats:{city}})=><option key={city.id} value={city.id}>{city.name}</option>)}</select>}
            <button type="button" onClick={()=>onOpen("diplomacy")}><Handshake aria-hidden="true"/>Diplomacia</button>
          </div>
        </section>}
        {page==="expedition"&&<Military onFortify={(city,kind)=>guide.build(city,kind)} onArmy={onArmy} towns={cities} state={state} score={score} projects={projectButtons}
          hasGarrison={hasGarrison} onRecruit={onRecruit} art={cityArt}>
          <h4>{preparation?.title??expeditionTitle}</h4>
          {!discovery&&<p>{preparation?.detail??expeditionDetail}</p>}
          {stepButton(preparation??{title:expeditionTitle,detail:expeditionDetail,label:discovery?discovery.showcase?"Ver descoberta":"Escolher onde expor":expeditionAction,run:goExpedition})}
          {discovery&&<div className="stage-actions">
            {openSites.map(site=><button key={site} type="button" onClick={()=>onExplore(site)}>
              <Compass/>{journeys[site].name}
            </button>)}
            {discovery.showcase&&<button type="button" onClick={()=>{const entry=cities.find(item=>item.stats.city.id===discovery.showcase);if(entry)onCities(entry.stats.city);}}>Exposição · {cityName(discovery.showcase)}</button>}
          </div>}
        </Military>}
        {page==="legacy"&&<div className="council-room realm-hall ascension-hall">
          <section className="room-main">
            <div className="council-head"><h3>{goalTitle}</h3></div>
            <img className="rank-preview" src={citadelIllustrations[ascent?.target??artwork]} alt=""/>
            <strong>{unlock??goalProgress}</strong>
          </section>
          <section className="council-roll room-panel">
          {ascent&&<small>{goalProgress}</small>}
          <h3>{objective?.title??(legacyComplete?"Legado consagrado":"Deixe seu legado")}</h3>
          {objective?objective.purpose!=="influence"&&stepDetails(objective):<p>{legacyComplete?"Todas as suas cidades têm uma obra dedicada. Escolha onde planejar o próximo bairro.":
            legacyReady?"A dedicação em "+legacyReady.city.name+" custa "+costLabel(legacyCost)+".":"Reúna dois tipos de marco em uma cidade ligada à Capital."}</p>}
          {ascent?.influence&&!ascent.available&&<div className="goal-influence">
            <img src={influenceSeal} alt=""/>Influência <strong>{influence.total} / {ascent.influence.points}</strong>
            <progress aria-label="Meta de influência" value={Math.min(influence.total,ascent.influence.points)} max={ascent.influence.points}/>
          </div>}
          {objective&&stepButton(objective.purpose==="influence"?{...objective,label:governorCount<connected?"Abrir Governo":"Abrir Sociedade"}:objective)}
          <div className="stage-actions">
            {objective?.run!==guide.objectives&&<button type="button" onClick={guide.objectives}>{ascent?"Ver requisitos":"Ver obras de legado"}</button>}
            {!ascent&&<select aria-label="Projetar bairros" value="" onChange={event=>{
              const entry=cities.find(item=>item.stats.city.id===event.target.value);
              if(entry)onNeighborhoods(entry.stats.city);
            }}><option disabled value="">Projetar bairros em…</option>
              {cities.map(({stats:{city}})=><option key={city.id} value={city.id}>{city.name}</option>)}
            </select>}
          </div>
          </section>
        </div>}
        {page==="council"&&<Legacy onStory={()=>readRiver(true)} points={influence.areas.legacy.score} state={state} towns={cities} score={score} art={cityArt}
          projects={projectButtons.length?projectButtons:state.rank==="rustic"?<button onClick={()=>navigate("legacy")}>Marcos a partir de Próspero<ChevronRight/></button>:null}
          book={()=>onOpen("book")} chronicle={()=>onCouncil("chronicle")} discovery={onDiscovery} ascent={()=>navigate("legacy")}/>}
      </section>}
      {readingRiver&&<RiverStory onPeople={onPeople} story={river} choose={onRiver} close={()=>readRiver(false)}
        error={replySync?.decisionError} pending={replySync?.pendingDecisions}
        pursue={goal=>{
          readRiver(false);
          if(goal==="governor")navigate("court");
          else if(goal==="city")cities.length===1?onFound():onCouncil("network");
          else guide.build(capital,goal);
        }}/>}
      <RealmTabs active={page} onPage={target=>{
        setBackToTrade(undefined);setSelectedCity(undefined);navigate(target);
      }}/>
    </dialog>;
  }
  return <dialog ref={dialog} className="reign-home" data-interface={mode} data-art-preview={artPreview||undefined} data-art-edition={artEdition||undefined} data-refined={refined||undefined} data-continuity={continuity||undefined} data-crown={premium||undefined} data-rank={state.rank} aria-label="Reinado"
    onCancel={event=>{event.preventDefault();onClose();}}>
    {premium?<header className="reign-crown-header">
      <div className="reign-crown-identity"><CrestMark crest={identity.crest}/><div>
        <h2>{identity.name}</h2><small>{[identity.sovereign,luxuryLevels[state.rank],reignDay(state.simulatedHours)].filter(Boolean).join(" · ")}</small>
      </div></div>
      <button className="reign-crown-stock" type="button" aria-label="Ver Economia" onClick={()=>navigate("world")}>
        {cityResources.map(resource=><span key={resource} title={resources[resource]} aria-label={resources[resource]+" "+formatProduction(state.stock[resource])}>
          <ResourceMark resource={resource}/><strong>{formatProduction(state.stock[resource])}</strong>
        </span>)}
      </button>
      <button className="reign-command-map" type="button" aria-label="Explorar meu reino" onClick={onClose}><Map aria-hidden="true"/> <span>Explorar meu reino</span></button>
    </header>:mode?<header className="reign-command-heading">
      <CrestMark crest={identity.crest}/><div><h2>{identity.name}</h2><small>{luxuryLevels[state.rank]} · {cities[0]?.stats.city.name}</small></div>
      {page!=="today"&&<button type="button" onClick={()=>onPage("today")}><ArrowLeft/> Painel</button>}
      <button className="reign-command-map" type="button" onClick={onClose}><Map/> Explorar meu reino</button>
    </header>:<aside className="reign-home-sidebar">
      <header className="reign-home-heading">
        <CrestMark crest={identity.crest}/>
        <div><strong title={identity.name}>{identity.name}</strong><small>{luxuryLevels[state.rank]}</small></div>
      </header>
      <nav aria-label="Seções do reinado" className="reign-home-nav">
        {(Object.keys(sections) as (keyof typeof sections)[]).map(id=>{
          const {label,icon:Icon}=sections[id];
          return <button type="button" key={id} aria-current={id===page?"page":undefined}
            onClick={()=>{onPage(id);content.current?.scrollTo(0,0);}}><Icon aria-hidden="true"/>{label}</button>;
        })}
      </nav>
      <button className="reign-home-map" type="button" onClick={onClose} autoFocus><Map aria-hidden="true"/> Mapa</button>
    </aside>}
    {premium&&<nav className="reign-crown-nav" aria-label="Áreas do reino">
      {crownPages.map((id,index)=>{
        const {label,icon:Icon,signal,detail}=destinations[index];
        return <button key={id} type="button" aria-label={label} aria-description={detail} data-area={id}
          aria-current={index===activeRoom?"page":undefined} data-live={artEdition&&id==="expedition"&&Boolean(expedition)||undefined} data-signal={signal||undefined}
          onClick={()=>navigate(id)}>
          {(!artEdition||index===activeRoom)&&<img src={crownRoomArt[id]} alt=""/>}<Icon aria-hidden="true"/><span><strong>{label}</strong><small>{areaStatus[index]}</small></span>
        </button>;
      })}
    </nav>}
    <section ref={content} className="reign-home-content" data-page={page}
      aria-label={premium?destinations[activeRoom]?.label:mode&&page==="world"?"Economia":sections[page as keyof typeof sections]?.label}>
      {constructionReceipt}
      {unified&&page in roomTitles&&!(artEdition&&page==="world")&&<header className="reign-area-heading">
        <h3>{roomTitles[page as keyof typeof roomTitles]}</h3>
        {page==="cities"&&cities.length<5&&<button type="button" onClick={onFound}><Flag aria-hidden="true"/> Fundar cidade</button>}
      </header>}
      {premium&&page==="today"&&<>
        <div className="reign-crown-lead">
          <article className="reign-crown-estate">
            <button className="reign-crown-capital" type="button" aria-label={"Gerir "+(capital?.name??"Capital")} disabled={!capital} onClick={()=>capital&&onCity(capital)}>
              <span><strong>{capital?.name??"Capital"}</strong><small>{population} moradores no reino</small></span><ArrowRight aria-hidden="true"/>
            </button>
            <img src={citadelIllustrations[artwork]} alt={"Castelo · "+luxuryLevels[artwork]}/>
            <button type="button" onClick={()=>navigate("cities")}>{cities.length===1?"1 cidade":cities.length+" cidades"} <ArrowRight aria-hidden="true"/></button>
          </article>
          <section className="reign-crown-dispatches" aria-label="Ações disponíveis">
            {orderedActions.slice(0,2).map(action=><button key={action.title} type="button" aria-label={action.label}
              data-attention={action.attention??"plan"}
              aria-description={[action.title,action.detail,action.impact].filter(Boolean).join(". ")} onClick={action.run}>
              {action.portrait?<img src={governors[action.portrait].portrait} alt={governors[action.portrait].name}/>:
                action.art?<img className="reign-dispatch-place" src={action.art} alt=""/>:<Flag aria-hidden="true"/>}
              <span>{(!refined||action.attention==="decision")&&<em>{attention[action.attention??"plan"]}</em>}<strong>{action.title}</strong><small>{action.detail}</small>
                {action.impact&&<small className="reign-dispatch-impact">{action.impact}</small>}
                <b>{action.label} <ArrowRight aria-hidden="true"/></b></span>
            </button>)}
          </section>
        </div>
        {recentTrade&&<button className="reign-crown-outcome" type="button" onClick={()=>onCouncil("chronicle")}>
          <Coins aria-hidden="true"/> {cityName(recentTrade.cityId)} concluiu a venda · +{costLabel(recentTrade.reward)}
        </button>}
        <div className="reign-crown-foot">
          <button type="button" onClick={()=>navigate("court")}><UsersRound aria-hidden="true"/>
            <span>{governorCount?governorCount+(governorCount===1?" governador":" governadores"):"Nomear governador"}</span>
            {cities.flatMap(item=>{const id=council[item.stats.city.id]?.governor;return id?[<img key={id} src={governors[id].portrait} alt={governors[id].name}/>]:[];})}
          </button>
          <button type="button" onClick={()=>onCouncil("chronicle")}><ScrollText aria-hidden="true"/> {state.visit?"Ler despacho":"Crônica"}</button>
          <button type="button" onClick={()=>onOpen("book")}>Livro do Reinado</button>
        </div>
        {proposalsInCouncil.length>0&&<ul className="reign-crown-choices" aria-label="Outras propostas">
          {proposalsInCouncil.map(item=><li key={item.cityId+":"+item.kind}><ReignLink icon={ScrollText}
            label={decisionTitle(item.kind)+" · "+cityName(item.cityId)} detail={costLabel(item.cost)} onClick={()=>onProposal(item)}/></li>)}
        </ul>}
      </>}
      {mode&&!premium&&page==="today"&&<div className="reign-command-body">
        <section className="reign-command-priorities" aria-label="Ações disponíveis">
          {actions.slice(0,mode==="agenda"?1:2).map(action=><button key={action.title} className="reign-command-next" type="button" onClick={action.run} aria-label={action.label} aria-description={action.title+". "+action.detail}>
            <div><strong>{action.title}</strong><small>{action.detail}</small></div><span className="reign-command-cta">{action.label}<ArrowRight aria-hidden="true"/></span>
          </button>)}
        </section>
        <div className="reign-command-destinations">
          {destinations.map(({label,detail,icon,run,signal})=><ReignLink key={label} icon={icon} label={label} detail={detail} onClick={run} signal={signal}/>)}
        </div>
      </div>}
      {!mode&&page==="today"&&<>
        <div className="reign-home-opportunities">
          {proposal?<Opportunity image={proposal.kind==="works"?reignScenes.works:images.council} title={decisionTitle(proposal.kind)} action="Ler proposta" onClick={()=>onCouncil("proposals")}>
            {governors[proposal.governor].name} propõe a medida para {cities.find(city=>city.stats.city.id===proposal.cityId)?.stats.city.name??"a cidade"}. {costLabel(proposal.cost)}.
          </Opportunity>:route?<Opportunity image={images.trade} title={route.title+" · "+route.city.name} action="Ver rede de cidades"
            onClick={()=>onCouncil("network")}>{route.reason}</Opportunity>:
            localWork?<Opportunity image={reignScenes.works} title={localWork.title} action={"Construir em "+localWork.city.name}
              onClick={()=>onBuild(localWork.city)}>{localWork.reason}</Opportunity>:
            <Opportunity image={images.realm} title={canFound?"Fundar cidade":"Especialização das cidades"}
              action={canFound?"Explorar o Vale":"Comparar cidades"} onClick={canFound?onFound:()=>onPage("cities")}>
              {canFound?"Escolha um terreno para fundar um povoado e ligá-lo ao reino.":
                "Veja quem abastece o reino, onde o comércio prospera e quem já reúne patrimônio."}
            </Opportunity>}
          <Opportunity image={fieldDecision||expedition?.choice||discovery?reignScenes.fieldwork:images.expedition} title={expeditionTitle}
            action={expeditionAction} onClick={goExpedition}>
            {expeditionDetail}
          </Opportunity>
        </div>
        {state.visit&&<button className="reign-home-dispatch" type="button" onClick={()=>onCouncil("chronicle")}>
          <ScrollText aria-hidden="true"/> Ler despacho
        </button>}
      </>}
      {page==="cities"&&<>
        {!unified&&cities.length<5&&<div className="reign-home-section-actions"><button type="button" onClick={onFound}>Fundar cidade</button></div>}
        <ul className="reign-home-cities" aria-label={artPreview?"Cidades do reino":undefined}>
          {cities.map(entry=>{
            const {stats,status,balance}=entry;
            const city=stats.city;
            const policy=council[city.id];
            const {title,key,Icon}=cityRole(entry,policy?.priority);
            const governor=policy?.governor;
            const expanded=selectedCity===city.id;
            const illustration=unified?(key==="crown"?citadelIllustrations[artwork]:cityArt(roleBuildings[key])):undefined;
            return <li key={city.id} data-city-role={key} data-city-expanded={continuity&&expanded||undefined}>
              <div className="reign-home-city-row">
                {artPreview&&<img src={key==="crown"?images.book:key==="craft"?reignScenes.works:images.trade} className="crown-city-scenery" alt=""/>}
                <button className="reign-home-city-name" type="button" aria-expanded={expanded}
                  onClick={()=>setSelectedCity(expanded?undefined:city.id)}>
                  {illustration?<img className="reign-city-illustration" src={illustration} alt="" onError={event=>{event.currentTarget.hidden=true;}}/>:<Icon aria-hidden="true"/>}
                  <span><strong>{city.name}</strong><small>{title}</small>
                  {refined&&<small className="crown-city-population" aria-label={Math.floor(status.population)+" de "+status.capacity+" vagas de moradia ocupadas"}>
                    <UsersRound aria-hidden="true"/>{Math.floor(status.population)}/{status.capacity}
                  </small>}</span>
                </button>
                <dl className="reign-home-city-output" aria-label={"Produção por hora de "+city.name}>
                  {cityResources.map(resource=><div key={resource}>
                    <dt><ResourceMark resource={resource}/><span>{resources[resource]}/h</span></dt>
                    <dd data-zero={status[resource]===0||undefined}>{formatProduction(status[resource])}</dd>
                  </div>)}
                </dl>
                <div className="reign-home-city-actions">
                  <button type="button" aria-label={"Visitar "+city.name} onClick={()=>onCity(city)}><Map aria-hidden="true"/>Mapa</button>
                  <button type="button" aria-label={"Construir em "+city.name} onClick={()=>onBuild(city,backToTrade===city.id)}><Hammer aria-hidden="true"/>Construir</button>
                </div>
              </div>
              {expanded&&cityDetails(entry)}</li>;
          })}
        </ul>
      </>}
      {page==="council"&&<>
        <div className="reign-home-opportunities">
          <Opportunity image={images.council} title={proposal?decisionTitle(proposal.kind):"Obras e comércio"}
            action="Abrir propostas" onClick={()=>onCouncil("proposals")}>
            {proposal?governors[proposal.governor].name+" · "+costLabel(proposal.cost):"Propostas dos governadores e trocas disponíveis."}
          </Opportunity>
          <div className="reign-home-links">
            <ReignLink icon={UsersRound} label="Corte" detail="Governadores e heróis" onClick={()=>onOpen("court")}/>
            <ReignLink icon={ScrollText} label="Crônica" detail="Despachos e decisões anteriores" onClick={()=>onCouncil("chronicle")}/>
          </div>
        </div>
      </>}
      {artPreview&&page==="court"&&<div className="crown-court-gallery">
        <article className="crown-court-spotlight">
          <img className="crown-spotlight-backdrop" src={images.legacy} alt=""/>
          {courtHeroId&&courtHero?<><img className="crown-court-portrait" src={courtHero.portrait} alt=""/>
            <div className="crown-court-copy">
              <small>{courtHero.skill}{courtSpotlight?" · "+courtSpotlight.city.name:""}</small>
              <h4>{courtHero.name}</h4>
              <p>{courtHero.description}</p>
              {refined&&courtSpotlight&&<p className="crown-mandate-focus"><strong>Mandato</strong> {priorities[council[courtSpotlight.city.id]!.priority]}</p>}
              <div className="crown-art-actions">
                <button className="crown-art-primary" type="button" aria-label={"Ver perfil de "+courtHero.name} onClick={()=>onGovernor(courtHeroId)}>Ver perfil</button>
                {courtSpotlight?<button type="button" onClick={()=>manageCity(courtSpotlight.city)}>Prioridades e gastos</button>:
                  <button type="button" onClick={()=>onOpen("court")}>Todos os personagens</button>}
              </div>
            </div>
          </>:<div className="crown-court-copy"><h4>Escolher governador</h4><button className="crown-art-primary" type="button" onClick={()=>onOpen("court")}>Conhecer a Corte</button></div>}
        </article>
        {assignments.length>0&&<div className="crown-court-lineup" role="group" aria-label="Governadores em exercício">
          {assignments.map(({governor,city})=><button key={governor} type="button" aria-label={governors[governor].name} aria-pressed={courtSpotlight?.governor===governor} onClick={()=>setFeaturedGovernor(governor)}>
            <img src={governors[governor].portrait} alt=""/><span>{governors[governor].name.split(" ")[0]}<small>{city.name}</small></span>
          </button>)}
          <button className="crown-court-all" type="button" onClick={()=>onOpen("court")}><UsersRound aria-hidden="true"/> Todos os personagens</button>
        </div>}
      </div>}
      {premium&&!artPreview&&page==="court"&&<div className="reign-crown-room">
        <div className="reign-crown-room-title">{!unified&&<h3>Mandatos</h3>}<button type="button" onClick={()=>onOpen("court")}>{unified?"Todos os personagens":"Abrir Corte"}</button></div>
        <ul className="reign-crown-roster">
          {cities.map(({stats})=>{
            const city=stats.city, policy=council[city.id], id=policy?.governor;
            const hero=id?governors[id]:undefined;
            return <li key={city.id}>
              {hero?(unified?<button type="button" className="reign-roster-portrait" aria-label={"Ver perfil de "+hero.name} onClick={()=>onGovernor(id)}>
                <img src={hero.portrait} alt=""/>
              </button>:<img src={hero.portrait} alt=""/>):<UsersRound aria-hidden="true"/>}
              <div><strong>{hero?.name??"Sem governador"}</strong><small>{city.name}{hero?" · "+priorities[policy.priority]+" · "+hero.skill:""}</small>
                {hero&&!unified&&<small>{hero.description}</small>}</div>
              {hero?<button type="button" aria-label={"Prioridades e gastos de "+city.name}
                onClick={()=>{setSelectedCity(city.id);navigate("cities");}}>Prioridades e gastos</button>:
                <button type="button" aria-label={"Nomear governador em "+city.name} onClick={unified?()=>onOpen("court"):()=>onCity(city)}>Nomear</button>}
            </li>;
          })}
        </ul>
      </div>}
      {premium&&page==="expedition"&&<div className="reign-crown-room">
        <article className="reign-crown-feature">
          <img src={artPreview&&expedition?.mission==="spring"?images.trade:
            artPreview&&expedition?.mission==="abbey"?images.legacy:
            fieldDecision||discovery?reignScenes.fieldwork:images.expedition} alt=""/>
          <div>{artPreview&&<small className="crown-expedition-status"><Compass aria-hidden="true"/> {discovery?"Descoberta":fieldDecision?"Decisão em campo":expedition?(refined?expedition.choice?"Em retorno":"A caminho":"Expedição em curso"):"Locais de exploração"}</small>}
            <h3>{expeditionTitle}</h3><p>{expeditionDetail}</p>
            {discovery?.showcase&&(unified?<button className="reign-exhibit-city" type="button" onClick={()=>{
              setSelectedCity(discovery.showcase);navigate("cities");
            }}><Landmark aria-hidden="true"/> Em exposição em {cityName(discovery.showcase)}</button>:
              <small>Em exposição em {cityName(discovery.showcase)}</small>)}
            <button type="button" onClick={goExpedition}>
              {discovery?(discovery.showcase?"Ver descoberta":"Escolher onde expor"):fieldDecision?"Decidir na expedição":hasGarrison?expeditionAction:"Ver requisitos do Quartel"}
            </button>
          </div>
        </article>
        {!unified&&!expedition&&discovery&&openSites.length>0&&<ReignLink icon={Compass} label="Explorar outro sítio"
          detail={openSites.map(id=>journeys[id].name).join(" · ")} onClick={()=>onExplore(openSites[0])}/>}
        {unified&&!expedition&&discovery&&openSites.length>0&&<div className="reign-expedition-sites" aria-label="Sítios disponíveis">
          {openSites.map(id=><button type="button" key={id} aria-label={journeys[id].name} aria-description={artEdition?luxuryLevels[journeys[id].rank]:undefined} onClick={()=>onExplore(id)}>
            {artPreview&&<img src={id==="spring"?reignScenes.town:id==="abbey"?images.legacy:images.expedition} alt=""/>}
            <Compass aria-hidden="true"/><span>{journeys[id].name}{artEdition&&<small>{luxuryLevels[journeys[id].rank]}</small>}</span><ArrowRight aria-hidden="true"/>
          </button>)}
        </div>}
        {!hasGarrison&&!expedition&&!discovery&&capital&&<ReignLink icon={Hammer} label="Construir na Capital"
          detail="O Quartel fica disponível no patamar Nobre" onClick={()=>onBuild(capital)}/>}
      </div>}
      {mode&&page==="world"&&<div className="reign-command-economy">
        {mode!=="coroa"&&<dl aria-label="Reservas do reino">{cityResources.map(resource=><div key={resource}>
          <dt><ResourceMark resource={resource}/>{resources[resource]}</dt><dd>{formatProduction(state.stock[resource])}</dd>
        </div>)}</dl>}
        {artPreview&&!artEdition&&<header className="crown-economy-banner">
          <img src={images.trade} alt=""/><div>
            <span><Wheat aria-hidden="true"/><strong>{formatProduction(Math.abs(network.supply-network.demand))}</strong><small>{network.supply>=network.demand?"Excedente de alimentos/h":"Déficit de alimentos/h"}</small></span>
            <span><Route aria-hidden="true"/><strong>{connected}/{cities.length}</strong><small>Cidades ligadas à Capital</small></span>
          </div>
        </header>}
        {premium&&!artPreview&&<div className="reign-crown-economy-flow">
          <span><Wheat aria-hidden="true"/> <strong>{formatProduction(Math.abs(network.supply-network.demand))}</strong>{" "}
            alimentos/h {network.supply>=network.demand?"de saldo nas cidades ligadas":"de déficit nas cidades ligadas"}</span>
          <span><Route aria-hidden="true"/> {connected}/{cities.length} ligadas à Capital</span>
        </div>}
        {unified&&!artEdition&&network.ties.length>0&&<ul className="reign-economy-routes" aria-label="Rotas de abastecimento">
          {network.ties.map(({from,to,quantity})=><li key={from.id+":"+to.id}>
            <button type="button" onClick={()=>{setSelectedCity(from.id);navigate("cities");}}>{from.name}</button>
            <span><Wheat aria-hidden="true"/>{formatProduction(quantity)==="0"?"<0,1":formatProduction(quantity)}/h<ArrowRight aria-hidden="true"/></span>
            <button type="button" onClick={()=>{setSelectedCity(to.id);navigate("cities");}}>{to.name}</button>
          </li>)}
        </ul>}
        {premium&&pending?.kind==="market"&&<section className="reign-crown-trade-choice" aria-label="Escolha comercial">
          <div><strong>{cityName(pending.cityId)} · Oferta de {governors[pending.governor].name.split(" ")[0]}</strong>
            <small>Vendendo, ficam {formatProduction(state.stock.food-pending.cost.food)} alimentos e entram {formatProduction(pending.reward.gold)} ouro. Reserva protegida de {formatProduction(state.reserve.food)} alimentos.</small></div>
          <button type="button" onClick={()=>onProposal(pending)}>Avaliar venda</button>
          <button type="button" onClick={()=>onCouncil("treasury")}>Ajustar reservas</button>
        </section>}
        {artEdition&&tradeEntry&&<div className="crown-trade-spread">
          <section className="crown-trade-chart" aria-label="Relações entre cidades">
            <div className="crown-trade-chart-title"><h3>Rede do Vale</h3><span>{connected}/{cities.length} ligadas</span></div>
            <div className="crown-trade-nodes" role="group" aria-label="Escolher cidade da rede">
              {cities.map(entry=>{
                const city=entry.stats.city;
                const {Icon,key}=cityRole(entry,council[city.id]?.priority);
                const image=key==="crown"?citadelIllustrations[artwork]:cityArt(roleBuildings[key]);
                return <button type="button" key={city.id} aria-pressed={city.id===tradeEntry.stats.city.id}
                  data-hub={key==="crown"||undefined} data-connected={entry.status.connected}
                  onClick={()=>setTradeCity(city.id)}>
                  {image?<img src={image} alt=""/>:<Icon aria-hidden="true"/>}
                  <strong>{city.name}</strong>
                  <small>{!entry.status.connected?"Isolada":entry.outgoing>0?"Fornece":entry.incoming>0?"Recebe":"Ligada"}</small>
                </button>;
              })}
            </div>
          </section>
          <section className="crown-trade-detail" aria-label="Abastecimento da cidade">
            <div className="crown-trade-detail-top"><div><h3>{tradeEntry.stats.city.name}</h3>
              <small>{cityRole(tradeEntry,council[tradeEntry.stats.city.id]?.priority).title}</small></div>
              <button type="button" onClick={()=>manageTradeCity(tradeEntry.stats.city)} aria-label={"Gerir "+tradeEntry.stats.city.name}><Landmark aria-hidden="true"/> Gerir</button></div>
            <dl className="crown-trade-balance">
              <div><dt>Produz</dt><dd><ResourceMark resource="food"/>{formatProduction(tradeEntry.status.food)}/h</dd></div>
              <div><dt>Consome</dt><dd><ResourceMark resource="food"/>{formatProduction(tradeEntry.status.demand)}/h</dd></div>
              <div><dt>{tradeEntry.balance>=0?"Excedente":"Déficit local"}</dt><dd>{formatProduction(Math.abs(tradeEntry.balance))}/h</dd></div>
              {refined&&<div className="crown-trade-other"><dt>Outras produções</dt><dd>
                <span aria-label={formatProduction(tradeEntry.status.materials)+" materiais por hora"}><ResourceMark resource="materials"/>{formatProduction(tradeEntry.status.materials)}/h</span>
                <span aria-label={formatProduction(tradeEntry.status.gold)+" ouro por hora"}><ResourceMark resource="gold"/>{formatProduction(tradeEntry.status.gold)}/h</span>
              </dd></div>}
            </dl>
            {tradeTies.length>0?<ul className="crown-trade-transfers" aria-label="Transferências de alimentos">
              {tradeTies.map(({from,to,quantity})=>{
                const sends=from.id===tradeEntry.stats.city.id;
                const partner=sends?to:from;
                return <li key={partner.id}><button type="button" onClick={()=>setTradeCity(partner.id)}>
                  {sends?<ArrowRight aria-hidden="true"/>:<ArrowLeft aria-hidden="true"/>}
                  <span>{sends?"Envia a ":"Recebe de "}<strong>{partner.name}</strong></span>
                  <span>{formatProduction(quantity)==="0"?"<0,1":formatProduction(quantity)}/h</span>
                </button></li>;
              })}
            </ul>:<p>{tradeEntry.status.connected?"Sem transferências de alimentos em curso.":"Sem ligação com a Capital."}</p>}
            {tradeEntry.reserve>0&&<small>{formatProduction(tradeEntry.reserve)} alimentos do tesouro</small>}
            {refined&&tradeEntry.uncovered>=.05&&<p className="crown-trade-shortage">Faltam {formatProduction(tradeEntry.uncovered)} alimentos na próxima hora.</p>}
            {refined&&tradeEntry.status.commercialBonus>0&&<small> · +{formatProduction(tradeEntry.status.commercialBonus)} ouro/h pela rota comercial</small>}
          </section>
        </div>}
        {unified&&!artEdition&&<ul className="reign-economy-ledger" aria-label="Produção das cidades">
          {cities.map(entry=>{
            const {stats:{city},status}=entry;
            const {Icon,key}=cityRole(entry,council[city.id]?.priority);
            const artworkUrl=artPreview?(key==="crown"?citadelIllustrations[artwork]:cityArt(roleBuildings[key])):undefined;
            return <li key={city.id}><button type="button"
              aria-description={artPreview&&!status.connected?"Sem ligação com a Capital":undefined}
              onClick={()=>manageCity(city)}>
              {artworkUrl?<img className="crown-economy-town" src={artworkUrl} alt=""/>:<Icon aria-hidden="true"/>}
              <strong>{city.name}</strong>
              {cityResources.map(resource=><span key={resource} aria-label={resources[resource]+" por hora"}>
                <ResourceMark resource={resource}/>{formatProduction(status[resource])}
              </span>)}
              <ArrowRight aria-hidden="true"/>
            </button></li>;
          })}
        </ul>}
        <div className="reign-command-destinations">
          <ReignLink icon={Coins} label="Tesouro e reservas" onClick={()=>onCouncil("treasury")}/>
          <ReignLink icon={Route} label="Rede de produção" detail={supplier?supplier.stats.city.name+" abastece a rede":undefined} onClick={()=>onCouncil("network")}/>
          <ReignLink icon={Store} label={artEdition?"Conselho e comércio":"Propostas comerciais"} onClick={()=>onCouncil("proposals")}/>
          <ReignLink icon={Handshake} label="Diplomacia" onClick={()=>onOpen("diplomacy")}/>
        </div>
      </div>}
      {!mode&&page==="world"&&<>
        <div className="reign-home-opportunities">
          <Opportunity image={images.trade} title="Comércio do Vale"
            action="Ver rede de cidades" onClick={()=>onCouncil("network")}>
            {supplier&&tradingTown?supplier.stats.city.name+" gera excedente. "+tradingTown.stats.city.name+
              (tradingTown.status.commercialBonus>0?" ganha com a rota pavimentada.":" pode ganhar com uma rota pavimentada."):
              "Produção, reservas e ligações entre suas cidades."}
          </Opportunity>
          <div className="reign-home-links">
            <ReignLink icon={Shield} label="Abrir Quartel" detail={state.adventure.order?"Expedição em curso":state.adventure.crews.length?
              state.adventure.crews.map(id=>crews[id].name).join(" e "):hasGarrison?"Preparar destacamento":"Disponível no Nobre"}
              onClick={()=>onOpen("expedition")}/>
            <ReignLink icon={Handshake} label="Diplomacia" detail="Soberanos, comércio e cooperação" onClick={()=>onOpen("diplomacy")}/>
          </div>
        </div>
      </>}
      {premium&&page==="legacy"&&<div className="reign-crown-room">
        <article className="reign-crown-feature reign-crown-ascension">
          {artPreview&&<img className="crown-ascension-backdrop" src={images.realm} alt=""/>}
          <img src={citadelIllustrations[ascent?.target??artwork]} alt=""/>
          <div><h3>{ascent?"Rumo ao "+luxuryLevels[ascent.target]:"Patrimônio Imperial"}</h3>
            <p>{ascent?ascent.qualified+" de "+ascent.cities+" cidades aptas"+(ascent.influence?" · "+ascent.influence.total+"/"+ascent.influence.points+" de influência":" para a rota regional"):state.legacyCities.length+" de "+cities.length+" cidades com legado dedicado"}</p>
            {unified&&<progress aria-label={ascent?"Cidades aptas":"Cidades com legado"}
              value={ascent?Math.min(ascent.qualified,ascent.cities):state.legacyCities.length} max={ascent?.cities??cities.length}/>}
            {ascent?.compact&&<small>Reino de três cidades · {Math.min(ascent.compact.qualified,ascent.compact.cities)}/{ascent.compact.cities} com {ascent.compact.satisfaction}% de satisfação e serviços variados</small>}
            {ascent?.specialized&&<small>Reino especializado · {Math.min(ascent.qualified,ascent.specialized.cities)}/{ascent.specialized.cities} cidades aptas · comércio, produção ou patrimônio</small>}
            {ascent&&<small>{refined?"Custo da ascensão · ":""}{costLabel(ascent.cost)}</small>}
            {legacyReady&&<small>{legacyReady.city.name} pode dedicar uma obra · {costLabel(legacyCost)}</small>}
            <button type="button" onClick={()=>onCouncil("ascension")}>{ascent?.available?"Celebrar ascensão":ascent?"Ver requisitos":"Ver obras de legado"}</button>
          </div>
        </article>
        {artPreview&&<ol className="crown-era-track" aria-label="Patamares do reino">
          {(Object.keys(luxuryLevels) as Luxury[]).map(level=>{
            const current=state.rank===level;
            const upcoming=ascent?.target===level;
            return <li key={level} data-next={upcoming||undefined} aria-current={current?"step":undefined}>
              <img src={citadelIllustrations[level]} alt=""/>
              <span>{luxuryLevels[level]}</span>
              {(current||upcoming)&&<small>{current?"Atual":"Próximo"}</small>}
            </li>;
          })}
        </ol>}
        {ascent?.paths&&<ul className="reign-crown-roster" aria-label="Caminhos de ascensão">
          {ascent.paths.map(path=><li key={path.id}><Flag aria-hidden="true"/><div><strong>{path.name}</strong><small>{path.detail}</small></div>
            <span>{path.ready?"Cumprido":"Em aberto"}</span></li>)}
        </ul>}
        {!ascent&&<section aria-label="Projetos urbanos do reino" className="reign-command-destinations">
          {cities.map(({stats:{city}})=>{
            const options=neighborhoodOptions(city);
            return <ReignLink key={city.id} icon={Landmark} label={"Projetar bairros em "+city.name}
              detail={options.length?options.join(" · "):"Ver marcos e planejar no mapa"} onClick={()=>onNeighborhoods(city)}/>;
          })}
        </section>}
        {ascent&&<ul className="reign-crown-roster">
          {ascent.cityProgress.filter(item=>!item.ready).map(item=><li key={item.city.id}><Landmark aria-hidden="true"/>
            <div><strong>{item.city.name}</strong><small>{[
              !item.connected&&"Falta ligação",item.population<6&&item.population+"/6 moradores",
              item.satisfaction<ascent.satisfaction-.001&&formatProduction(item.satisfaction)+"/"+ascent.satisfaction+"% de satisfação",
            ].filter(Boolean).join(" · ")}</small></div>
            <button type="button" aria-label={"Visitar "+item.city.name} onClick={()=>onCity(item.city)}>Mapa</button>
          </li>)}
        </ul>}
      </div>}
      {!premium&&page==="legacy"&&<>
        <div className="reign-home-measures">
          <p><strong>{cities.filter(city=>city.status.connected).length}/{cities.length}</strong> cidades ligadas à Capital</p>
          <p><strong>{cities.filter(city=>city.roles.includes("Comércio")).length}</strong> com comércio</p>
          <p><strong>{state.legacyCities.length}</strong> com obras de legado</p>
        </div>
        <div className="reign-home-opportunities">
          <Opportunity image={images.legacy} title={ascent?"Caminho para "+luxuryLevels[ascent.target]:"Patrimônio Imperial"}
            action={ascent?"Ver ascensão":"Ver obras de legado"} onClick={()=>onCouncil("ascension")}>
            {ascent?ascent.qualified+" de "+ascent.cities+" cidades qualificadas.":
              state.legacyCities.length===cities.length?"Todas as cidades já dedicaram suas grandes obras.":"Dedique uma grande obra em uma cidade com patrimônio."}
          </Opportunity>
          <Opportunity image={images.book} title="Livro do Reinado" action="Abrir Livro" onClick={()=>onOpen("book")}>
            {discovery?.showcase?expeditionTitle+" · Exposição em "+(cities.find(city=>city.stats.city.id===discovery.showcase)?.stats.city.name??"uma cidade do Vale")+".":
              "Releia os marcos e as descobertas que formaram a história do Vale."}
          </Opportunity>
        </div>
      </>}
    </section>
  </dialog>;
}
