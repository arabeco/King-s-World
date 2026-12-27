import {requestContact} from "./requestPeople";
import {residentName} from "./encounters";
import {storyReason} from "./campaign";
import {bondOf} from "./morale";
import {MoraleBar} from "./MoraleBar";

import {governorsFor} from "./governance";
import {useState,type ReactNode} from "react";
import {BookOpen,Check,ChevronLeft,ChevronRight,Compass,Crown,Flag,LockKeyhole,ScrollText,Smile,Swords,X} from "lucide-react";
import {buildingUnlocked,canApproveMandate,costLabel,decisionTitle,type Campaign,type cityNetwork,type realmInfluence,type InfluenceArea,canPay,formatProduction} from "./campaign";
import {type City} from "./cities";
import {maxSettlements} from "./foundation";
import {benefits,townType,townTypes} from "./cityType";
import {type Crew,crews,crewUnlocked,discoveries,journeyIds,type Journey} from "./expeditions";
import {isCityRequest,type Seat} from "./councilDesk";
import type {GuidedBuilding} from "./reignGuide";
import {eventTitle,reignDay,reignTitles} from "./reignHistory";
import {luxuryLevels,name,type Kind} from "./valley";
import {Speech,useAudience,Requests,type AudienceProps,type RoomActions} from "./CouncilRoom";
import {seals,areaLabels,peopleSeal} from "./RealmInfluence";
import {ResourceCost,ResourceMark} from "./ResourceMark";
import "./realm-rooms.css";
import "./room-scenes.css";

const scenes={
  families:new URL("../../public/images/cenas-cozy/familias.jpg",import.meta.url).href,
  fair:new URL("../../public/images/cenas-cozy/feira.jpg",import.meta.url).href,
  square:new URL("../../public/images/cenas-cozy/praca.jpg",import.meta.url).href,
  works:new URL("../../public/images/cenas-cozy/obra.jpg",import.meta.url).href,
  caravan:new URL("../../public/images/cenas-cozy/caravana.jpg",import.meta.url).href,
  journey:new URL("../../public/images/cenas-cozy/expedicao.jpg",import.meta.url).href,
  discovery:new URL("../../public/images/cenas-cozy/descoberta.jpg",import.meta.url).href,
  camp:new URL("../../public/images/cenas-cozy/mapa-acampamento.jpg",import.meta.url).href,
  foundation:new URL("../../public/images/cenas-cozy/fundacao.jpg",import.meta.url).href,
  scouts:new URL("../../public/images/troop-scouts.jpg",import.meta.url).href,
  riders:new URL("../../public/images/military-explore.jpg",import.meta.url).href,
  guard:new URL("../../public/images/troop-royal-guard.jpg",import.meta.url).href,
  wonder:new URL("../../public/images/wonder-city-100.jpg",import.meta.url).href,
};


type Town=ReturnType<typeof cityNetwork>["cities"][number];
type Panel={score:ReactNode;projects:ReactNode};
type Art=(kind:Kind)=>string|undefined;
export function AreaScore({id,areas}:{id:InfluenceArea;areas:ReturnType<typeof realmInfluence>["areas"]}){
  const [anchor,focus]=useState<HTMLButtonElement>();
  const area=areas[id];
  const close=()=>focus(undefined);
  return <>
    <button className="room-score" aria-label={"Pontos de "+areaLabels[id]} onClick={e=>focus(e.currentTarget)}>
      <img src={seals[id]} alt=""/>{area.score} / 500
    </button>
    {anchor&&<Speech anchor={anchor} close={close} label={"Influência de "+areaLabels[id]}>
      <div className="talk-head"><img src={seals[id]} alt=""/><div><strong>{areaLabels[id]}</strong><small>{area.score} / 500</small></div>
        <button aria-label="Fechar pontos" onClick={close}><X/></button></div>
      <div className="council-letter"><p>{area.tip}</p>
        {area.contributions.map(part=><div className="room-source" key={part.label}>{part.label}<b>+{part.value}</b></div>)}
      </div>
    </Speech>}
  </>;
}

function Head({title,children}:{title:string;children?:ReactNode}){
  return <div className="council-head"><h3>{title}</h3>{children}</div>;
}
function Projects({children}:{children:ReactNode}){
  return <div className="room-projects">{children}</div>;
}
function population(t:Town){return Math.floor(t.status.population);}
export function satisfaction(towns:Town[]){
  const residents=towns.reduce((sum,t)=>sum+population(t),0);
  return residents?Math.round(towns.reduce((sum,t)=>sum+population(t)*t.status.satisfaction,0)/residents):undefined;
}
export function leastSatisfied(towns:Town[]){
  return [...towns].filter(population).sort((a,b)=>a.status.satisfaction-b.status.satisfaction)[0];
}
function need(t:Town){
  if(!t.status.connected)return "Sem ligação";
  if(t.balance<-.05)return "Importa comida";
  if(t.status.satisfaction<70)return "Satisfação baixa";
  if(t.status.capacity<=population(t))return "Sem vagas";
  return "";
}
export function RealmSummary({towns,balance,state,advance,society,economy,tip}:{
  tip:{label:string;run:()=>void};towns:Town[];balance:number;state:Campaign;advance:()=>void;society:()=>void;economy:()=>void;
}){
  const avg=satisfaction(towns);
  return <div className="realm-pulse">
    <button onClick={advance} aria-label="Ver progresso do reinado"><Crown/><strong>{luxuryLevels[state.rank]}</strong>
      <span>{reignDay(state.simulatedHours)}</span><ChevronRight/></button>
    <div>
      <button onClick={society} aria-label="Satisfação do reino"><Smile/>{avg===undefined?"—":avg+"%"}</button>
      <button onClick={economy} aria-label="Saldo de alimentos por hora" data-low={balance<-.05||undefined}><ResourceMark resource="food"/>
        {balance>=.05?"+":""}{formatProduction(balance)}/h</button>
    </div>
    <button className="pulse-tip" onClick={tip.run}>{tip.label}<ChevronRight/></button>
  </div>;
}

export function Infrastructure({towns,score,open,pending,found}:{found:()=>void;towns:Town[];score:ReactNode;open:(city:City)=>void;pending:(city:City)=>number}){
  return <div className="council-room town-gallery">
    <Head title={"Cidades · "+towns.length+"/"+maxSettlements}>{score}</Head>
    <div className="room-towns" data-count={towns.length}>
      {towns.map(t=>{
        const place=t.stats.city,kind=townTypes[townType(t.stats)];
        const alert=need(t),count=pending(place);
        return <button key={place.id} onClick={()=>open(place)} aria-label={"Abrir ficha de "+place.name}
          aria-description={kind.name+" · "+(place.specialty?benefits[place.specialty]+" · ":"")+(alert||"Em ordem")+" · "+count+" decisões pendentes"}>
          <span className="town-emblem"><img src={kind.icon} alt={kind.name}/>{count>0&&<b className="town-count">{count}</b>}</span>
          <strong>{place.name}</strong>
          <span className="town-life"><img src={peopleSeal} alt="Moradia"/><span data-full={population(t)>=t.status.capacity||undefined}>{population(t)}/{t.status.capacity}</span>
            <Smile/><span data-low={t.status.satisfaction<70||undefined}>{Math.round(t.status.satisfaction)}%</span></span>
          <small data-low={!t.status.connected||undefined}>{!t.status.connected?"Sem ligação":place.id==="capital"?"Sede da Coroa":kind.name}</small>
        </button>;
      })}
      {towns.length<maxSettlements&&<button className="future-town" onClick={found}>
        <Flag aria-hidden="true"/><strong>Fundar cidade</strong>
      </button>}
      {Array.from({length:Math.max(0,maxSettlements-towns.length-Number(towns.length<maxSettlements))},(_,i)=>
        <span key={i} className="reserved-town" role="img" aria-label={"Cidade "+(towns.length+2+i)+" ainda não fundada"}><LockKeyhole/></span>)}
    </div>
  </div>;
}

function localProject(town:Town,state:Campaign):GuidedBuilding|undefined{
  if(!town.status.connected)return;
  const choices:[GuidedBuilding,boolean][]=[
    ["house",population(town)>=town.status.capacity&&town.status.satisfaction>=70],
    ["crop",town.balance<-.05],
    ["well",!town.stats.waterService],
    ["garden",!town.stats.gardenService],
    ["infirmary",!town.stats.institutionService],
    ["house",population(town)>=town.status.capacity],
  ];
  return choices.find(([kind,needed])=>needed&&buildingUnlocked(kind,state.rank))?.[0];
}

export function Society({council,onOffice,onPolicy,onPeople,towns,score,wellbeing,seats,state,onReply,sync,build,price,chronicle}:Pick<AudienceProps,"council"|"onOffice"|"onPolicy"> & {
  onPeople:()=>void;
  towns:Town[];score:ReactNode;wellbeing:(city:City)=>void;seats:Seat[];state:Campaign;
  onReply:RoomActions["onReply"];sync:RoomActions["replySync"];chronicle:()=>void;
  build:(city:City,kind:GuidedBuilding)=>void;price:(city:City,kind:GuidedBuilding)=>Campaign["stock"];
}){
  const governors=governorsFor(state);
  const [receipt,setReceipt]=useState("");
  const audience=useAudience({seats,state,council,onOffice,onReply,onPolicy,replySync:sync});
  const total=seats.reduce((n,s)=>n+s.mail.filter(m=>m.proposals.length).length,0);
  const [browse,setBrowse]=useState(total>1);
  const requests=seats.flatMap(seat=>seat.mail.flatMap(m=>m.saved?[]:m.proposals.filter(p=>isCityRequest(p.kind))));
  const avg=satisfaction(towns);
  const ordered=[...towns].sort((a,b)=>a.status.satisfaction-b.status.satisfaction);
  function reply(p:Campaign["decisions"][number],answer:"accept"|"decline"){
    const done=onReply({answer,topic:p.kind,city:p.cityId,governor:p.governor,rank:state.rank});
    if(!done)return setReceipt("Confira o pedido e tente de novo.");
    setReceipt(governors[p.governor].name.split(" ")[0]+(answer==="accept"?" · Pedido atendido":" · Recusado por 24 h"));
  }
  const [selected,select]=useState<City["id"]>();
  const town=ordered.find(t=>t.stats.city.id===selected)??ordered[0];
  const city=town.stats.city;
  const kind=localProject(town,state);
  const request=requests[0];
  const available=request&&canApproveMandate(state,request);
  const person=request?requestContact(state,request.cityId,request.kind,request.governor):undefined;
  const origin=request&&towns.find(t=>t.stats.city.id===request.cityId);
  const stories={
    fair:[scenes.fair,"Podemos trazer a feira para a praça?"],
    celebration:[scenes.square,"Vamos festejar com as famílias da cidade?"],
    clinic:[scenes.families,"Precisamos de mantimentos para o plantão."],
    convoy:[scenes.caravan,"Ajude a levar comida às nossas casas."],
    lumber:[scenes.works,"Os carpinteiros precisam de provisões."],
  } as const;
  const story=request&&(stories[request.kind as keyof typeof stories]??[scenes.square,storyReason(request.kind)??decisionTitle(request.kind)]);
  return <div className="council-room realm-hall society-room">
    <section className="room-main">
      <Head title={"Satisfação · "+(avg===undefined?"—":avg+"%")}>{score}</Head>
      <div className="society-portrait">
        <img className="room-scene" alt="" src={kind==="house"?scenes.works:kind==="crop"?scenes.caravan:scenes.families}/>
        <button className="room-alert" data-low={town.status.satisfaction<70||undefined} onClick={()=>wellbeing(city)}>
          <strong>{city.name}</strong>
          <span><Smile/>{Math.round(town.status.satisfaction)}% · {need(town)||"Ver serviços"} <ChevronRight/></span>
        </button>
        {kind&&<button className="local-work" aria-label={"Construir "+name[kind]+" em "+city.name} onClick={()=>build(city,kind)}>
          {name[kind]}<ResourceCost cost={price(city,kind)} stock={state.stock}/>
        </button>}
      </div>
      {towns.length>1&&<div className="town-picker">{ordered.map(t=>
        <button key={t.stats.city.id} aria-label={t.stats.city.name} aria-pressed={city===t.stats.city} onClick={()=>select(t.stats.city.id)}>
          <img alt="" src={townTypes[townType(t.stats)].icon}/>
          <span>{t.stats.city.name}</span>
        </button>)}</div>}
    </section>
    <section className="council-roll room-panel">
      <div className="room-switch">
        <button aria-pressed={browse||!request} onClick={()=>setBrowse(true)}><ScrollText/>{"Decisões · "+total}</button>
        <button onClick={onPeople}>Pessoas</button>
        <button style={{flex:"none"}} onClick={chronicle} aria-label="Abrir crônica"><BookOpen/></button></div>
      {sync?.decisionError?<button role="alert" onClick={sync.dismissDecisionError}>{sync.decisionError}<X/></button>:
        (receipt||!!sync?.pendingDecisions)&&<small role="status">{receipt} {sync?.pendingDecisions?(navigator.onLine?"Sincronizando…":"Na fila offline"):""}</small>}
      {audience.status&&<small role="status">{audience.status}</small>}
      {audience.dialog}
      {total>0&&(browse||!request)?<><Requests state={state} seats={seats} open={audience.open}/>{request&&<button className="request-feature" onClick={()=>setBrowse(false)}>Ver pedido em destaque<ChevronRight/></button>}</>:request&&origin?<div className="room-events">
        <article key={request.cityId+request.kind}>
          <img className="room-scene" src={story[0]} alt=""/>
          <small>{origin.stats.city.name} · {decisionTitle(request.kind)}</small>
          <strong>{story[1]}</strong>
          <small>{person?residentName(state,person):governors[request.governor].name.split(" ")[0]}<MoraleBar compact value={bondOf(state,person??request.governor)}/></small>
          <p>{costLabel(request.cost)} → {request.satisfaction?"+"+formatProduction(Math.min(request.satisfaction,Math.max(0,100-origin.status.satisfaction)))+" de satisfação temporária":costLabel(request.reward)}</p>
          {!available&&<small>Saldo insuficiente após a reserva</small>}
          <div className="room-actions">
            <button onClick={()=>reply(request,"decline")}>Recusar</button>
            <button className="stage-primary" disabled={!available} onClick={()=>reply(request,"accept")}>Aceitar</button>
          </div>
        </article>
        {total>1&&<button onClick={()=>setBrowse(true)}>Ver todas as decisões · {total}<ChevronRight/></button>}
      </div>:<div className="peaceful-town"><img className="room-scene" src={scenes.square} alt=""/><strong>Dia tranquilo no Vale</strong></div>}
    </section>
  </div>;
}

export function Military({towns,state,score,projects,hasGarrison,onRecruit,art,children}:Panel & {
  towns:Town[];state:Campaign;hasGarrison:boolean;onRecruit:(id:Crew)=>void;art:Art;children:ReactNode;
}){
  const [training,train]=useState(false);
  const roster=state.adventure.crews;
  const order=state.adventure.order;
  const units=Object.keys(crews) as Crew[];
  const discovered=Object.keys(state.adventure.discoveries).length>0;
  return <div className="council-room realm-hall military-room">
    <section className="room-main">
      <Head title="Forças do reino">{score}</Head>
      <div className="room-forces">
        {(["watchtower","barracks"] as const).map(k=><div key={k}><img src={art(k)} alt=""/>
          <b>{towns.filter(t=>k==="watchtower"?t.stats.tower:t.stats.barracks).length}</b>
          <small>{k==="watchtower"?"Com torre":"Com quartel"}</small></div>)}
        <div><img src={seals.military} alt=""/><b>{roster.length}/{units.length}</b><small>Destacamentos</small></div>
      </div>
      <Projects>{projects}</Projects>
    </section>
    <section className="council-roll room-panel">
      <div className="room-switch">
        <button aria-pressed={!training} onClick={()=>train(false)}><Compass/>Missões</button>
        <button aria-pressed={training} onClick={()=>train(true)}><Swords/>Recrutar</button>
      </div>
      {training?<div className="roster-list">
        {!hasGarrison&&<small>Construa um Quartel a partir de Nobre.</small>}
        {units.map(id=>{
          const crew=crews[id],ready=roster.includes(id),unlocked=crewUnlocked(state.rank,id);

          return <button key={id} aria-label={ready?crew.name+" recrutados":"Recrutar "+crew.name}
            disabled={ready||!unlocked||!hasGarrison||!canPay(state.stock,crew.cost)} title={crew.description}
            onClick={()=>onRecruit(id)}>
            <img className="crew-art" alt="" src={scenes[id]}/><span><strong>{crew.name}</strong><small>{id==="guard"?"Resgate de relíquias":id==="riders"?"Marcha rápida":"Reconhecimento"}</small></span>
            {ready?<span>{order?.crew===id?"Em missão":"Prontos"}</span>:!unlocked?<span><LockKeyhole/>{luxuryLevels.royal}</span>:
              <ResourceCost cost={crew.cost} stock={state.stock}/>}
          </button>;
        })}
      </div>:<div className="mission-note">
        <img className="room-scene" alt="" src={order?scenes.journey:discovered?scenes.discovery:scenes.camp}/>
        {order&&<span className="mission-crew">{crews[order.crew].name} · {order.choice?"Retornando":state.simulatedHours>=order.arrives?"No local":"Em marcha"}</span>}
        {children}</div>}
    </section>
  </div>;
}

export function Legacy({onStory,points,score,projects,state,towns,book,chronicle,discovery,ascent,art}:Panel & {
  onStory:()=>void;points:number;state:Campaign;towns:Town[];book:()=>void;chronicle:()=>void;discovery:(id:Journey)=>void;ascent:()=>void;art:Art;
}){
  const name=(id:City["id"])=>towns.find(t=>t.stats.city.id===id)?.stats.city.name??"Vale";
  const entries=state.history.archive.slice(-5).reverse();
  const found=journeyIds.filter(id=>state.adventure.discoveries[id]);
  const [index,turn]=useState(0);
  const memories=[
    ...(state.riverPath?[{date:"A carroça do rio",label:state.riverPath.length===4?"Rever o desfecho":"Retomar a história",action:onStory}]:[]),
    ...entries.map(event=>({date:reignDay(event.at),label:eventTitle(event,name,state),action:chronicle})),
    ...found.map(id=>({date:"Descoberta",label:discoveries[state.adventure.discoveries[id]!.object].title,action:()=>discovery(id)})),
  ];
  const memory=memories[index]??memories[0];
  const chapters=[scenes.foundation,scenes.discovery,scenes.square,scenes.works,scenes.wonder];
  const stages=[
    ["Primeiros marcos","Erga tipos diferentes de marco nas cidades ligadas. Cada um vale 35."],
    ["Memória do Vale","Exponha uma descoberta em uma cidade compatível para somar 45."],
    ["Tesouros da Coroa","Dedique uma obra na Ascensão para ganhar 40."],
    ["Herança real","Leve os marcos a outras cidades. Cada novo tipo local vale 35."],
    ["Reino eterno","Combine marcos, exposições e obras dedicadas até chegar a 500."],
  ];
  const current=Math.floor(points/100);
  const [chapter,selectChapter]=useState<number>();
  const selected=Math.min(chapter??current,current,stages.length-1);
  return <div className="council-room realm-hall legacy-room">
    <section className="room-main">
      <Head title={"Capítulos · "+current+" de "+stages.length}>{score}</Head>
      <div className="legacy-trail" aria-label="Etapas do Legado">
        {stages.map(([title],i)=>{
          const target=(i+1)*100;
          const complete=points>=target;
          const hidden=points<target-100;
          return <button key={title} disabled={hidden} aria-pressed={i===selected}
            onClick={()=>selectChapter(i)} data-complete={complete||undefined} title={hidden?"Etapa secreta":title}
            aria-label={hidden?"Etapa secreta":title+" · "+target+(complete?" concluída":" pontos")}>
            {!hidden&&<img src={chapters[i]} alt=""/>}
            {complete?<Check/>:hidden?<LockKeyhole/>:<b>{target}</b>}
          </button>;
        })}
      </div>
      <div className="room-forces">
        <button onClick={book}><img src={art("monument")} alt=""/><b>{towns.reduce((sum,t)=>sum+t.stats.landmarkTypes,0)}</b><small>Marcos</small></button>
        <button onClick={book}><img src={art("library")} alt=""/><b>{found.length}</b><small>Descobertas</small></button>
        <button onClick={ascent}><img src={art("palace")} alt=""/><b>{state.legacyCities.length}</b><small>Obras dedicadas</small></button>
      </div>
      <Projects>{projects}</Projects>
    </section>
    <section className="council-roll room-panel">
      <div className="legacy-page">
      <img className="room-scene" src={chapters[selected]} alt=""/>
      <Head title={stages[selected][0]}><button aria-label="Abrir ascensão" onClick={ascent}><Crown/></button></Head>
      <p className="legacy-goal">{selected<current?"✓ "+(selected+1)*100+" pontos alcançados · "+reignTitles(state).at(-1):stages[selected][1]}</p>
      {selected===current&&<progress aria-label="Progresso da etapa" max={100} value={points%100}/>}
      </div>
      {memory?<div className="memory-strip">
        {memories.length>1&&<button aria-label="Feito anterior" onClick={()=>turn((index+memories.length-1)%memories.length)}><ChevronLeft/></button>}
        <button onClick={memory.action}><ScrollText/>
          <span><small>{memory.date}</small>{memory.label}</span></button>
        {memories.length>1&&<button aria-label="Próximo feito" onClick={()=>turn((index+1)%memories.length)}><ChevronRight/></button>}
      </div>:<p>A primeira página do reino começa na Capital.</p>}
      <div className="room-actions"><button onClick={chronicle}>{state.visit?"Ler despacho":"Crônica"}</button>
        <button onClick={book}>Livro do Reinado</button></div>
    </section>
  </div>;
}
