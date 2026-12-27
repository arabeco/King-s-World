import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Crown, Flag, Hammer, Landmark, LockKeyhole, Route, Sparkles, Wheat, X } from "lucide-react";
import { ascensionQuote, canPay, influenceGoals, legacyCandidates, legacyCost, luxuryOrder, resources, type Campaign, type realmEconomy } from "./campaign";
import { influenceSeal } from "./RealmInfluence";
import { ResourceMark, RealmStock } from "./ResourceMark";
import type { Art } from "./landscape";
import { luxuryLevels, type Luxury } from "./valley";
import "./ascension-screen.css";

const panorama = new URL("./art/interface/ascension-valley.webp", import.meta.url).href;
const eras: Record<Luxury, {roman:string; material:string}> = {
  rustic:{roman:"I",material:"Madeira, palha e pedra bruta"},
  prosperous:{roman:"II",material:"Telhas de barro e alvenaria"},
  noble:{roman:"III",material:"Cantaria e fachadas ornamentadas"},
  royal:{roman:"IV",material:"Colunas, escultura e pedra lavrada"},
  imperial:{roman:"V",material:"Mármore claro e ouro"},
};

type Quote = NonNullable<ReturnType<typeof ascensionQuote>>;
type Economy = ReturnType<typeof realmEconomy>;

function castleArt(art:Art|null, rank:Luxury) {
  return art?.[rank==="royal"?"citadel":"citadel-luxury-"+rank]?.url;
}

function Cost({stock,cost}:{stock:Campaign["stock"];cost:Campaign["stock"]}) {
  return <ul className="ascension-cost" aria-label="Requisitos do tesouro">
    {(Object.keys(resources) as (keyof typeof resources)[]).filter(resource=>cost[resource]>0).map(resource=>
      <li key={resource} data-ready={stock[resource]>=cost[resource]} title={resources[resource]}>
        <ResourceMark resource={resource}/>
        <span><strong>{Math.floor(stock[resource])} / {cost[resource]}</strong><small>{resources[resource]}</small></span>
        {stock[resource]>=cost[resource]?<Check aria-hidden="true"/>:<LockKeyhole aria-hidden="true"/>}
      </li>)}
  </ul>;
}

function Requirements({ascent,state,onAscend,onCity,onFound,onInfluence}:{ascent:Quote;state:Campaign;onAscend:()=>void;onInfluence?:()=>void;
  onCity?:(city:Quote["cityProgress"][number]["city"])=>void;onFound?:()=>void}) {
  if(ascent.influence){
    const {total,points}=ascent.influence;
    const enough=total>=points;
    const qualified=ascent.qualified>=ascent.cities;
    const town=ascent.cityProgress.find(item=>!item.ready);
    const needCity=ascent.cityProgress.length<ascent.cities;
    return <>
      <header className="ascension-objective-heading">
        <div><p>Rumo a {luxuryLevels[ascent.target]}</p><h2>Requisitos</h2></div>
        {ascent.available?<Check aria-label="Tudo pronto"/>:<LockKeyhole aria-label="Em andamento"/>}
      </header>
      <div className="ascension-requirement-body" key={ascent.target}>
        <div className="realm-conditions">
          <div className="goal-influence" data-ready={enough}>
            <img src={influenceSeal} alt=""/>Influência <strong>{total} / {points}</strong>
            <progress aria-label="Meta de influência" value={Math.min(total,points)} max={points}/>
          </div>
          <p>Vale a soma das cinco áreas. Você mantém os pontos.</p>
          <strong>{qualified?"✓ ":""}{Math.min(ascent.qualified,ascent.cities)}/{ascent.cities} {ascent.cities===1?"cidade apta":"cidades aptas"}</strong>
          <p>Estrada até a Capital · 6 moradores · {ascent.satisfaction}% de satisfação permanente</p>
          {ascent.target!=="prosperous"&&<strong>{ascent.selfSufficient?"✓ Alimentos suficientes":"A produção deve cobrir o consumo."}</strong>}
          <Cost stock={state.stock} cost={ascent.cost}/>
        </div>
      </div>
      {ascent.available?<button type="button" className="ascension-primary" onClick={onAscend}><Crown/>Celebrar ascensão</button>:
        needCity&&onFound?<button type="button" className="ascension-primary" onClick={onFound}><Flag/>Planejar nova cidade</button>:
        !qualified&&town&&onCity?<button type="button" className="ascension-primary" onClick={()=>onCity(town.city)}>Ver {town.city.name}<ArrowRight/></button>:
        !enough&&onInfluence?<button type="button" className="ascension-primary" onClick={onInfluence}>Escolher área<ArrowRight/></button>:
        <button type="button" className="ascension-primary" disabled><LockKeyhole/>Celebrar ascensão</button>}
    </>;
  }
  const compact=ascent.compact;
  const compactReady=Boolean(compact&&compact.qualified>=compact.cities);
  const qualified = ascent.qualified>=ascent.cities;
  const suggestFoundation=onFound&&!ascent.available&&!compactReady&&!ascent.specializedReady&&ascent.cityProgress.length<ascent.cities;
  const citiesToImprove=ascent.cityProgress.filter(progress=>!progress.ready);
  const pathReady = ascent.paths?.some(path=>path.ready)??true;
  const alternative=compactReady||ascent.specializedReady;
  const readyCount = Number(qualified||alternative)+Number(canPay(state.stock,ascent.cost))+
    (ascent.paths ? Number(ascent.selfSufficient)+Number(pathReady||alternative):0);
  const goalCount = ascent.paths?4:2;
  const visiblePath=ascent.paths?.find(path=>path.ready)??ascent.paths?.[0];
  const examples:Record<string,string>={
    landmarks:"Uma praça e uma biblioteca na mesma cidade qualificada já cobrem dois tipos de marco.",
    "civic-example":"Combine serviços como poço, jardim formal e enfermaria em duas cidades qualificadas.",
  };
  return <>
    <header className="ascension-objective-heading">
      <div><p>Para chegar a {luxuryLevels[ascent.target]}</p><h2>Objetivos</h2></div>
      <span aria-label={readyCount+" de "+goalCount+" objetivos cumpridos"}>{readyCount}/{goalCount}</span>
    </header>
    <div className="ascension-requirement-body" key={ascent.target}>
    <details className="realm-requirement-details" open>
    <summary>Progresso e caminhos de ascensão</summary>
    <div className="ascension-check" data-ready={qualified}>
      <Route aria-hidden="true"/>
      <div><h3>Cidades qualificadas</h3>
        <div className="ascension-seals" aria-hidden="true">
          {Array.from({length:ascent.cities},(_,index)=><i key={index} data-filled={index<ascent.qualified}>
            {index<ascent.qualified?<Check/>:<Landmark/>}</i>)}
        </div>
        <p>{ascent.qualified}/{ascent.cities} cidades ligadas, cada uma com 6+ moradores e {ascent.satisfaction}% de satisfação estrutural.</p>
        {suggestFoundation&&<button className="ascension-found" type="button" onClick={onFound}>
          <Flag aria-hidden="true"/>Planejar nova cidade
        </button>}
        {!qualified&&onCity&&citiesToImprove.length>0&&<details className="ascension-city-progress">
          <summary>Onde melhorar</summary>
          <ul>{citiesToImprove.map(progress=><li key={progress.city.id}>
            <button type="button" onClick={()=>onCity(progress.city)}>
              <strong>{progress.city.name}</strong>
              <small>{!progress.connected?"Sem ligação com a Capital":progress.population<6?
                progress.population+" de 6 moradores":(Math.floor(progress.satisfaction*10)/10).toLocaleString("pt-BR")+"% de "+ascent.satisfaction+"%"}</small>
              <ArrowRight aria-hidden="true"/>
            </button>
          </li>)}</ul>
        </details>}
      </div>
    </div>
    <Cost stock={state.stock} cost={ascent.cost}/>
    {ascent.paths&&<>
      <div className="ascension-check ascension-food" data-ready={ascent.selfSufficient}>
        <Wheat aria-hidden="true"/><div><h3>Abastecimento</h3><p>{ascent.selfSufficient?
          "A produção cobre o consumo.":"Cubra o consumo com a produção de alimentos."}</p></div>
      </div>
      <div className="ascension-paths">
        <h3>Escolha um caminho</h3>
        <p>{compact?"A rota regional pede as cidades qualificadas acima e um dos caminhos a seguir.":"Um destes caminhos basta para a ascensão."}</p>
        {ascent.paths.map(path=><details key={path.id} data-ready={path.ready} open={path===visiblePath}>
          <summary><span>{path.name}</span>{path.ready?<Check aria-label="Cumprido"/>:<Flag aria-label="Em andamento"/>}</summary>
          <p>{path.detail}</p>
          {!path.ready&&examples[path.id]&&<p>{examples[path.id]}</p>}
        </details>)}
      </div>
      {ascent.specialized&&<div className="ascension-paths">
        <h3>Reino especializado</h3>
        <p>{Math.min(ascent.qualified,ascent.specialized.cities)}/{ascent.specialized.cities} cidades qualificadas. Uma especialização pode substituir a rota regional.</p>
        {ascent.specialized.paths.map(path=><details key={path.id} data-ready={path.ready} open={path.ready}>
          <summary><span>{path.name}</span>{path.ready?<Check aria-label="Cumprido"/>:<Flag aria-label="Em andamento"/>}</summary>
          <p>{path.detail}</p>
        </details>)}
      </div>}
      {compact&&<div className="ascension-check" data-ready={compactReady}>
        <Landmark aria-hidden="true"/><div><h3>Reino de três cidades</h3>
          <p>{Math.min(compact.qualified,compact.cities)}/{compact.cities} cidades ligadas com {compact.population}+ moradores, {compact.services} tipos de serviço e {compact.satisfaction}% de satisfação estrutural. Este caminho substitui os requisitos da rota regional.</p>
        </div>
      </div>}
    </>}
    </details>
    </div>
    <button className="ascension-primary" type="button" onClick={onAscend} disabled={!ascent.available}>
      {ascent.available?<Crown aria-hidden="true"/>:<LockKeyhole aria-hidden="true"/>}Celebrar ascensão
    </button>
  </>;
}

export function AscensionScreen({soloInfluence,onInfluence,state,economy,art,realmName,announcement,navigation,onAscend,onLegacy,onCouncil,onClose,onCity,onNeighborhoods,onFound,onReign}:{
  soloInfluence:boolean; onInfluence?:()=>void;
  state:Campaign; economy:Economy; art:Art|null; realmName:string; announcement?:ReactNode;
  onAscend:()=>void; onLegacy:(city:Economy[number]["city"]["id"])=>void; onCouncil:()=>void; onClose:()=>void;
  onCity?:(city:Economy[number]["city"])=>void;
  onNeighborhoods?:()=>void;
  onFound?:()=>void;
  navigation?:ReactNode;
  onReign?:()=>void;
}) {
  const ascent=ascensionQuote(state,economy,soloInfluence);
  const [view,setView]=useState<Luxury>(ascent?.target??state.rank);
  const milestone=soloInfluence&&view!=="rustic"?influenceGoals[view]:undefined;
  const rank=useRef(state.rank);
  const dialog=useRef<HTMLDialogElement>(null);
  const reached=state.rank===view;
  const next=ascent?.target===view;
  const illustration=castleArt(art,view);
  const legacy=legacyCandidates(state,economy);

  useLayoutEffect(()=>{
    const node=dialog.current;
    node?.showModal();
    return ()=>node?.close();
  },[]);
  useLayoutEffect(()=>{
    if(rank.current===state.rank) return;
    rank.current=state.rank;
    setView(state.rank);
  },[state.rank]);

  return <dialog ref={dialog} className="ascension-screen" data-crown-navigation={Boolean(navigation)||undefined} aria-labelledby="ascension-title"
    onCancel={event=>{event.preventDefault();onClose();}} style={{backgroundImage:`url("${panorama}")`}}>
    {announcement}
    <header className="ascension-heading">
      <div><p>{realmName}</p><h1 id="ascension-title">Ascensão</h1></div>
      <RealmStock/>
      <nav aria-label="Sair da Ascensão">
        {onReign&&<select aria-label="Patamares do império" value={view} onChange={event=>setView(event.target.value as Luxury)}>
          {luxuryOrder.map(id=><option key={id} value={id}>{luxuryLevels[id]}</option>)}
        </select>}
        {!onReign&&<button autoFocus type="button" onClick={onCouncil}><ArrowLeft aria-hidden="true"/>Conselho</button>}
        <button type="button" onClick={onClose} aria-label="Fechar Ascensão"><X aria-hidden="true"/></button>
      </nav>
    </header>
    <div className="ascension-spread">
      <figure className="ascension-landmark" data-rank={view}>
        <div className="ascension-illustration" key={view}>{illustration&&<img src={illustration} alt="" draggable={false}/>}</div>
        <figcaption>
          <span>{reached ? "Seu patamar" : next ? "Próximo patamar" :
            luxuryOrder.indexOf(view)<luxuryOrder.indexOf(state.rank) ? "Conquistado" : "Patamar futuro"}</span>
          <strong>{luxuryLevels[view]}</strong>
          <small>{eras[view].material}</small>
        </figcaption>
      </figure>
      <section className="ascension-objectives" data-requirements={next} aria-label={next?"Requisitos da próxima ascensão":"Patamar selecionado"}>
        {next && ascent ? <Requirements onInfluence={onInfluence} ascent={ascent} state={state} onAscend={onAscend} onCity={onCity} onFound={onFound}/> : <>
          <header className="ascension-objective-heading">
            <div><h2>{state.rank==="imperial"&&reached ? "Legado do império" : reached ? "Patamar conquistado" :
              luxuryOrder.indexOf(view)<luxuryOrder.indexOf(state.rank) ? "Patamar anterior" : "Adiante na jornada"}</h2></div>
            <Crown aria-hidden="true"/>
          </header>
          {state.rank==="imperial"&&reached ? <>
            {onNeighborhoods&&<button className="ascension-primary" type="button" onClick={onNeighborhoods}>
              <Hammer aria-hidden="true"/>Planejar obras de bairro</button>}
            {economy.every(item=>state.legacyCities.includes(item.city.id))?
              <p>Todas as cidades do reino têm uma obra dedicada.</p>:<>
              <p>Dedique uma grande obra em uma cidade ligada que reúna dois tipos de marco.</p>
              <Cost cost={legacyCost} stock={state.stock}/>
            </>}
            <ul className="ascension-legacy">
              {economy.filter(item=>state.legacyCities.includes(item.city.id)).map(item=>
                <li key={item.city.id}><Check aria-hidden="true"/> Obra dedicada em {item.city.name}</li>)}
              {legacy.map(item=><li key={item.city.id}><button className="ascension-primary" type="button"
                disabled={!canPay(state.stock,legacyCost)} onClick={()=>onLegacy(item.city.id)}>
                <Sparkles aria-hidden="true"/>Dedicar obra em {item.city.name}</button></li>)}
            </ul>
            {!legacy.length&&!state.legacyCities.length&&<p>Reúna um memorial, um espaço público monumental ou um edifício cultural de dois tipos distintos.</p>}
          </> : <>
            {milestone&&<div className="goal-influence"><img src={influenceSeal} alt=""/>Influência mínima <strong>{milestone.points}</strong></div>}
            {ascent && <button className="ascension-primary" type="button" onClick={()=>setView(ascent.target)}>
              Ver requisitos de {luxuryLevels[ascent.target]} <ArrowRight aria-hidden="true"/>
            </button>}
          </>}
        </>}
      </section>
    </div>
    {!onReign&&<nav className="ascension-road" aria-label="Patamares do império">
      <ol>{luxuryOrder.map(rankId=>{
        const image=castleArt(art,rankId);
        return <li key={rankId} data-reached={luxuryOrder.indexOf(rankId)<=luxuryOrder.indexOf(state.rank)}>
          <button type="button" aria-current={rankId===state.rank?"step":undefined} aria-pressed={rankId===view}
            data-next={rankId===ascent?.target} onClick={()=>setView(rankId)}>
            <span className="ascension-road-art">{image&&<img src={image} alt="" draggable={false}/>}</span>
            <i aria-hidden="true">{eras[rankId].roman}</i>
            <span className="ascension-road-label">{luxuryLevels[rankId]}</span>
          </button>
        </li>;
      })}</ol>
    </nav>}
    {navigation}
  </dialog>;
}

