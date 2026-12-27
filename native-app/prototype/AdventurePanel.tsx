import { ResourceCost, RealmStock } from "./ResourceMark";
import { sharedCall } from "./useSharedReign";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CrestMark, type RealmIdentity } from "./ReignHud";
import { coopCall } from "./valeCooperation";
import type { CooperativeAchievement } from "./CooperationPanel";
import { ArrowLeft, BookOpen, Bookmark, Compass, Flag, MapPin, Shield, Clock3, Check, LockKeyhole, Crown as CrownIcon, X } from "lucide-react";
import { canPay, costLabel, exhibitProspect, exhibitRequirement, formatProduction, realmEconomy, type Campaign, type Realm } from "./campaign";
import type { City } from "./cities";
import { travelHours,canRecruit, crewUnlocked, crews, discoveries, exhibitCost, exhibitCities, exhibitEffects, fieldOptions, freeHeroes, expeditionPosts, journeyDuration, journeyIds, journeys, journeyUnlocked, rationFor, type Crew, type FieldChoice, type Journey, type Objective } from "./expeditions";
import { governorsFor, type Governor } from "./governance";
import { reignDay } from "./reignHistory";
import { bookEntries, reignTitles } from "./reignHistory";
import { ReignChoice } from "./ReignControls";
import { reignScenes } from "./reignScenes";
import { luxuryLevels } from "./valley";

const expeditionView=new URL("./art/interface/expedition-ruins.webp",import.meta.url).href;
const crewArt={
  scouts:new URL("../../public/images/troop-scouts.jpg",import.meta.url).href,
  guard:new URL("../../public/images/troop-royal-guard.jpg",import.meta.url).href,
  riders:new URL("../../public/images/military-explore.jpg",import.meta.url).href,
};
const abbeyView=new URL("./art/interface/royal-arcade.webp",import.meta.url).href;

export function ExpeditionsPanel({state,realm,origin,site,onSite,onRecruit,onLaunch,onChoose,onLocate,onCourt,onBook,onClose,hidden,returnLabel,refined,guided}:{
  guided?:boolean;
  refined?:boolean;
  state:Campaign;realm:Realm;origin?:City["id"];onRecruit:(crew:Crew)=>void;hidden?:boolean;returnLabel?:string;
  site:Journey;onSite:(mission:Journey)=>void;
  onLaunch:(mission:Journey,city:City["id"],hero:Governor,crew:Crew,objective:Objective)=>void;
  onChoose:(choice:FieldChoice)=>void;onLocate:(mission:Journey)=>void;onCourt:()=>void;onBook:(mission:Journey)=>void;onClose:()=>void;
}) {
  const governors=governorsFor(state);
  const [step,setStep]=useState(0);
  const scroll=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{scroll.current?.scrollTo({top:0})},[step,site]);
  const mission=state.adventure.order?.mission??site;
  const posts=expeditionPosts(realm,mission);
  const heroes=freeHeroes(state,realm);
  const [city,setCity]=useState<City["id"]|"">(posts.find(post=>post.id===origin)?.id??posts[0]?.id??"");
  const departure=posts.find(p=>p.id===city)??posts[0];
  const rationCost=rationFor(realm,departure);
  const [chosenHero,setHero]=useState<Governor| "">(heroes[0]??"");
  const hero=chosenHero&&heroes.includes(chosenHero)?chosenHero:heroes[0]??"";
  const [crew,setCrew]=useState<Crew>(state.adventure.crews[0]??"scouts");
  const [objective,setObjective]=useState<Objective>("survey");
  const {order,discoveries:log}=state.adventure;

  const destination=journeys[mission];
  const found=log[mission];
  const field=order&&fieldOptions(order);
  const remaining=order?Math.max(0,(order.returned??order.arrives)-state.simulatedHours):0;
  const showFieldwork=Boolean(found||order&&(order.choice||remaining===0));
  const legLength=order?(order.choice?(mission==="trail"?3/60:3):order.arrives-order.departed):0;
  const legProgress=Math.max(0,legLength-remaining);
  const heroId=order?.hero??(hero||undefined);
  const profile=heroId&&governors[heroId];
  const launchBlocker=!journeyUnlocked(state,mission)?"Patamar necessário: "+luxuryLevels[destination.rank]+".":
    !hero?"Escolha um herói livre na Corte.":
    !departure?"Escolha o local de partida.":
    !state.adventure.crews.includes(crew)?"Prepare ou selecione um destacamento.":
    !canPay(state.stock,rationCost)?"São necessários "+costLabel(rationCost)+" para preparar as rações.":undefined;
  return <section className="reign-hall reign-adventure reign-expeditions" aria-label="Expedições do Quartel" hidden={hidden}
    data-journey-phase={refined?(found?"discovery":order?(remaining>0?"travel":"field"):"planning"):undefined}>
    <header className="reign-hall-heading"><div><Compass/><h2>Expedições</h2></div>
      <RealmStock/>
      <button type="button" aria-label={returnLabel??"Fechar expedições"} onClick={onClose}>{returnLabel?<ArrowLeft/>:<X/>}</button></header>
    <div className="reign-adventure-content reign-expedition-layout">
    <div className="reign-adventure-story reign-expedition-brief">
      <img className="reign-expedition-landscape" src={mission==="bridge"?(showFieldwork?reignScenes.fieldwork:expeditionView):
        mission==="spring"||mission==="trail"?reignScenes.town:abbeyView}
        alt={mission==="bridge"&&showFieldwork?"Exploradores estudam o marco de pedra":""}/>
    <div className="reign-expedition-destination">{profile&&<img src={profile.portrait} alt=""/>}<div><h3>{destination.name}</h3>
      {!refined&&<p>{destination.lead}</p>}
      <button type="button" onClick={()=>onLocate(mission)}><MapPin/>Ver {mission==="bridge"?"ruínas":"local"} no mapa</button></div></div>
    </div>
    <div className="reign-expedition-orders reign-approved-paper">
    <div className="reign-expedition-scroll" ref={scroll}>
    {!order&&found&&<ReignChoice label="Local da expedição" value={site} onChange={value=>{onSite(value as Journey);setObjective("survey");}}
      choices={journeyIds.filter(id=>id==="bridge"||journeyUnlocked(state,id)||log[id]).map(id=>({
        value:id,label:journeys[id].name+(log[id]?" · explorado":""),}))}/>}
    {found?<div className="reign-mission-result"><h3>{discoveries[found.object].title}</h3><p>{discoveries[found.object].description}</p>
      <button className="reign-primary" type="button" onClick={()=>onBook(mission)}>Abrir Livro do Reinado</button></div>:
    order&&field?<div className="reign-mission-result"><h3>{order.choice?"Voltando ao Quartel":
      remaining>0?(mission==="bridge"?"A caminho das ruínas":"A caminho do sítio"):
        mission==="bridge"?"Uma decisão nas ruínas":"Uma decisão em campo"}</h3>
      <p>{governors[order.hero].name} · {crews[order.crew].name} · {journeys[order.mission].objectives[order.objective]}</p>
      {remaining>0?<p>{refined?<><strong>Cerca de {journeyDuration(remaining)} para {order.choice?"o retorno":"chegar"}.</strong>
        <small className="crown-journey-time">{state.turnBased?"Avance o turno para continuar a viagem.":"A viagem continua enquanto você está fora."}</small></>:
        <>Cerca de {journeyDuration(remaining)} para {order.choice?"o retorno":"chegar"}. O tempo também passa enquanto você está fora.</>}</p>:
        !order.choice&&<><p>{field.description}</p>{refined&&<p className="reign-expedition-tradeoff">{field.tradeoff}</p>}<div className="valley-actions">
          <button className="reign-primary" type="button" disabled={!field.qualified} onClick={()=>onChoose("cross")}>{field.cross}</button>
          <button type="button" onClick={()=>onChoose("document")}>{field.document}</button></div>
          {!refined&&<p className="reign-expedition-tradeoff">{field.tradeoff}</p>}</>}
      {remaining>0&&<div className="journey-continuation">
        <progress aria-label="Andamento da viagem" max={legLength} value={legProgress}/>
        <button type="button" onClick={onClose}>Continuar jogando</button>
      </div>}
    </div>:posts.length?<>
      <nav className="journey-steps" aria-label="Preparar expedição">
        {["Destino","Equipe","Partida"].map((label,index)=><button type="button" key={label}
          aria-current={step===index?"step":undefined} disabled={index===2&&(!hero||!state.adventure.crews.includes(crew))}
          onClick={()=>setStep(index)}><b>{index+1}</b>{label}</button>)}
      </nav>
      {step===0&&<div className="journey-destination-step">
        <div className="journey-destinations" role="group" aria-label="Destinos">
          {journeyIds.filter(id=>journeyUnlocked(state,id)||log[id]).map(id=><button type="button" key={id}
            aria-pressed={mission===id} onClick={()=>{onSite(id);setObjective("survey");}}>
            <img src={id==="bridge"?expeditionView:id==="abbey"?abbeyView:reignScenes.town} alt=""/>
            <span><strong>{journeys[id].name}</strong>{log[id]&&<Check aria-label="Explorado"/>}</span>
          </button>)}
        </div>
        <p className="journey-lead">{destination.lead}</p>
        <div className="journey-objectives" role="group" aria-label="Objetivo">
          {(Object.entries(destination.objectives) as [Objective,string][]).map(([value,label])=><button type="button"
            key={value} aria-pressed={objective===value} onClick={()=>setObjective(value)}>
            {value==="survey"?<Compass/>:<BookOpen/>}<strong>{label}</strong>
          </button>)}
        </div>
      </div>}
      {step===1&&<div className="journey-team-step">
        <h3>Quem vai liderar?</h3>
        {heroes.length?<div className="journey-heroes" role="group" aria-label="Herói da Corte">
          {heroes.map(id=><button key={id} type="button" aria-label={governors[id].name} aria-pressed={hero===id} onClick={()=>setHero(id)}>
            <img src={governors[id].portrait} alt=""/><strong>{governors[id].name.split(" ")[0]}</strong>
          </button>)}
        </div>:<button className="journey-invite" type="button" onClick={onCourt}><CrownIcon/><span><strong>Escolher um líder</strong><small>Convidar um herói livre na Corte</small></span></button>}
        <h3>Escolha o destacamento</h3>
        <div className="journey-crews">{(Object.entries(crews) as [Crew,typeof crews[Crew]][]).map(([id,data])=>{
          const trained=state.adventure.crews.includes(id),unlocked=crewUnlocked(state.rank,id);
          const needsBarracks=id!=="scouts"&&!realm.pieces.some(piece=>piece.kind==="barracks");
          return <button type="button" key={id} aria-label={(trained?"Selecionar ":"Preparar ")+data.name.toLowerCase()}
            aria-pressed={trained&&crew===id} disabled={!trained&&!canRecruit(state,realm,id)}
            onClick={()=>{if(!trained)onRecruit(id);setCrew(id);}}>
            <img src={crewArt[id]} alt=""/>
            <strong>{data.name}</strong><small>{id==="scouts"?"Reconhecimento":id==="guard"?"Proteção":"Marcha rápida"}</small>
            {trained?<span className="journey-ready"><Check/>Prontos</span>:!unlocked?<span><LockKeyhole/>{luxuryLevels.royal}</span>:needsBarracks?<span><LockKeyhole/>Quartel</span>:
              <ResourceCost cost={data.cost} stock={state.stock}/>}
          </button>;
        })}</div>
      </div>}
      {step===2&&<div className="journey-review">
        <h3>Tudo pronto?</h3>
        <div className="journey-party">{profile&&<img src={profile.portrait} alt=""/>}<div><strong>{profile?.name}</strong>
          <span>{crews[crew].name}</span><small>{departure?.name}</small></div><img src={crewArt[crew]} alt=""/></div>
        <div className="journey-review-meta"><span><Clock3/>{departure&&journeyDuration(travelHours(mission,crew,hero||undefined,departure))} de ida</span>
          <span><Compass/>{destination.objectives[objective]}</span></div>
        {posts.length>1&&<ReignChoice label="Ponto de partida" value={departure?.id??""}
          choices={posts.map(post=>({value:post.id,label:post.name}))} onChange={setCity}/>}
        <div className="journey-rations"><small>Provisões da viagem</small><ResourceCost cost={rationCost} stock={state.stock}/></div>
      </div>}
    </>:<p>A trilha perto da Capital aceita batedores sem Quartel. As viagens distantes exigem um Quartel e um herói livre.</p>}
    </div>
    {!found&&!order&&posts.length>0&&<footer>
      {step>0&&<button type="button" onClick={()=>setStep(step-1)}>Voltar</button>}
      {step===0?<button type="button" className="reign-primary" onClick={()=>setStep(1)}>Escolher equipe</button>:
        step===1?<button type="button" className="reign-primary" disabled={!hero||!state.adventure.crews.includes(crew)} onClick={()=>setStep(2)}>Revisar partida</button>:<>
          {launchBlocker&&<small id="reign-expedition-blocker">{launchBlocker}</small>}
          <button type="button" className="reign-primary reign-expedition-launch" disabled={Boolean(launchBlocker)}
            aria-describedby={launchBlocker?"reign-expedition-blocker":undefined}
            onClick={()=>{if(hero&&departure)onLaunch(mission,departure.id,hero,crew,objective);}}><Flag/>Partir</button>
        </>}

    </footer>}
    </div>
    </div>
  </section>;
}

const capitalView=new URL("./art/interface/capital.webp",import.meta.url).href;

export function ReignBook({state,realm,identity,account,world,initialMission,onExhibit,onExhibitCity,onTitle,onHighlight,onIdentity,onVisit,onClose,returnLabel}:{
  state:Campaign;realm:Realm;identity:RealmIdentity;account?:string;world?:string;initialMission?:Journey;onExhibit:(mission:Journey,id:City["id"])=>void;
  onExhibitCity:(id:City["id"])=>void;onTitle:(title:string)=>void;
  onHighlight:(key:string)=>void;onIdentity:()=>void;onVisit?:()=>void;onClose:()=>void;returnLabel?:string;
}) {
  const [city,setCity]=useState<City["id"]|"">("");
  const cityName=(id:City["id"])=>realm.places.find(place=>place.id===id)?.name??"uma cidade do Vale";
  const entries=bookEntries(state,cityName);
  const [folio,setFolio]=useState<"chronicle"|"discoveries"|"cooperation"|"titles">(initialMission?"discoveries":"chronicle");
  const [mission,setMission]=useState<Journey>(initialMission??"bridge");
  const [entryId,setEntryId]=useState<string>();
  const [achievements,setAchievements]=useState<CooperativeAchievement[]>([]);
  useEffect(()=>{
    if(!account&&!world){setAchievements([]);return;}
    let valid=true;
    void (world?sharedCall<{achievements:CooperativeAchievement[]}>("social",{world}):coopCall<{achievements:CooperativeAchievement[]}>("achievements"))
      .then(result=>{if(valid)setAchievements(result.achievements);}).catch(()=>{});
    return ()=>{valid=false;};
  },[account,world]);
  const sites=exhibitCities(realm);
  const recorded=journeyIds.filter(id=>state.adventure.discoveries[id]);
  const currentMission=recorded.includes(mission)?mission:recorded[0];
  const found=currentMission&&state.adventure.discoveries[currentMission];
  const displayCity=found&&(found.showcase??city);
  const displayStats=displayCity?realmEconomy(realm).find(entry=>entry.city.id===displayCity):undefined;
  const requirement=found&&displayStats?exhibitRequirement(displayStats,found.object):undefined;
  const prospect=displayStats&&!requirement?exhibitProspect(state,displayStats,currentMission):undefined;
  const showCare=found&&(found.object==="watershed"||found.object==="inscription");
  const projected=prospect&&(prospect.food>0?"+"+formatProduction(prospect.food)+" alimentos/h":
    prospect.materials>0?"+"+formatProduction(prospect.materials)+" materiais/h":
    prospect.heritage>0?"+1 tipo de patrimônio":
    showCare?prospect.care>0?"+"+formatProduction(prospect.care)+" pontos de satisfação com abastecimento pleno":
      "A cidade já atingiu a meta máxima de satisfação com abastecimento pleno.":undefined);
  const titles=reignTitles(state);
  const featured=entries.filter(entry=>state.adventure.highlights.includes(entry.id));
  const ordered=[...featured,...entries.filter(entry=>!state.adventure.highlights.includes(entry.id))];
  const page=Math.max(0,ordered.findIndex(entry=>entry.id===entryId));
  const entry=ordered[page];
  const active=folio==="discoveries"&&!found||folio==="cooperation"&&!achievements.length?"chronicle":folio;
  const leaf=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{if(leaf.current)leaf.current.scrollTop=0;},[active,currentMission]);
  return <section className="reign-hall reign-scene reign-book-scene" data-folio={active} aria-label="Livro do Reinado">
    <header className="reign-scene-title"><BookOpen aria-hidden="true"/><h2>Livro do Reinado</h2><RealmStock/></header>
    <button className="reign-scene-close" type="button" aria-label={returnLabel??"Fechar livro"} onClick={onClose}>{returnLabel?<ArrowLeft/>:<X/>}</button>
    <section className="reign-book-cover" aria-label="Identidade do reinado">
      <div className="reign-book-caption"><CrestMark crest={identity.crest}/><strong>{identity.name}</strong>
        {(identity.sovereign||state.adventure.title)&&<span>{[identity.sovereign,state.adventure.title].filter(Boolean).join(" · ")}</span>}
      </div>
      <nav className="reign-book-leaves" aria-label="Índice do Livro">
        <button type="button" aria-pressed={active==="chronicle"} onClick={()=>setFolio("chronicle")}>Crônica</button>
        {found&&<button type="button" aria-pressed={active==="discoveries"} onClick={()=>setFolio("discoveries")}>Descobertas</button>}
        {achievements.length>0&&<button type="button" aria-pressed={active==="cooperation"} onClick={()=>setFolio("cooperation")}>Legado cooperativo</button>}
        <button type="button" aria-pressed={active==="titles"} onClick={()=>setFolio("titles")}>Títulos e brasão</button>
      </nav>
    </section>
    <div className="reign-scene-paper reign-book-leaf" ref={leaf}>
      {active==="chronicle"&&<article className="reign-book-record" aria-label="Marcos do império">
        {entry?<><small>{entry.at===undefined?"Corte":reignDay(entry.at)}</small><h3>{entry.label}</h3>
          <img src={capitalView} alt=""/>
          <button type="button" aria-pressed={state.adventure.highlights.includes(entry.id)} onClick={()=>onHighlight(entry.id)}>
            <Bookmark aria-hidden="true"/>{state.adventure.highlights.includes(entry.id)?"Em destaque":"Destacar"}
          </button>
        </>:<h3>Marcos do império</h3>}
        {ordered.length>1&&<nav className="reign-book-pagination" aria-label="Páginas dos marcos">
          <button type="button" aria-label="Página anterior" disabled={page===0} onClick={()=>setEntryId(ordered[page-1]?.id)}>‹</button>
          <span aria-live="polite">{page+1} / {ordered.length}</span>
          <button type="button" aria-label="Próxima página" disabled={page===ordered.length-1} onClick={()=>setEntryId(ordered[page+1]?.id)}>›</button>
        </nav>}
      </article>}
      {active==="titles"&&<div className="reign-adventure-form reign-book-edit" id="reign-book-titles">
        <ReignChoice label="Título exibido" value={state.adventure.title??""} onChange={onTitle}
          choices={[{value:"",label:"Sem título"},...titles.map(title=>({value:title,label:title}))]}/>
        <button type="button" onClick={onIdentity}>Escolher brasão</button>{onVisit&&<button type="button" onClick={onVisit}>Visitar outro império</button>}
      </div>}
      {active==="discoveries"&&found&&<div className="reign-mission-result" id="reign-book-discoveries"><h3>{discoveries[found.object].title}</h3><p>{discoveries[found.object].description}</p>
        {recorded.length>1&&<ReignChoice label="Descoberta" value={currentMission} onChange={value=>{setMission(value as Journey);setCity("");}}
          choices={recorded.map(id=>({value:id,label:journeys[id].name}))}/>}
        <p>{exhibitEffects[found.object]}</p>
        {requirement&&<p aria-live="polite">{requirement}</p>}
        {projected&&<p aria-live="polite">{projected}</p>}
        {found.showcase?<button type="button" onClick={()=>{if(found.showcase)onExhibitCity(found.showcase);}}>Ver exposição em {cityName(found.showcase)} no mapa</button>:
          <><p>Dedique a descoberta a um monumento já construído. {costLabel(exhibitCost)}.</p>
          {sites.length?<div className="reign-adventure-form"><ReignChoice label="Cidade da exposição" value={city} onChange={setCity}
            choices={[{value:"",label:"Escolha uma cidade"},...sites.map(site=>({value:site.id,label:site.name}))]}/>
            <button type="button" disabled={!city||!canPay(state.stock,exhibitCost)} onClick={()=>{if(city)onExhibit(currentMission,city);}}>Dedicar monumento</button></div>:
            <p>Quando erguer um monumento, você poderá dedicar a descoberta àquela cidade.</p>}</>}
      </div>}
      {active==="cooperation"&&<section id="reign-book-cooperation" aria-label="Legado cooperativo">
        <h3>Legado cooperativo</h3>
        <ol className="reign-chronicle-list">{achievements.map(achievement=><li key={achievement.project} data-milestone="true">
          <small>{new Date(achievement.completed).toLocaleDateString("pt-BR")}</small><strong>{achievement.name}</strong>
        </li>)}</ol>
      </section>}
    </div>
  </section>;
}
