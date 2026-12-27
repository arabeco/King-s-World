import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Check, Flag, Plus, RefreshCw } from "lucide-react";
import { ResourceMark } from "./ResourceMark";
import { resources, type Campaign, type Resource } from "./campaign";
import { coopCall, coopErrors, type ValeCooperation } from "./valeCooperation";
import { ReignChoice, ReignQuantity } from "./ReignControls";
import { reignTouch } from "./reignFeel";
import { useReignSectionTransition } from "./useReignSectionTransition";

type Proposal={id:string;incoming:boolean;give_resource:Resource;give_amount:number;want_resource:Resource;want_amount:number;
  counterpart?:string|null; accepted:string|null;closed:"cancelled"|"declined"|null;expires:string};
type Project={id:string;name:string;food:number;materials:number;gold:number;completed:string|null;totals:Record<Resource,number>};
export type CooperativeAchievement={project:string;name:string;completed:string};
export type CooperationStatus={trades:Proposal[];project:Project|null;achievements:CooperativeAchievement[]};
const keys=Object.keys(resources) as Resource[];
const stamp=(value:string)=>new Date(value).toLocaleDateString("pt-BR",{day:"numeric",month:"short",year:"numeric"});
const expiresAt=(value:string)=>new Date(value).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
const codePattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const tradeStatus=(offer:Proposal)=>offer.accepted?"Aceita em "+stamp(offer.accepted):offer.closed==="cancelled"?"Cancelada":
  offer.closed==="declined"?"Recusada":Date.parse(offer.expires)<=Date.now()?"Expirada":"Em aberto";

type Parcel={resource:Resource;amount:number};
function TradeImpact({treasury,outgoing,incoming}:{treasury:Pick<Campaign,"stock"|"reserve">;outgoing:Parcel;incoming:Parcel}){
  if(outgoing.resource===incoming.resource||!Number.isFinite(outgoing.amount)||!Number.isFinite(incoming.amount)||
    outgoing.amount<=0||incoming.amount<=0)return null;
  const out=treasury.stock[outgoing.resource]-outgoing.amount;
  const after=treasury.stock[incoming.resource]+incoming.amount;
  const amount=(value:number,resource:Resource)=>Math.floor(value+1e-7).toLocaleString("pt-BR")+" "+resources[resource].toLowerCase();
  return <div className="reign-trade-impact" role="note" aria-label="Efeito estimado no meu tesouro">
    <strong>Meu tesouro após a troca</strong>
    {out< -1e-7?<span>Faltam {amount(Math.ceil(-out),outgoing.resource)} para cobrir sua parte.</span>:
      <span>{amount(Math.max(0,out),outgoing.resource)} · {amount(after,incoming.resource)}</span>}
    {out>=-1e-7&&out<treasury.reserve[outgoing.resource]-1e-7&&<small>O saldo sairia abaixo da reserva de {resources[outgoing.resource].toLowerCase()}.</small>}
  </div>;
}

export function CooperationPanel({game,target,onWorldChange,openProjects=false,call=coopCall,peers,treasury}:{
  game:Pick<ValeCooperation,"active"|"queueCount"|"message"|"pull"|"enter"|"exit">;
  target:string;onWorldChange:()=>void;openProjects?:boolean;call?:typeof coopCall;peers?:{id:string;name:string}[];
  treasury?:Pick<Campaign,"stock"|"reserve">;
}) {
  const [status,setStatus]=useState<CooperationStatus>();
  const [activeTrade,setActiveTrade]=useState<string>();
  const [tradeView,setTradeView]=useState<"contracts"|"compose"|"projects">(openProjects?"projects":target?"compose":"contracts");
  const content=useReignSectionTransition(tradeView);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState("");
  const [confirm,setConfirm]=useState(false);
  const [code,setCode]=useState(target);
  const [give,setGive]=useState<Resource>("food");
  const [want,setWant]=useState<Resource>("materials");
  const [pay,setPay]=useState("5");
  const [receive,setReceive]=useState("5");
  const [resource,setResource]=useState<Resource>("food");
  const [amount,setAmount]=useState("1");
  const available=game.active&&!game.queueCount&&!busy;
  useEffect(()=>{
    if(!game.active)return;
    let current=true;
    void call<CooperationStatus>("status").then(result=>{if(current)setStatus(result);})
      .catch(()=>{if(current)setFeedback("A cooperação está indisponível neste momento.");});
    return ()=>{current=false;};
  },[game.active,call]);
  async function run(work:()=>Promise<void>,success="") {
    if(busy)return;
    setBusy(true);setFeedback("");
    try{await work();setFeedback(success);if(success)reignTouch("dispatch");}
    catch(error){setFeedback(coopErrors[(error as Error).message]??"Não foi possível concluir. Tente novamente quando estiver conectado.");reignTouch("blocked");}
    finally{setBusy(false);}
  }
  function action(kind:string,args:Record<string,unknown>={},success="") {
    void run(async()=>{
      setStatus(await call<CooperationStatus>(kind,args));
      if(kind==="accept"||kind==="contribute")await game.pull().catch(()=>{});
    },success);
  }
  function propose(event:FormEvent) {
    event.preventDefault();
    if(!available)return;
    const id=crypto.randomUUID();
    void run(async()=>{
      setStatus(await call<CooperationStatus>("propose",{id,code:code.trim(),give,want,pay:Number(pay),receive:Number(receive)}));
      setActiveTrade(id);
      setTradeView("contracts");
    },"Proposta enviada.");
  }
  const project=status?.project;
  const selected=status?.trades.find(trade=>trade.id===activeTrade)
    ??status?.trades.find(trade=>tradeStatus(trade)==="Em aberto")??status?.trades[0];
  const parcels=selected?(selected.incoming
    ? [{resource:selected.want_resource,amount:selected.want_amount},{resource:selected.give_resource,amount:selected.give_amount}]
    : [{resource:selected.give_resource,amount:selected.give_amount},{resource:selected.want_resource,amount:selected.want_amount}]):[];
  return <section className="reign-cooperation reign-contract-desk" aria-label="Comércio e projetos">
    {!game.active?<article className="reign-mission-result">
      <h3>Reinado cooperativo</h3>
      <p>Seu tesouro cooperativo parte de um início validado pelo servidor. Sua partida solo fica disponível ao voltar.</p>
      {confirm?<div className="valley-actions">
        <button type="button" disabled={busy} onClick={()=>void run(async()=>{await game.enter();onWorldChange();})}>Confirmar entrada</button>
        <button type="button" disabled={busy} onClick={()=>setConfirm(false)}>Cancelar</button>
      </div>:<button type="button" onClick={()=>setConfirm(true)}>Entrar no reinado cooperativo</button>}
    </article>:<>
      {busy&&<p className="reign-network-progress" role="status">Processando no Vale…</p>}
      <div className="valley-actions reign-cooperation-toolbar">
        {!peers&&<button type="button" disabled={busy} onClick={()=>{game.exit();setStatus(undefined);setConfirm(false);onWorldChange();}}>Voltar ao reinado solo</button>}
      </div>
      {game.queueCount>0&&<p role="status">Aguardando o envio de {game.queueCount} operações antes de movimentar o tesouro.</p>}
      {game.message&&<p role="status">{game.message}</p>}
      <header className="reign-market-actions">
        {tradeView==="contracts"?<h3>Contratos e recibos</h3>:
          (!peers||tradeView==="compose")&&<div className="reign-market-heading">
            <button className="reign-market-quiet" type="button" aria-label="Contratos e recibos" title="Voltar aos contratos" onClick={()=>setTradeView("contracts")}><ArrowLeft aria-hidden="true"/></button>
            {tradeView==="compose"&&<h3>Propor uma troca</h3>}
          </div>}
        <div className="reign-market-commands">
          {!peers&&tradeView!=="projects"&&<button className="reign-market-quiet" type="button" onClick={()=>setTradeView("projects")}>Projetos da aliança</button>}
          <button className="reign-market-quiet reign-market-refresh" aria-label="Atualizar comércio e projetos" title="Atualizar comércio e projetos" type="button" disabled={busy} onClick={()=>action("status")}><RefreshCw aria-hidden="true"/></button>
          {tradeView==="contracts"&&<button className="reign-scene-primary" type="button" onClick={()=>setTradeView("compose")}><Plus aria-hidden="true"/>Propor troca</button>}
        </div>
      </header>
      <div className="reign-market-floor" ref={content}>
        {tradeView==="compose"&&<form className="reign-trade-form" onSubmit={propose}>
              <div className="reign-exchange"><div className="reign-trade-side"><ReignChoice label="Sai do meu tesouro"
                value={give} onChange={setGive} choices={keys.map(value=>({value,label:resources[value],preview:<ResourceMark resource={value}/>}))}/>
              <ReignQuantity label="Quantidade oferecida" max={1000000} value={pay} onChange={setPay}/></div>
              <div className="reign-trade-side"><ReignChoice label="Entra no meu tesouro"
                value={want} onChange={setWant} choices={keys.map(value=>({value,label:resources[value],preview:<ResourceMark resource={value}/>}))}/>
              <ReignQuantity label="Quantidade pedida" max={1000000} value={receive} onChange={setReceive}/></div>
              </div>
              {treasury&&<TradeImpact treasury={treasury} outgoing={{resource:give,amount:Number(pay)}} incoming={{resource:want,amount:Number(receive)}}/>}
              <div className="reign-market-recipient">{peers?<ReignChoice label="Soberano" value={code} onChange={setCode}
                choices={[{value:"",label:"Escolher soberano"},...peers.map(peer=>({value:peer.id,label:peer.name}))]}/>:
                <label>Código do soberano<input value={code} onChange={e=>setCode(e.target.value)} maxLength={36} required/></label>}
              <button className="reign-scene-primary" disabled={!available||give===want||!(peers?peers.some(peer=>peer.id===code):codePattern.test(code.trim()))}>Enviar proposta</button></div>
            </form>}
        {tradeView==="contracts"&&(selected?<article className="reign-trade-contract reign-approved-paper" aria-label={selected.incoming?"Proposta recebida":"Proposta enviada"}>
          <header><Flag aria-hidden="true"/><div><small>{selected.accepted?"Recibo de troca":selected.incoming?"Proposta recebida":"Proposta enviada"}</small>
            <h3>{selected.incoming?"De ":"Para "}{selected.counterpart??"outro soberano"}</h3></div>
            <span className="reign-contract-seal">{tradeStatus(selected)}</span></header>
          <div className="reign-contract-parcels">{parcels.map(({resource,amount},index)=><div key={index} data-direction={index?"in":"out"}>
            <small>{index?<ArrowDown/>:<ArrowUp/>}{index?"Entra no meu tesouro":"Sai do meu tesouro"}</small>
            <ResourceMark resource={resource}/><strong>{amount.toLocaleString("pt-BR")} {resources[resource].toLowerCase()}</strong>
          </div>)}</div>
          {treasury&&selected.incoming&&tradeStatus(selected)==="Em aberto"&&
            <TradeImpact treasury={treasury} outgoing={parcels[0]} incoming={parcels[1]}/>}
          {tradeStatus(selected)==="Em aberto"&&<footer><small>Válida até {expiresAt(selected.expires)}</small>
            <div className="reign-contract-actions">
              {selected.incoming?<><button type="button" disabled={!available} className="reign-market-quiet" onClick={()=>action("decline",{id:selected.id},"Proposta recusada.")}>Recusar troca</button>
                <button className="reign-scene-primary" type="button" disabled={!available} onClick={()=>action("accept",{id:selected.id},"Troca concluída. Recibo registrado.")}><Check/> Aceitar troca</button></>:
                <button type="button" disabled={!available} className="reign-market-quiet" onClick={()=>action("cancel",{id:selected.id},"Proposta cancelada.")}>Cancelar proposta</button>}
            </div>
          </footer>}
          {status&&status.trades.length>1&&<label className="reign-contract-picker">Consultar outra troca<select value={selected.id} onChange={event=>setActiveTrade(event.target.value)}>
            {status.trades.map(trade=><option key={trade.id} value={trade.id}>
              {trade.counterpart??(trade.incoming?"Recebida":"Enviada")} · {tradeStatus(trade)} · {trade.give_amount} {resources[trade.give_resource].toLowerCase()} por {trade.want_amount} {resources[trade.want_resource].toLowerCase()}
            </option>)}
          </select></label>}
        </article>:<p className="reign-approved-paper reign-empty-contract">{status?"Nenhuma proposta ou recibo.":"Consultando contratos…"}</p>)}
        {tradeView==="projects"&&<div><article className="reign-alliance-project">
          <header className="reign-works-drawing">
            <img className="reign-project-model" src={new URL("./art/stone-bridge.webp",import.meta.url).href} alt=""/>
            <h3>{project?.name??"Obra da aliança"}</h3>
          </header>
          {!project?<><p>A liderança pode iniciar a Ponte da Aliança. Cada membro decide se quer contribuir.</p>
            <button type="button" disabled={!available} onClick={()=>action("project",{},"Obra iniciada.")}>Iniciar Ponte da Aliança</button></>:
            <><ul className="reign-project-ledger">{keys.map(key=><li key={key}><ResourceMark resource={key}/>
              <span>{resources[key]} · {project.totals[key]} / {project[key]}<meter aria-label={"Contribuições de "+resources[key].toLowerCase()} max={project[key]} value={project.totals[key]}/></span></li>)}</ul>
              {project.completed?<p>Concluída em {stamp(project.completed)}. Os contribuintes receberam um registro no Livro do Reinado.</p>:
                <form className="reign-adventure-form" onSubmit={e=>{
                  e.preventDefault();
                  if(available&&Number(amount)>=1&&Number(amount)<=project[resource]-project.totals[resource])
                    action("contribute",{id:crypto.randomUUID(),project:project.id,resource,amount:Number(amount)},"Contribuição registrada.");
                }}>
                  <ReignChoice label="Recurso da contribuição" value={resource} choices={keys.map(value=>({value,label:resources[value]}))}
                    onChange={value=>{setResource(value);setAmount("1");}}/>
                  <ReignQuantity label="Quantidade da contribuição" max={Math.max(1,project[resource]-project.totals[resource])}
                    value={amount} onChange={setAmount}/>
                  <button className="reign-primary" disabled={!available||Number(amount)<1||Number(amount)>project[resource]-project.totals[resource]}>
                    Contribuir para a obra
                  </button>
                </form>}
            </>}
        </article></div>}
      </div>
    </>}
    {feedback&&<p role="status">{feedback}</p>}
  </section>;
}
