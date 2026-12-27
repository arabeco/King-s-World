import {requestContact} from "./requestPeople";
import {residentName} from "./encounters";
import {villagers} from "./villagers";
import {governors} from "./governance";
import {competency,skills,taleFor} from "./cityAffinity";
import {townTypes} from "./cityType";
import {bondOf} from "./morale";
import {MoraleBar} from "./MoraleBar";
import {HeroSeal,officeTitle} from "./HeroSeal";
import {HeroRecord} from "./HeroRecord";
import {eligible} from "./villagers";
import {opinion} from "./riverStory";
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from "react";
import {Check,ScrollText,BookOpen,ChevronLeft,ChevronRight,Clock3,Crown,LockKeyhole,Plus,Smile,UserRound,X} from "lucide-react";
import {canApproveMandate,costLabel,type Campaign,type CouncilReply,type CouncilTopic} from "./campaign";
import {crownMail,urgent,notices,type Seat} from "./councilDesk";
import {governorsFor,governorAvailable,type Governor,type Council,type Policy} from "./governance";
import type {City} from "./cities";
import type {SharedReign} from "./useSharedReign";
import {journeys} from "./expeditions";
import {counselorPortraits} from "../../components/cozy/cozy-portraits";
import {luxuryLevels} from "./valley";
import {ResourceCost} from "./ResourceMark";
import "./council-room.css";
import "./royal-actions.css";

export type RoomActions={
  seats:Seat[];onReply:(reply:CouncilReply)=>boolean;onOffice:(city:City)=>void;
  replySync?:Pick<SharedReign,"decisionError"|"dismissDecisionError"|"pendingDecisions">;
};
type Props=RoomActions & {state:Campaign;council:Council;score:ReactNode;
  onPolicy:(city:City,policy:Policy)=>void;onChronicle:()=>void;onMilitary:()=>void;onStory:()=>void};
type Focus={anchor:HTMLButtonElement;city?:City["id"];hero?:Governor;topic?:CouncilTopic;inbox?:boolean;requests?:boolean};
const allHeroes=Object.keys(governors) as Governor[];

export function Speech({anchor,close,children,book=false,label="Audiência"}:{book?:boolean;label?:string;anchor:HTMLButtonElement;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const el=ref.current!;
    el.showModal();
    if(book)return ()=>el.close();
    const position=()=>{
      const box=(anchor.querySelector(".seat-face")??anchor).getBoundingClientRect();
      const x=box.x+box.width/2,y=box.y+box.height/2;
      const space=Math.floor(Math.max(box.left,innerWidth-box.right)-26);
      el.style.maxWidth=space>=310?space+"px":"none";
      const w=el.offsetWidth,h=el.offsetHeight;
      const right=box.right+15+w<=innerWidth-10,left=box.left-15-w>=10;
      const clamp=(v:number,max:number)=>Math.max(10,Math.min(v,max-10));
      const l=clamp(right?box.right+15:left?box.left-15-w:x-w/2,innerWidth-w);
      const t=clamp(right||left?y-h/2:box.bottom+15+h<=innerHeight-10?box.bottom+15:box.top-15-h,innerHeight-h);
      el.style.left=l+"px";el.style.top=t+"px";
      el.style.setProperty("--pointer",Math.max(24,Math.min(h-24,y-t))+"px");
      el.style.transformOrigin=(x-l)+"px "+(y-t)+"px";
      el.style.setProperty("--tip",Math.max(24,Math.min(w-24,x-l))+"px");
      el.dataset.side=right?"right":left?"left":t>=box.bottom+10?"below":t+h<=box.top-10?"above":"center";
    };
    position();
    const observer=new ResizeObserver(position);
    observer.observe(el);
    window.addEventListener("resize",position);
    return ()=>{observer.disconnect();window.removeEventListener("resize",position);el.close();};
  },[anchor,book]);
  return <dialog ref={ref} className={"council-talk"+(book?" has-book":"")} aria-label={label} onCancel={e=>{
    e.stopPropagation();e.preventDefault();close();
  }} onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div className="talk-body">{children}</div>
  </dialog>;
}

export type AudienceProps=RoomActions & Pick<Props,"state"|"council"|"onPolicy">;
export function useAudience({seats,state,council,onOffice,onReply,replySync,onPolicy}:AudienceProps){
  const governors=governorsFor(state);
  const [focus,open]=useState<Focus>();
  const [receipt,show]=useState("");
  const [outcome,setOutcome]=useState<{city:string;cost:Campaign["stock"];reward:Campaign["stock"];contact?:keyof typeof villagers}>();
  const [warning,warn]=useState("");
  useEffect(()=>{if(receipt){const id=setTimeout(()=>show(""),3400);return ()=>clearTimeout(id);}},[receipt]);
  const seat=seats.find(s=>s.city.id===focus?.city);
  const hero=focus?.hero;
  const profile=hero&&governors[hero];
  const assigned=(id:Governor)=>seats.find(s=>s.hero===id);
  const unlocked=(id:Governor)=>governorAvailable(id,state.rank,council,state.people);
  const away=(id:Governor)=>state.adventure.order?.hero===id;
  const candidates=allHeroes.filter(id=>unlocked(id)&&!assigned(id)&&!away(id));
  const vacancies=seats.filter(s=>!s.hero&&(!seat||s===seat));
  const office=hero&&assigned(hero);
  const mail=office?(focus?.inbox?crownMail(office):focus?.requests?office.mail.filter(m=>m.proposals.length):office.mail):[];
  const item=focus?.topic?mail.find(m=>m.topic===focus.topic):undefined;
  const offer=item?.proposals[0];
  const tale=offer&&taleFor(offer.kind);
  const contact=offer?requestContact(state,offer.cityId,offer.kind,offer.governor):undefined;
  const index=item?mail.indexOf(item):0;
  const close=()=>{open(undefined);warn("");};
  const read=(step:number)=>{if(focus){open({...focus,topic:mail[(index+step+mail.length)%mail.length].topic});warn("");}};
  function reply(answer:CouncilReply["answer"],choice=offer){
    if(!item||!hero||!office||seat!==office)return;
    if(!onReply({answer,topic:choice?.kind??item.topic,city:office.city.id,governor:hero,rank:state.rank})){
      warn("Não foi possível responder. Confira o recado e tente de novo.");return;
    }
    close();
    setOutcome(answer==="accept"&&choice&&taleFor(choice.kind)?{city:office.city.name,cost:choice.cost,reward:choice.reward,contact}:undefined);
    const name=governors[hero].name.split(" ")[0];
    show({accept:name+" · Aceita",decline:name+" · Recusada por 24 h",later:"Lembrete em 1 h",ok:"Recado lido",
      collect:item.gift?"Recebido · "+costLabel(item.gift):""}[answer]);
  }
  const pending=replySync?.pendingDecisions;
  const status=replySync?.decisionError?
        <button onClick={replySync.dismissDecisionError}><span role="alert">{replySync.decisionError}</span> <X/></button>:
        receipt?<span className="decision-receipt">{outcome?<><strong>{outcome.city} · Pedido atendido</strong>
          <span><ResourceCost cost={outcome.cost} stock={state.stock}/> → <ResourceCost cost={outcome.reward}/></span>
          {outcome.contact&&<small>{residentName(state,outcome.contact)}<MoraleBar compact value={bondOf(state,outcome.contact)}/></small>}</>:receipt}
          {!!pending&&<small>{navigator.onLine?"Salvando…":"Sem rede · salvo neste aparelho"}</small>}</span>:
        pending?(navigator.onLine?"Salvando…":"Sem rede · salvo neste aparelho"):undefined;
  const dialog=focus&&(profile&&hero&&!item?
    <Speech key="book" anchor={focus.anchor} close={close} book>
      <HeroRecord hero={hero} state={state} seats={seats} close={close}
        subtitle={office?officeTitle(hero)+" · "+office.city.name:away(hero)?"Em missão":unlocked(hero)?"Livre para governar":"Ainda não disponível"}
        read={topic=>office&&open({...focus,city:office.city.id,topic,inbox:false})}>
        {office?<div className="letter-actions">
          <button onClick={()=>{close();onOffice(office.city);}}><ScrollText/>Prioridades e gastos</button>
          {!!mail.length&&<button className="letter-yes" onClick={()=>open({...focus,city:office.city.id,topic:mail[0].topic})}><BookOpen/>Ver recados</button>}
        </div>:!unlocked(hero)?<p>Disponível no patamar {luxuryLevels[profile.unlock]}.</p>:away(hero)?<p>Em expedição.</p>:
          vacancies.length?<>{vacancies.map(s=><button key={s.city.id} className="letter-yes" onClick={()=>{
            onPolicy(s.city,{governor:hero,priority:profile.focus,budget:0});close();
          }}>Nomear em {s.city.name}</button>)}</>:<p>Libere um posto para nomear este herói.</p>}
        {seat&&!seat.hero&&<button onClick={()=>open({...focus,hero:undefined})}><ChevronLeft/> Outros candidatos</button>}
      </HeroRecord>
    </Speech>:<Speech key="talk" anchor={focus.anchor} close={close}>
      <div className="talk-head">
        {profile?<img src={profile.portrait} alt=""/>:<Crown/>}
        <div><strong>{profile?.name??seat?.city.name}</strong>
          <small>{hero?<>{office?.city.name}<MoraleBar compact value={bondOf(state,hero)}/></>:"Escolha um perfil"}</small></div>
        <button aria-label="Fechar audiência" onClick={close}><X/></button>
      </div>
      {item&&office===seat?<div className="council-letter">
        <div className="letter-nav">
          <button onClick={()=>{open({...focus,topic:undefined,requests:false,inbox:false});warn("");}}>Perfil</button>
          <span>{item.saved?"Guardada":urgent(item)?"Urgente":item.gift?"Entrega":offer?"Proposta":"Informe"}</span>
          {mail.length>1&&<><button aria-label="Recado anterior" onClick={()=>read(-1)}><ChevronLeft/></button>
            {index+1}/{mail.length}<button aria-label="Próximo recado" onClick={()=>read(1)}><ChevronRight/></button></>}
        </div>
        <h4>{item.title}</h4>
        {contact&&<div className="request-contact"><img src={villagers[contact].portrait} alt=""/>
          <span><strong>{residentName(state,contact)}</strong><small>{villagers[contact].craft}</small><MoraleBar compact value={bondOf(state,contact)}/></span></div>}
        {hero&&tale&&<div className="affinity-letter"><img src={townTypes[tale.type].icon} alt=""/>
          {townTypes[tale.type].name} · {skills[tale.skill]} {competency(hero,tale.skill)}/5</div>}
        <p>{item.text}</p>
        {offer?<><div className="letter-trade"><ResourceCost cost={offer.cost} stock={state.stock}/> →
          {item.proposals.map(p=><span className="letter-outcome" key={p.kind}>
            {Object.values(p.reward).some(Boolean)&&<ResourceCost cost={p.reward}/>}
            {p.satisfaction>0&&<span aria-label={"Mais "+p.satisfaction+" pontos de satisfação"}><Smile/> +{p.satisfaction}</span>}
          </span>)}</div>
          {!canApproveMandate(state,offer)&&<p className="letter-warning">Falta saldo acima da reserva.</p>}
          <div className="letter-actions">
            <button title="Dispensar por 24 horas" onClick={()=>reply("decline")}><X/>Recusar</button>
            {!item.saved&&<button title="Lembrar em uma hora" onClick={()=>reply("later")}><Clock3/>Pensar mais</button>}
            {item.proposals.map(p=><button key={p.kind} className="letter-yes" disabled={!canApproveMandate(state,p)} onClick={()=>reply("accept",p)}>
              <Check/>{item.proposals.length===1?"Aceitar":p.kind==="flour"?"Ouro":"Madeira"}</button>)}
          </div></>:item.gift?<>{item.full&&<p className="letter-warning">Libere espaço no estoque para recolher.</p>}
          <button className="letter-yes" disabled={item.full} onClick={()=>reply("collect")}>Recolher <ResourceCost cost={item.gift}/></button></>:
          <button className="letter-yes" onClick={()=>reply("ok")}>OK</button>}
        {warning&&<p role="alert">{warning}</p>}
      </div>:<div className="council-candidates">
        {candidates.map(id=><button key={id} onClick={()=>open({...focus,hero:id})}><img src={governors[id].portrait} alt=""/>
          <HeroSeal state={state} id={id}/><span>{governors[id].name}<small>{governors[id].skill}</small></span><ChevronRight/></button>)}
        {!candidates.length&&<p>Nenhum herói livre por enquanto. Consulte os perfis para ver quando chegam novos candidatos.</p>}
      </div>}
    </Speech>);
  return {open,dialog,status,assigned,unlocked};
}

export function Requests({seats,open,state}:{state:Campaign;seats:Seat[];open:ReturnType<typeof useAudience>["open"]}){
  const governors=governorsFor(state);
  const items=seats.flatMap(s=>s.mail.filter(m=>m.proposals.length).map(m=>({s,m})))
    .sort((a,b)=>Number(!!a.m.saved)-Number(!!b.m.saved)||Number(urgent(b.m))-Number(urgent(a.m)));
  return <div className="realm-requests">
    {!items.length&&<p>Nenhum pedido pendente.</p>}
    {items.map(({s,m})=>s.hero&&<button key={s.city.id+m.topic} className="hero-mail"
      onClick={e=>open({anchor:e.currentTarget,hero:s.hero,city:s.city.id,topic:m.topic,requests:true})}>
      <img alt="" src={governors[s.hero].portrait}/>
      <span><small>{m.saved?"Adiada · ":urgent(m)?"Urgente · ":""}{s.city.name} · {governors[s.hero].name.split(" ")[0]}</small>{m.title}</span>
      <ChevronRight/>
    </button>)}
  </div>;
}

export function CouncilRoom({seats,state,council,onOffice,onReply,replySync,score,onPolicy,onChronicle,onMilitary,onStory}:Props){
  const governors=governorsFor(state);
  const heroes=allHeroes.filter(id=>eligible(id,state.people));
  const inbox=seats.map(s=>({...s,mail:crownMail(s)})).sort((a,b)=>Number(b.mail.some(urgent))-Number(a.mail.some(urgent)));
  const capital=inbox.find(seat=>seat.city.id==="capital");
  const ruler=capital?.hero&&governors[capital.hero];
  const count=capital?notices(capital):0;
  const [briefing,brief]=useState<{anchor:HTMLButtonElement;id:"helena"|"bento"}>();
  const dismiss=()=>brief(undefined);
  const order=state.adventure.order;
  const advisors={
    helena:{name:"Helena",role:"Reino",title:"Conselheira do reino"},
    bento:{name:"Bento",role:"Militar",title:"Conselheiro militar"},
  };
  const advisor=(id:keyof typeof advisors)=>
    <button className="royal-advisor" aria-label={advisors[id].name+" · "+advisors[id].role}
      onClick={e=>brief({anchor:e.currentTarget,id})}>
      <span className="seat-face"><span className="council-crop"><img alt="" src={counselorPortraits[id]}/></span></span>
      <strong>{advisors[id].name}</strong><small>{advisors[id].role}</small>
      <MoraleBar compact value={opinion(state.riverPath??"",id)}/>
    </button>;
  const {open,dialog,status,assigned,unlocked}=useAudience({seats,state,council,onOffice,onReply,replySync,onPolicy});
  return <div className="council-room throne-room">
    <section className="council-bench">
      <div className="council-head"><h3>Mesa da Coroa</h3>
        {score}
      </div>
      <div className="council-seats">
          <img className="room-scene" alt="" src={new URL("../../public/images/cenas-cozy/conselho.jpg",import.meta.url).href}/>
        {advisor("helena")}
        {capital&&<button className="council-seat"
          aria-label={ruler?ruler.name+" · "+capital.city.name+" · "+count+(count===1?" aviso":" avisos"):"Conhecer candidatos em "+capital.city.name}
          onClick={e=>open({anchor:e.currentTarget,city:capital.city.id,hero:capital.hero,inbox:true,topic:capital.mail[0]?.topic})}>
          <span className="seat-face">
            {ruler?<span className="council-crop"><img src={ruler.portrait} alt=""/></span>:<UserRound/>}
            {count>0?<b>{count}</b>:capital.mail.length?<b className="saved"><Clock3/></b>:!ruler?<b className="saved"><Plus/></b>:null}
          </span>
          <strong>{ruler?ruler.name.split(" ")[0]:capital.city.name}</strong>
          <small>{ruler?capital.city.name:"Cargo vago"}</small>
          {capital.hero&&<MoraleBar compact value={bondOf(state,capital.hero)}/>}
        </button>}
        {advisor("bento")}
      </div>
      <div className="council-hint" role="status">{status||(!capital?.hero?"Escolha o herói da Capital":inbox.some(s=>notices(s))?"Toque no retrato para ler os recados":"Conselho em dia")}</div>
    </section>
    <section className="council-roll">
      <div className="council-head"><h3>Heróis das cidades</h3><button aria-label="Crônica" onClick={onChronicle}><BookOpen/><span>Crônica</span></button></div>
      <div className="council-grid">
        {heroes.map(id=>{
          const person=governors[id],locked=!unlocked(id);
          const office=assigned(id);
          const role=office?.city.id==="capital"?"Capital · Conselho":office?"Governa "+office.city.name:state.adventure.order?.hero===id?"Em missão":
            locked?"Requer "+luxuryLevels[person.unlock]:"Livre";
          return <button key={id} className="council-hero" data-locked={locked||undefined}
            aria-label={"Ver perfil de "+person.name} aria-description={role} title={person.name+" · "+role} onClick={e=>open({anchor:e.currentTarget,hero:id})}>
            <img src={person.portrait} alt=""/><HeroSeal state={state} id={id}/>{locked?<LockKeyhole/>:office?.city.id==="capital"?<Crown/>:null}
            {office&&office.city.id!=="capital"&&crownMail(office).length>0&&<b className="council-total">{crownMail(office).length}</b>}
            <small>{person.name.split(" ")[0]}<span className="hero-role">{role}</span>
              <span className="short-role">{office?.city.name??(locked?luxuryLevels[person.unlock]:role)}</span>
            </small>
          </button>;
        })}
        {Array.from({length:Math.max(0,9-heroes.length)},(_,i)=>
          <span key={i} className="reserved-hero" role="img" aria-label="Espaço para herói futuro"><UserRound/></span>)}
      </div>
    </section>
    {briefing&&<Speech anchor={briefing.anchor} close={dismiss} label={advisors[briefing.id].role}>
      <div className="talk-head">
        <img src={counselorPortraits[briefing.id]} alt=""/>
        <div><strong>{advisors[briefing.id].name}</strong><small>{advisors[briefing.id].title}</small></div>
        <button onClick={dismiss} aria-label="Fechar audiência"><X/></button>
      </div>
      <div className="council-letter">
        <MoraleBar value={opinion(state.riverPath??"",briefing.id)}/>
        <button onClick={()=>{dismiss();onStory();}}>A carroça do rio<ChevronRight/></button>
        {briefing.id==="helena"?<>
          <h4>Despachos do reino</h4>
          {!inbox.some(s=>s.mail.length)&&<p>Não há despachos pendentes.</p>}
          {inbox.filter(s=>s.mail.length).map(s=><button key={s.city.id} onClick={()=>{
            const anchor=briefing.anchor;
            dismiss();
            open({anchor,inbox:true,city:s.city.id,hero:s.hero,topic:s.mail[0].topic});
          }}>{urgent(s.mail[0])?"Urgente · ":""}{s.city.name} · {s.mail[0].title}<ChevronRight/></button>)}
          <button onClick={()=>{dismiss();onChronicle();}}>Abrir crônica</button>
        </>:<>
          <h4>{order?journeys[order.mission].name:"Destacamentos"}</h4>
          <p>{order?governors[order.hero].name+(order.choice?" está voltando.":state.simulatedHours>=order.arrives?" aguarda sua decisão.":" está a caminho."):
            state.adventure.crews.length?"Temos "+state.adventure.crews.length+" de 3 destacamentos preparados.":"Ainda precisamos reunir a primeira equipe."}</p>
          <button className="letter-yes" onClick={()=>{dismiss();onMilitary();}}>{order?"Acompanhar missão":"Ver forças do reino"}</button>
        </>}
      </div>
    </Speech>}
    {dialog}
  </div>;
}
