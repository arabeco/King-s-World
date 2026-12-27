import {governors} from "./governance";
import { useState } from "react";
import { decisionReceipt } from "../../lib/cozy/decision-receipt";
import { ArrowLeft, ArrowRight, ArrowUp, Check, Coins, Crown, Route, ScrollText, Sparkles, Wheat, X } from "lucide-react";
import { canApproveMandate, canPay, capacities, cityNetwork, cityStatus, costLabel, councilOffer, decisionTitle, harvestChoice, storyReason,
  foundationQuote, legacyCandidates, luxuryCost, offlineLimitHours, resources, type Campaign, type mandateProposals, type realmEconomy, type developmentAdvice } from "./campaign";
import { governorsFor } from "./governance";
import { ResourceMark, RealmStock, ResourceCost } from "./ResourceMark";
import { NewCityBenefits } from "./BuildingBenefits";
import type { Luxury } from "./valley";
import { eventTitle, reignDay } from "./reignHistory";

const letter=new URL("./art/interface/dispatch.webp",import.meta.url).href;
const proposalKey=(proposal:Proposal)=>proposal.cityId+":"+proposal.kind;
const signed=(n: number)=>Math.abs(n)<.05 ? "0" : (n>0?"+":"−")+Math.abs(n).toLocaleString("pt-BR",{maximumFractionDigits:1});
type Resource = keyof typeof resources;

const ledger = ({food,materials,gold}: Campaign["stock"]) => ({supplies:food,materials,gold});
const receipt = (cost: Campaign["stock"],reward: Campaign["stock"]) =>
  decisionReceipt(ledger(cost),ledger(reward)).replaceAll("suprimentos","alimentos");
type Proposal = ReturnType<typeof mandateProposals>[number];
const mandateReason: Partial<Record<Proposal["kind"],string>> = {
  provisions:"A colheita da rede está abaixo do consumo e a reserva de alimentos está baixa.",
  fair:"A cidade tem margem para elevar a satisfação e a rede está abastecida.",
  barter:"Os celeiros têm excedente e há espaço no tesouro para receber ouro.",
  works:"Tomas encontrou materiais para abastecer as obras enquanto a reserva está baixa.",
  celebration:"A cidade chegou a doze moradores, está bem abastecida e tem uma praça para celebrar.",
  market:"A ligação pavimentada permite vender parte da reserva comum.",
};

const councilTabs = {chronicle:{label:"Crônica",icon:ScrollText},proposals:{label:"Propostas",icon:Sparkles},
  network:{label:"Rede de cidades",icon:Route},treasury:{label:"Tesouro",icon:Coins},ascension:{label:"Ascensão",icon:Crown}};
export type CouncilTab = keyof typeof councilTabs;

export function CampaignPanel({state,economy,cityLimit,proposals,works,castleLuxury,onApprove,onReserve,onInvest,onCity,onSimulate,onTrade,onClose,tab,onTab,onExpedition,initialProposal,
  treasuryResource,treasuryBack,onReturnFromTreasury,onReviewReserve,refined,onGovernor,guided,sync}: {
  treasuryBack?:string;
  sync?:{pendingDecisions:number;decisionError:string;dismissDecisionError:()=>void};
  guided?:boolean;
  refined?:boolean;onGovernor?:(hero:keyof typeof governors,proposal:string)=>void;
  state:Campaign; economy:ReturnType<typeof realmEconomy>;
  cityLimit:number;
  proposals:Proposal[]; castleLuxury?:Luxury;
  works:ReturnType<typeof developmentAdvice>;
  onApprove:(proposal:Proposal)=>boolean; onReserve:(resource:Resource,amount:number)=>void;
  onInvest:(target:"foundation"|"castle"|"works"|"route",cityId?:Proposal["cityId"])=>void;
  onCity:(city:ReturnType<typeof realmEconomy>[number]["city"])=>void;
  onSimulate?:()=>void; onTrade:()=>void; onClose:()=>void;
  tab:Exclude<CouncilTab,"ascension">; onTab:(tab:CouncilTab)=>void;
  onExpedition:()=>void;
  initialProposal?:string;
  treasuryResource?:Resource; onReturnFromTreasury?:()=>void; onReviewReserve:(resource:Resource)=>void;
}) {
  const governors=governorsFor(state);
  const [selectedProposal,setSelectedProposal]=useState(initialProposal??"");
  const [submitted,setSubmitted]=useState<Proposal>();
  const approved=submitted&&state.decisions.find(item=>!item.delegated&&item.cityId===submitted.cityId&&
    item.kind===submitted.kind&&item.at>=submitted.at-1);
  const [chroniclePage,setChroniclePage]=useState<"dispatch"|"record">("dispatch");
  const canReview=tab==="proposals";
  const featured=canReview?(proposals.find(proposal=>proposalKey(proposal)===selectedProposal)??proposals[0]):undefined;
  const sponsor=featured&&governors[featured.governor];
  const reason=featured&&(storyReason(featured.kind)??mandateReason[featured.kind]);
  const alternative=featured&&harvestChoice(featured.kind)&&proposals.find(other=>
    other.cityId===featured.cityId&&other.kind!==featured.kind&&harvestChoice(other.kind));
  const approval=featured&&canApproveMandate(state,featured);
  const hasFunds=featured&&canPay(state.stock,featured.cost);
  const protecting=featured&&hasFunds&&!approval?(Object.keys(resources) as Resource[])
    .find(resource=>featured.cost[resource]>0&&state.stock[resource]-featured.cost[resource]+1e-7<state.reserve[resource]):undefined;
  const offer=councilOffer(state);
  const delay=Math.max(0,state.councilUsedAt+8-state.simulatedHours);
  const reportCities=state.visit?.cities?.filter(city=>city.grown||Math.abs(city.satisfaction)>=1)??[];
  const placeToVisit=reportCities.map(report=>economy.find(stats=>stats.city.name===report.name)?.city).find(Boolean);
  const availableLegacy=legacyCandidates(state,economy)[0]?.city;
  const visit=state.visit;
  const since=visit?.since;
  const returnEvents=visit&&since!==undefined?state.decisions.filter(event=>event.at>since&&event.at<=since+visit.hours+1e-7):[];
  const events=state.decisions.slice(-8).reverse();
  const discoveries=state.history.events.slice(-7).reverse();
  const cityName=(id:Proposal["cityId"])=>economy.find(stats=>stats.city.id===id)?.city.name??"uma cidade do vale";
  const expansion=foundationQuote(state,economy);
  const foundationCost=expansion.cost;
  const canFound=economy.length<cityLimit&&expansion.available;
  const canRefine=castleLuxury&&castleLuxury!==state.rank&&canPay(state.stock,luxuryCost(state.rank));
  const network=cityNetwork(state,economy);
  const marketPartners=featured?.kind==="market"?network.cities.filter(({stats,status,balance})=>
    stats.city.id!==featured.cityId&&status.connected&&balance>=2):[];
  const capacity=capacities(economy);
  const linked=economy.filter(stats=>stats.connected).map(stats=>cityStatus(state,stats));
  const foodDemand=linked.reduce((sum,city)=>sum+city.demand,0);
  const rates={food:linked.reduce((sum,city)=>sum+city.food,0),
    materials:linked.reduce((sum,city)=>sum+city.materials,0),gold:linked.reduce((sum,city)=>sum+city.gold,0)};
  if(tab==="treasury")return <TreasuryScene state={state} rates={rates} capacity={capacity}
    foodDemand={foodDemand} onReserve={onReserve} onClose={onClose} initialResource={treasuryResource} backLabel={treasuryBack} onReturn={onReturnFromTreasury}/>;
  return <section className="reign-hall reign-scene reign-council-scene" data-council-tab={tab} aria-label="Conselho do império">
    <header className="reign-scene-title"><ScrollText aria-hidden="true"/><h2>{councilTabs[tab].label}</h2><RealmStock/></header>
    <button className="reign-scene-close" type="button" aria-label="Fechar conselho" onClick={onClose}><X/></button>
    <div className="reign-council-stage">
      {sponsor&&featured&&<figure className="reign-council-witness">
        <img src={sponsor.portrait} alt=""/><figcaption>{refined&&onGovernor?
          <button type="button" onClick={()=>onGovernor(featured.governor,proposalKey(featured))}>{sponsor.name}</button>:<strong>{sponsor.name}</strong>}
          <span>Governa {cityName(featured.cityId)}</span></figcaption>
      </figure>}
      <nav className="reign-scene-nav" aria-label="Seções do conselho">
        {(Object.keys(councilTabs) as CouncilTab[]).filter(id=>!guided||id!=="ascension").map(id=>{
          const {label,icon:Icon}=councilTabs[id];
          return <button key={id} type="button" aria-pressed={tab===id} onClick={()=>{setChroniclePage("dispatch");onTab(id);}}><Icon aria-hidden="true"/>{label}</button>;
        })}
      </nav>
    </div>
    <div className="reign-scene-paper reign-council-paper" key={tab}>
    {sync?.decisionError&&<div className="council-result" role="alert">
      {sync.decisionError}<button type="button" onClick={sync.dismissDecisionError} aria-label="Dispensar aviso"><X/></button>
    </div>}
    {!!sync?.pendingDecisions&&<div className="council-result" role="status">
      <ScrollText/>{navigator.onLine?"Sincronizando":"Sem conexão · na fila"} · {sync.pendingDecisions} {sync.pendingDecisions===1?"decisão":"decisões"}
    </div>}
    {canReview&&approved&&!sync?.pendingDecisions&&!sync?.decisionError&&<div className="council-result" role="status">
      <Check/>{decisionTitle(approved.kind)} · {cityName(approved.cityId)} · Aprovada
    </div>}
    {tab==="chronicle"&&<nav className="reign-council-pages" aria-label="Páginas da crônica">
      <button type="button" aria-pressed={chroniclePage==="dispatch"} onClick={()=>setChroniclePage("dispatch")}>Despachos</button>
      <button type="button" aria-pressed={chroniclePage==="record"} onClick={()=>setChroniclePage("record")}>Marcos e acontecimentos</button>
    </nav>}
    {featured&&sponsor&&<div className="reign-council-assembly">
      <article className="reign-approved-paper reign-council-letter">
        <header><small><ScrollText/> Proposta de {cityName(featured.cityId)}</small>
          <h3>{decisionTitle(featured.kind)}</h3>{!refined&&<p>{reason}</p>}</header>
        {!refined&&featured.kind==="market"&&<p className="reign-market-context">
          {marketPartners.length>0&&<>Excedente na rede em {marketPartners.map(partner=>partner.stats.city.name).join(", ")}. </>}
          Após a venda, restam {Math.floor(state.stock.food-featured.cost.food)} alimentos, com {Math.max(32,state.reserve.food)} protegidos.
        </p>}
        <dl className="reign-letter-effects">
          <div><dt>Custo</dt><dd>{costLabel(featured.cost)||"Sem custo"}</dd></div>
          <div><dt><ArrowUp/> Ganho previsto</dt><dd>{[
            Object.values(featured.reward).some(Boolean)?costLabel(featured.reward):"",featured.satisfaction>0?signed(featured.satisfaction)+" p.p. de satisfação temporária":""
          ].filter(Boolean).join(" · ")||"Resultado indicado na proposta"}</dd></div>
        </dl>
        {refined&&(featured.kind==="market"?<p className="reign-market-context">
          Restam {Math.floor(state.stock.food-featured.cost.food)} alimentos após a venda · {Math.max(32,state.reserve.food)} protegidos.
          {marketPartners.length>0&&<> Excedente em {marketPartners.map(partner=>partner.stats.city.name).join(", ")}.</>}
        </p>:<p>{reason}</p>)}
        {alternative&&<button type="button" className="harvest-choice" onClick={()=>setSelectedProposal(proposalKey(alternative))}>
          Uma só remessa · escolher {costLabel(alternative.reward)} <ArrowRight/>
        </button>}
        <footer>{(!refined||!approval)&&<small>{approval?"Disponível dentro das reservas":protecting?
          "A reserva de "+resources[protecting].toLowerCase()+" protege parte desse saldo.":"O saldo atual não cobre o custo."}</small>}
          {protecting&&<button type="button" onClick={()=>onReviewReserve(protecting)}>Rever reserva de {resources[protecting].toLowerCase()}</button>}
          <button className="reign-scene-primary" type="button" disabled={!approval} onClick={()=>{
            if(onApprove(featured))setSubmitted(featured);
          }}>
            <Check/> Aprovar {decisionTitle(featured.kind).toLowerCase()}
          </button>
        </footer>
      </article>
    </div>}
    {tab==="chronicle"&&chroniclePage==="dispatch"&&
    <section className="reign-council-desk" id="vale-dispatch-log" aria-label="Despachos">
    {state.adventure.order&&<button className="reign-dispatch" type="button" onClick={onExpedition}><Route/>
      <span><strong>{!state.adventure.order.choice&&state.simulatedHours>=state.adventure.order.arrives?
        "Uma decisão nas ruínas":"Acompanhar a expedição"}</strong><small>Ruínas da velha ponte</small></span>
    </button>}
    <div className="reign-council-summary reign-sealed-report">
    <img src={letter} alt="" width={76} height={55}/>
    <div>{state.visit ? <>
      <h3>Seu reino avançou</h3><small>{state.visit.hours.toLocaleString("pt-BR",{maximumFractionDigits:1})} h desde a última visita</small>
      <ul className="reign-return-resources">{(Object.keys(resources) as Resource[]).map(k=><li key={k}>
        <ResourceMark resource={k}/><span>{signed(state.visit!.delta[k])} {resources[k].toLowerCase()}</span>
      </li>)}</ul>
      <p>{state.visit.grown>0 ? state.visit.grown+" novos moradores" : "População estável"}{state.stock.food<24 ? " · Celeiros pedem atenção." : "."}</p>
      {!!returnEvents.length&&<p>{returnEvents.length} {returnEvents.length===1?"decisão administrativa no período":"decisões administrativas no período"}.</p>}
      {state.visit.hours>=offlineLimitHours&&<p>Este balanço cobre até 30 dias de ausência.</p>}
      {!!reportCities.length&&<ul className="valley-visit-cities">{reportCities.map(city=><li key={city.name}>
        <strong>{city.name}</strong> · {city.governor ? city.governor+" · " : ""}{city.priority}
        <small>{city.grown ? "+"+city.grown+" moradores · " : ""}{signed(city.satisfaction)} p.p. de satisfação</small>
      </li>)}</ul>}
    </> : <><h3>Despachos do Vale</h3><p>Nenhum despacho de retorno nesta sessão.</p></>}</div>
    </div>
    {!state.adventure.order&&!state.adventure.discoveries.bridge&&<button className="reign-dispatch" type="button" onClick={onExpedition}>
      <Route aria-hidden="true"/><span><strong>Uma travessia esquecida</strong>
        <small>Conheça as ruínas da velha ponte e o que será preciso para explorá-las.</small></span><ArrowRight aria-hidden="true"/>
    </button>}
    {(proposals.length>0||works.length>0)&&<button className="reign-dispatch" type="button" onClick={()=>onTab("proposals")}>
      <Sparkles/><span><strong>{proposals.length?decisionTitle(proposals[0].kind):works[0].title}</strong>
        <small>{cityName(proposals[0]?.cityId??works[0].city.id)} · Ver propostas</small></span><ArrowRight/>
    </button>}
    {availableLegacy&&<button className="reign-dispatch" type="button" onClick={()=>onTab("ascension")}>
      <Crown aria-hidden="true"/><span><strong>Ver obras de legado</strong><small>{availableLegacy.name} já reúne marcos de patrimônio.</small></span><ArrowRight aria-hidden="true"/>
    </button>}
    {placeToVisit&&<button className="reign-dispatch" type="button" onClick={()=>onCity(placeToVisit)}>
      <Route aria-hidden="true"/><span><strong>Visitar {placeToVisit.name}</strong>
      <small>Ver como a cidade mudou</small></span><ArrowRight aria-hidden="true"/>
    </button>}
    </section>}
    {tab==="chronicle"&&chroniclePage==="record"&&<section className="reign-council-record" aria-label="Crônica do Conselho">
    {!!discoveries.length&&<><h3 id="vale-reign-milestones">Marcos do reinado</h3>
      <ol className="reign-chronicle-list">{discoveries.map((event,i)=><li key={i}
        data-milestone={["foundation","ascension","legacy","discovery","exhibit"].includes(event.kind)||undefined}>
        <small>{reignDay(event.at)}</small><strong>{eventTitle(event,cityName,state)}</strong>
      </li>)}</ol></>}
    {!!events.length&&<><h3>Acontecimentos recentes</h3>
      <ul className="valley-visit-cities">{events.map(event=>{
        const city=economy.find(stats=>stats.city.id===event.cityId)?.city.name??event.cityId;
        const hero=governors[event.governor];
        return <li className="reign-event" key={event.cityId+event.kind+event.at}><img src={hero.portrait} alt=""/>
          <div><strong>{decisionTitle(event.kind)} · {city}</strong>
          <small>{hero.name} · {event.delegated?"Por mandato":"Com aprovação do soberano"} · Dia {Math.floor(event.at/24)+1}</small>
          <small>{receipt(event.cost,event.reward)}{event.satisfaction>0?" · "+signed(event.satisfaction)+" p.p. de satisfação temporária":""}</small></div>
        </li>;
      })}</ul>
    </>}
    {onSimulate&&<button type="button" onClick={onSimulate}>Simular retorno em 8 h</button>}
    </section>}
    {tab==="proposals"&&<>
    {!proposals.length&&!works.length&&(!guided||!canFound)&&<section className="reign-council-decision">
      <h3>Obras do reino</h3>
      <p>Consulte a rede de cidades para ver moradores, produção e abastecimento antes de investir.</p>
      <button type="button" onClick={()=>onTab("network")}>Ver rede de cidades</button>
    </section>}
    {(proposals.some(proposal=>proposal!==featured&&proposal!==alternative)||works.length>0)&&<><h3>{refined?(featured?"Outros assuntos do Conselho":"Assuntos do Conselho"):"Recomendações dos governadores"}</h3>
      <ul className="valley-visit-cities reign-dispatches">{proposals.filter(proposal=>proposal!==featured&&proposal!==alternative).map(proposal=><li key={proposalKey(proposal)} className="reign-dispatch">
        <img src={governors[proposal.governor].portrait} alt=""/><div>
          <strong>{decisionTitle(proposal.kind)} · {cityName(proposal.cityId)}</strong>
          <small>{receipt(proposal.cost,proposal.reward)}</small>
          <button type="button" onClick={()=>{setSelectedProposal(proposalKey(proposal));document.querySelector(".reign-council-assembly")?.scrollIntoView({block:"start"});}}>Ler proposta</button>
        </div>
      </li>)}{works.map(({city,governor,reason,title,kind})=><li key={city.id} className="reign-dispatch">
        {governor?<img src={governors[governor].portrait} alt=""/>:<Route/>}<div>
        <strong>{title} · {city.name}</strong><small>{governor?governors[governor].name+" · ":""}{reason}</small>
        <button type="button" onClick={()=>onInvest(kind,city.id)}>{kind==="route"?"Ver ligação":"Planejar obra"} em {city.name}</button></div>
      </li>)}</ul>
    </>}
    {(canFound||canRefine)&&<><h3>{guided?canFound?"Expanda o reino":"Aprimore o castelo":"Investir a prosperidade"}</h3>
      {guided&&canFound&&<NewCityBenefits/>}
      <div className="valley-actions">
        {canFound&&<button className={guided&&!featured&&!works.length?"reign-scene-primary":undefined} type="button" onClick={()=>onInvest("foundation")}>Planejar nova cidade</button>}
        {guided&&canFound&&<ResourceCost cost={foundationCost} stock={state.stock}/>}
        {canRefine&&<button type="button" onClick={()=>onInvest("castle")}>Aprimorar o Castelo Real</button>}
      </div>
    </>}
    <details open={!guided||undefined} className="realm-offer">
    <summary>{offer.name}</summary>
    {guided?<p><ResourceCost cost={offer.cost} stock={state.stock}/> → <ResourceCost cost={offer.yield}/></p>:
      <p>{costLabel(offer.cost)} por {costLabel(offer.yield)}.</p>}
    <button type="button" disabled={delay>.0001||!canPay(state.stock,offer.cost)} onClick={onTrade}>
      {delay>.0001 ? "Nova proposta em "+Math.ceil(delay)+" h" : "Aceitar proposta"}
    </button></details>
    </>}
    {tab==="network"&&<>
      <h3>Quem abastece o vale</h3>
      <p>Estimativa para a próxima hora. A colheita cobre primeiro o consumo local. O excedente e as reservas atendem as cidades ligadas pelo tesouro comum.</p>
      {!!network.ties.length&&<ul className="reign-flow-list">{network.ties.filter(tie=>tie.quantity>=.05).map(tie=>
        <li key={tie.from.id+tie.to.id}><Wheat/><strong>{tie.from.name}</strong><ArrowRight/><strong>{tie.to.name}</strong>
          <small>{signed(tie.quantity)} alimentos/h</small></li>)}</ul>}
      <ul className="reign-network-grid">{network.cities.map(({stats,status:city,balance:surplus,roles,reserve,uncovered})=>{
        return <li key={stats.city.id}>
          <strong>{stats.city.name}</strong>
          {roles.length>0&&<small className="reign-network-role">{roles.join(" · ")}</small>}
          <small>{city.connected ? (surplus>=0
            ? signed(surplus)+" alimentos/h após o consumo local"
            : signed(surplus)+" alimentos/h em relação ao consumo local")+
            " · "+signed(city.materials)+" materiais/h · "+signed(city.gold)+" ouro/h" : "Sem ligação com a capital"}</small>
          {stats.city.id!=="capital"&&stats.connected&&<small>{["","Terra","Cascalho","Pedra","Imperial"][stats.routeQuality]}
            {city.commercialBonus>0?" · "+signed(city.commercialBonus)+" ouro/h pelas rotas":""}</small>}
          {reserve>=.05&&<small>{signed(reserve)} alimentos da reserva na próxima hora</small>}
          {uncovered>=.05&&<small>Faltam {signed(uncovered).slice(1)} alimentos na próxima hora</small>}
          <button type="button" onClick={()=>onCity(stats.city)}>Visitar {stats.city.name}</button>
          {state.rank!=="rustic"&&stats.city.id!=="capital"&&stats.routeQuality===1&&(stats.market||stats.ports>0)&&
            <button type="button" onClick={()=>onInvest("route",stats.city.id)}>Ver ligação de {stats.city.name}</button>}
        </li>;
      })}</ul>
    </>}
    </div>
    
  </section>;
}

function TreasuryScene({state,rates,capacity,foodDemand,onReserve,onClose,initialResource,onReturn,backLabel}:{
  backLabel?:string;
  state:Campaign;rates:Campaign["stock"];capacity:Campaign["stock"];foodDemand:number;
  onReserve:(resource:Resource,amount:number)=>void;onClose:()=>void;
  initialResource?:Resource;onReturn?:()=>void;
}) {
  const [resource,setResource]=useState<Resource>(initialResource??"food");
  const [draft,setDraft]=useState<number|null>(null);
  const number=(amount:number)=>Math.floor(amount).toLocaleString("pt-BR");
  const balance=state.stock[resource], limit=capacity[resource];
  const reserved=state.reserve[resource];
  const label=resources[resource];
  return <section className="reign-hall reign-scene reign-treasury-scene" aria-label="Tesouro do Reinado" data-resource={resource}>
    <header className="reign-scene-title"><Coins aria-hidden="true"/><h2>Tesouro do Reinado</h2><RealmStock/></header>
    <button className="reign-scene-close" type="button" aria-label={onReturn?backLabel??"Voltar ao Conselho":"Fechar tesouro"}
      autoFocus={Boolean(onReturn)} onClick={onReturn??onClose}>{onReturn?<ArrowLeft/>:<X/>}</button>
    <nav className="reign-treasury-resources" aria-label="Recursos do tesouro">
      {(Object.keys(resources) as Resource[]).map(key=><button key={key} type="button" aria-pressed={resource===key}
        onClick={()=>{setResource(key);setDraft(null);}}>
        <ResourceMark resource={key}/><span>{resources[key]}<strong>{number(state.stock[key])}</strong></span>
      </button>)}
    </nav>
    <div className="reign-scene-paper reign-treasury-paper">
      <div className="reign-treasury-heading"><ResourceMark resource={resource}/><div>
        <h3>{label}</h3><strong>{number(balance)}</strong>
      </div></div>
      {draft===null?<div className="reign-treasury-details">
        <div className="reign-treasury-stock"><span>Estoque</span><strong>{number(balance)} de {number(limit)}</strong>
          <meter min={0} max={limit} value={Math.min(balance,limit)} aria-label={`Ocupação de ${label.toLowerCase()}`}/>
        </div>
        <dl><div><dt>Produção por hora</dt><dd>{signed(rates[resource])}</dd></div>
          {resource==="food"&&<div><dt>Consumo por hora</dt><dd>{signed(-foodDemand)}</dd></div>}
          <div><dt>Em reserva</dt><dd>{number(Math.min(balance,reserved))}</dd></div>
        </dl>
        <button type="button" className="reign-scene-primary" onClick={()=>setDraft(reserved)}>Ajustar reserva</button>
      </div>:<form className="reign-treasury-details" onSubmit={event=>{
        event.preventDefault();
        if(draft!==reserved)onReserve(resource,draft);
        setDraft(null);
      }}>
        <label htmlFor="vale-reserve-amount">Proteger {label.toLowerCase()}</label>
        <output htmlFor="vale-reserve-amount">{number(draft)}</output>
        <div className="reign-reserve-touch">
          <button type="button" aria-label="Diminuir em 1" disabled={draft===0} onClick={()=>setDraft(draft-1)}>−</button>
          <input id="vale-reserve-amount" type="range" min={0} max={999} value={draft}
            onChange={event=>setDraft(event.currentTarget.valueAsNumber)}/>
          <button type="button" aria-label="Aumentar em 1" disabled={draft===999} onClick={()=>setDraft(draft+1)}>+</button>
        </div>
        <div className="reign-scene-actions"><button type="button" onClick={()=>setDraft(null)}>Cancelar</button>
          <button type="submit" className="reign-scene-primary">Guardar reserva</button></div>
      </form>}
    </div>
  </section>;
}
