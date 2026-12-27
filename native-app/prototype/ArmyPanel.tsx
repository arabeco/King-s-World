import {useRef,useState,type ReactNode} from "react";
import {Swords,Shield,UsersRound,Flag,Compass,Check,X,Plus,Minus} from "lucide-react";
import {armyAt,armyCapacity,armyQuote,armyUpkeep,type ArmyOrder} from "./army";
import {buildingUnlocked,type Campaign,type cityNetwork} from "./campaign";
import type {City} from "./cities";
import {ResourceCost,ResourceMark} from "./ResourceMark";
import {townTypes,townType} from "./cityType";
import "./army.css";

type Town=ReturnType<typeof cityNetwork>["cities"][number];
const art={
 camp:new URL("../../public/images/cenas-cozy/mapa-acampamento.jpg",import.meta.url).href,
 troops:new URL("../../public/images/troop-royal-guard.jpg",import.meta.url).href,
 patrol:new URL("../../public/images/troop-scouts.jpg",import.meta.url).href,
};
export function ArmyPanel({towns,state,score,projects,onOrder,onFortify,children}:{towns:Town[];state:Campaign;score:ReactNode;projects:ReactNode;
 onOrder:(city:City["id"],order:ArmyOrder,count:number)=>void;onFortify:(city:City,kind:"watchtower"|"barracks")=>void;children:ReactNode}){
 const [tab,setTab]=useState<"army"|"defense"|"missions">("army");
 const [selected,select]=useState<City["id"]>(towns[0].stats.city.id);
 const [pending,prepare]=useState<ArmyOrder>();
 const [count,setCount]=useState(1);
 const submitted=useRef(false);
 const town=towns.find(t=>t.stats.city.id===selected)??towns[0],city=town.stats.city;
 const post=armyAt(state,city.id),capacity=armyCapacity(town.status.population,town.stats.barracks,city.specialty);
 const config={id:city.id,population:town.status.population,barracks:town.stats.barracks,specialty:city.specialty,connected:town.stats.connected,governor:town.stats.governor};
 const quote=pending?armyQuote(state,config,pending,count):undefined;
 const total=towns.reduce((sum,t)=>sum+armyAt(state,t.stats.city.id).soldiers,0);
 const trained=towns.reduce((sum,t)=>sum+armyAt(state,t.stats.city.id).trained,0);
 const upkeep=armyUpkeep(total);
 const labels={recruit:"Recrutar moradores",train:"Treinar soldados",patrol:"Enviar patrulha",release:"Voltar à vida civil","cancel-training":"Cancelar treinamento",recall:"Recolher patrulha"};
 const confirm={recruit:"Confirmar recrutamento",train:"Iniciar treinamento",patrol:"Confirmar patrulha",release:"Dispensar do serviço","cancel-training":"Confirmar cancelamento",recall:"Confirmar recolhimento"};
 const action=(order:ArmyOrder)=>{submitted.current=false;setCount(1);prepare(order)};
 const complete=()=>{if(!submitted.current&&pending&&quote&&!quote.reason){submitted.current=true;onOrder(city.id,pending,count);prepare(undefined)}};
 const supplied=post.supplied&&town.stats.connected&&state.stock.food>0&&state.stock.gold>0;
 const quantity=pending!=="cancel-training"&&pending!=="recall";
 const remaining=(at:number)=>Math.max(0,Math.ceil(at-state.simulatedHours));
 return <div className="army-room">
  <div className="army-heading"><div><small>Forças do reino</small><h3>Seu exército</h3></div>{score}</div>
  <div className="army-overview">
   <img src={art.troops} alt=""/>
   <div><span><Swords/><b>{total}</b> militares</span><small>{trained} treinados · {total-trained} recrutas</small>
    <div className="army-maintenance"><ResourceMark resource="food"/>{upkeep.food.toLocaleString("pt-BR",{maximumFractionDigits:2})}/h
      <ResourceMark resource="gold"/>{upkeep.gold.toLocaleString("pt-BR",{maximumFractionDigits:2})}/h</div>
   </div>
   <nav aria-label="Seções militares">
    <button aria-pressed={tab==="army"} onClick={()=>{setTab("army");prepare(undefined)}}><Swords/>Exército</button>
    <button aria-pressed={tab==="defense"} onClick={()=>{setTab("defense");prepare(undefined)}}><Shield/>Defesas</button>
    <button aria-pressed={tab==="missions"} onClick={()=>{setTab("missions");prepare(undefined)}}><Compass/>Missões</button>
   </nav>
  </div>
  {tab==="army"&&<div className="army-content">
   <div className="army-cities" role="group" aria-label="Cidade do recrutamento">
    {towns.map(t=>{const p=armyAt(state,t.stats.city.id);return <button key={t.stats.city.id}
      aria-label={"Exército de "+t.stats.city.name} aria-pressed={city.id===t.stats.city.id}
      onClick={()=>{select(t.stats.city.id);prepare(undefined)}}>
      <img src={townTypes[townType(t.stats)].icon} alt=""/><span><strong>{t.stats.city.name}</strong><small>{p.soldiers} militares</small></span>
    </button>})}
   </div>
   <section className="army-garrison">
    <header><div><small>{town.stats.barracks?"Quartel":"Guarda local"} · {capacity} vagas</small><h4>{city.name}</h4></div>
      <span className="army-supply" data-low={!supplied}>{supplied?<Check/>:<Flag/>}{supplied?"Em ordem":"Sem provisões"}</span></header>
    <div className="army-allocation"><UsersRound/><span><strong>{Math.max(0,Math.floor(town.status.population)-post.soldiers)}</strong> civis</span>
      <Swords/><span><strong>{post.soldiers}</strong> militares</span></div>
    <div className="army-readiness"><span>Treinamento</span><meter aria-label="Soldados treinados" min={0} max={Math.max(1,post.soldiers)} value={post.trained}/>
      <b>{post.trained}/{post.soldiers}</b></div>
    {(post.training||post.patrol)&&<div className="army-tasks" role="status">
      {post.training&&<span><Swords/>{post.training.count} em treinamento · {remaining(post.training.readyAt)} h{!supplied&&" · aguardando provisões"}<button onClick={()=>action("cancel-training")}>Cancelar</button></span>}
      {post.patrol&&<span><Flag/>{post.patrol.count} em patrulha · {remaining(post.patrol.readyAt)} h{!supplied&&" · aguardando provisões"}<button onClick={()=>action("recall")}>Recolher</button></span>}
    </div>}
    {!pending?<div className="army-actions">
      <button className="army-recruit" disabled={post.soldiers>=capacity||!town.stats.connected} onClick={()=>action("recruit")}><Plus/><span>Recrutar<small>{Math.max(0,capacity-post.soldiers)} vagas livres</small></span></button>
      <button disabled={!!post.training||post.soldiers===post.trained} onClick={()=>action("train")}><Swords/><span>Treinar<small>{post.soldiers-post.trained} recrutas</small></span></button>
      <button disabled={!!post.patrol||!post.trained} onClick={()=>action("patrol")}><Flag/><span>Patrulhar<small>Segurança da cidade</small></span></button>
      {!!post.soldiers&&<button className="army-release" disabled={!!post.training||!!post.patrol} onClick={()=>action("release")}><UsersRound/>Voltar à vida civil</button>}
    </div>:<section className="army-confirm" aria-label="Preparar ordem militar">
      <header><h4>{labels[pending]}</h4><button onClick={()=>prepare(undefined)} aria-label="Cancelar ordem militar"><X/></button></header>
      <div className="army-quantity">{quantity&&<><button aria-label="Diminuir quantidade" disabled={count<=1} onClick={()=>setCount(count-1)}><Minus/></button>
        <output aria-label="Quantidade de moradores">{count}</output><button aria-label="Aumentar quantidade" disabled={count>=8||!!pending&&!!armyQuote(state,config,pending,count+1).reason} onClick={()=>setCount(count+1)}><Plus/></button></>}
        <ResourceCost cost={quote!.cost} stock={state.stock}/></div>
      <p>{pending==="recruit"?"Continuam morando aqui. Servir reduz o trabalho civil e acrescenta alimentos e soldo à manutenção.":
        pending==="train"?"Treinamento leva "+quote!.hours+" h. Comando do governador reduz a duração.":
        pending==="patrol"?"Patrulha de "+quote!.hours+" h. Equipes maiores voltam mais cedo e ajudam mais a satisfação.":
        pending==="cancel-training"?"Os recrutas ficam disponíveis para novas ordens. O custo do treinamento não é reembolsado.":
        pending==="recall"?"A patrulha volta sem relatório nem recompensa. As provisões usadas não são reembolsadas.":
        "Voltam ao trabalho civil. Equipamentos usados não são reembolsados."}</p>
      {quote?.reason&&<small role="status">{quote.reason}</small>}
      <button className="army-confirm-action" disabled={!!quote?.reason} onClick={complete}>{confirm[pending]}</button>
    </section>}
   </section>
  </div>}
  {tab==="defense"&&<div className="army-defense">
    <div className="army-defense-cities">{towns.map(t=><article key={t.stats.city.id}><img src={townTypes[townType(t.stats)].icon} alt=""/>
      <h4>{t.stats.city.name}</h4><span data-ready={t.stats.tower}><Shield/>{t.stats.tower?"Torre ativa":"Sem torre"}</span>
      <span data-ready={t.stats.barracks}><Swords/>{t.stats.barracks?"Quartel ativo":"Guarda local"}</span>
      <small>{armyCapacity(t.status.population,t.stats.barracks,t.stats.city.specialty)} vagas militares</small>
      {!t.stats.tower&&<button disabled={!buildingUnlocked("watchtower",state.rank)} onClick={()=>onFortify(t.stats.city,"watchtower")}><Shield/>Construir torre</button>}
      {!t.stats.barracks&&<button disabled={!buildingUnlocked("barracks",state.rank)} onClick={()=>onFortify(t.stats.city,"barracks")}><Swords/>{buildingUnlocked("barracks",state.rank)?"Construir quartel":"Quartel · Nobre"}</button>}
      </article>)}</div>
    <div className="army-builds">{projects}</div>
  </div>}
  {tab==="missions"&&<div className="army-missions"><article className="army-patrol-card"><img src={art.patrol} alt=""/>
    <div><small>Proteção das cidades</small><h4>Patrulhas</h4><p>Escolha soldados treinados na guarnição da cidade.</p>
      <button onClick={()=>{setTab("army");prepare(undefined)}}><Flag/>Ver guarnições</button></div></article>
    <details className="army-expeditions"><summary><Compass/><span>Expedições<small>Aventuras e descobertas</small></span></summary>
      <div className="army-expedition-story"><img src={art.camp} alt=""/><div>{children}</div></div></details>
  </div>}
 </div>;
}
