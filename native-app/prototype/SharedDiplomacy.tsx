import { Capacitor } from "@capacitor/core";
import { useCallback, useState, type FormEvent } from "react";
import { ArrowLeftRight, Flag, Handshake, Landmark, Route, Shield, ScrollText, X } from "lucide-react";
import { AlliancePanel } from "./AlliancePanel";
import { CooperationPanel, type CooperationStatus } from "./CooperationPanel";
import { CrestMark, type RealmIdentity } from "./ReignHud";
import { forgetSharedReign, sharedCall, sharedError, type SharedReign, type SharedState, type SharedOffer } from "./useSharedReign";
import type { PublicCity } from "./sharedValleyReign";
import type { Resource } from "./campaign";
import { reignTouch } from "./reignFeel";
import { useReignSectionTransition } from "./useReignSectionTransition";

export function SharedDiplomacy({game,identity,onVisit,onClose,onWorlds}:{
  game:SharedReign;identity:RealmIdentity;onVisit:(city:PublicCity)=>void;onClose:()=>void;onWorlds:()=>void;
}) {
  const [tab,setTab]=useState<"neighbors"|"links"|"trade"|"alliance"|"projects">("neighbors");
  const content=useReignSectionTransition(tab,true);
  const [invite,setInvite]=useState("");
  const [confirmLeave,setConfirmLeave]=useState(false);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [peer,setPeer]=useState("");
  const state=game.state!;
  const {world}=game;
  const own=state.realms.find(realm=>realm.slot===state.slot);
  const neighbors=state.realms.filter(realm=>realm.slot!==state.slot);
  const peers=neighbors.filter(realm=>!realm.departed).map(realm=>({id:String(realm.slot),name:realm.name}));
  const recipient=neighbors.find(realm=>!realm.departed&&String(realm.slot)===peer)??neighbors.find(realm=>!realm.departed);
  const [selectedSlot,setSelectedSlot]=useState<number>();
  const envoy=neighbors.find(realm=>realm.slot===selectedSlot)??neighbors[0];
  const [showWorld,setShowWorld]=useState(false);
  const linkOffers=state.offers.filter(offer=>offer.type==="link");

  const market=useCallback(async <T,>(action:string,args:Record<string,unknown>={}):Promise<T>=>{
    if(action==="propose")await sharedCall(action,{...args,world,type:"trade",to:Number(args.code)});
    else if(action!=="status")await sharedCall(action,{world,...args});
    const [next,extras]=await Promise.all([sharedCall<SharedState>("state",{world,privateRevision:0,regions:{}}),
      sharedCall<Pick<CooperationStatus,"project"|"achievements">>("social",{world})]);
    const status:CooperationStatus={...extras,trades:next.offers.filter(item=>item.type==="trade").map(item=>{
      const incoming=item.recipient===next.slot;
      return {id:item.id,incoming,give_resource:item.terms.give as Resource,give_amount:Number(item.terms.pay),
        want_resource:item.terms.want as Resource,want_amount:Number(item.terms.receive),
        counterpart:next.realms.find(realm=>realm.slot===(incoming?item.sender:item.recipient))?.name,
        accepted:item.state==="accepted"?item.created_at:null,
        closed:item.state==="declined"||item.state==="cancelled"?item.state:null,expires:item.expires};
    })};
    return status as T;
  },[world]);
  const alliance=useCallback(<T,>(operation:string,args?:Record<string,unknown>):Promise<T>=>
    sharedCall<T>(operation==="kw_vale_alliance_status"?"alliance-status":"alliance-action",{world,...args}),[world]);

  async function run(action:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setNotice("");
    try{await action();reignTouch("dispatch");}
    catch(error){setNotice(sharedError(error));reignTouch("blocked");}
    finally{setBusy(false);}
  }
  function share(){
    void run(async()=>{
      const {code}=await sharedCall<{code:string}>("invite",{world});
      const url=new URL(location.pathname,location.origin);
      url.searchParams.set("convite",code);
      setInvite(Capacitor.isNativePlatform()?code:url.href);
    });
  }
  function propose(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!recipient)return;
    const data=new FormData(event.currentTarget);
    void run(async()=>{
      await sharedCall("propose",{world,id:crypto.randomUUID(),type:"link",to:recipient.slot,
        from:data.get("from"),destination:data.get("destination")});
      setNotice("Proposta de ligação enviada.");await game.pull();
    });
  }
  function respond(action:string,item:SharedOffer){
    void run(async()=>{await sharedCall(action,{world,id:item.id});await game.pull();});
  }
  return <section className="reign-hall reign-scene reign-embassy-scene" data-room-tab={tab} aria-label="Diplomacia">
    <header className="reign-scene-title"><Handshake aria-hidden="true"/><h2>{tab==="trade"?"Comércio do Vale":"Diplomacia do Vale"}</h2></header>
    <button className="reign-scene-close" type="button" aria-label="Fechar diplomacia" onClick={onClose}><X/></button>
    <div className="reign-embassy-stage">
      <div className="reign-embassy-standard"><CrestMark crest={identity.crest}/><strong>{state.title}</strong></div>
      <nav className="reign-embassy-tabs" aria-label="Diplomacia do Vale">
        {([["neighbors","Soberanos",Flag],["links","Ligações",Route],["trade","Comércio",ArrowLeftRight],["alliance","Alianças",Shield],["projects","Projetos da aliança",ScrollText]] as const)
          .map(([id,label,Icon])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon aria-hidden="true"/>{label}</button>)}
      </nav>
    </div>
    <div className="reign-scene-paper reign-embassy-paper" ref={content}>
    {busy&&<p className="reign-network-progress" role="status">Processando no Vale…</p>}
    {tab==="neighbors"&&<>
      {!showWorld&&<section className="reign-envoy-feature" aria-label="Soberanos vizinhos">
        {envoy?<><header>{envoy.crest?<CrestMark crest={envoy.crest}/>:<Flag aria-hidden="true"/>}
          <div><h3>{envoy.name}</h3><small>{envoy.departed?"Império preservado":"Soberano do Vale"}</small></div></header>
          <div className="reign-envoy-cities">{envoy.cities.map(city=><button type="button" key={city.id}
            className={city.id==="capital"?"reign-scene-primary":undefined} onClick={()=>onVisit(city)}>
            <Landmark aria-hidden="true"/>{city.id==="capital"?"Visitar capital":city.name}</button>)}</div>
          {neighbors.length>1&&<nav className="reign-envoy-switch" aria-label="Escolher soberano">{neighbors.map(realm=><button
            type="button" key={realm.slot} aria-pressed={realm.slot===envoy.slot} onClick={()=>setSelectedSlot(realm.slot)}>{realm.name}</button>)}</nav>}
        </>:<><h3>Seu Vale</h3><p>Ainda não há outros soberanos neste Vale.</p></>}
      </section>}
      <button type="button" className="reign-scene-secondary" aria-expanded={showWorld} onClick={()=>setShowWorld(!showWorld)}>
        {showWorld?"Voltar aos soberanos":"Convites e permanência"}</button>
      {showWorld&&<section className="reign-embassy-world" aria-label="Convites e permanência">
        <h3>{state.title}</h3>
        {state.mode==="public"&&!Capacitor.isNativePlatform()&&<label>Link público do Vale
          <input readOnly value={new URL("./vale-piloto.html?publico="+state.id,location.href).href} onFocus={event=>event.target.select()}/>
        </label>}
        {state.host&&state.mode==="private"&&<button type="button" disabled={busy} onClick={share}>Gerar convite</button>}
        {invite&&<label>{Capacitor.isNativePlatform()?"Código do convite":"Link do convite"}<input readOnly value={invite} onFocus={event=>event.target.select()}/></label>}
        {confirmLeave?<div role="group" aria-label="Confirmar saída do Vale">
          <p>Suas cidades e ligações sairão do mapa e a vaga ficará livre para outro soberano. Esta saída é definitiva. Para preservar seu império no Vale, continue neste mundo e volte quando quiser.</p>
          <button type="button" disabled={busy||game.queueCount>0} onClick={()=>void run(async()=>{
            await sharedCall("leave-world",{world,confirmed:true});
            forgetSharedReign(game.account,world);
            onWorlds();
          })}>Liberar vaga e sair definitivamente</button>
          <button type="button" disabled={busy} onClick={()=>setConfirmLeave(false)}>Continuar neste Vale</button>
        </div>:<button type="button" disabled={busy||game.queueCount>0} onClick={()=>setConfirmLeave(true)}>Abandonar este Vale</button>}
      </section>}
    </>}
    {tab==="links"&&<div className="reign-diplomacy-grid"><section className="reign-mission-result">
      <h3>Ligar cidades</h3>
      {recipient&&<form className="reign-adventure-form" onSubmit={propose}>
        <label>Soberano<select value={String(recipient.slot)} onChange={event=>setPeer(event.target.value)}>
          {peers.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Minha cidade<select name="from">{own?.cities.map(city=><option key={city.id} value={city.id}>{city.name}</option>)}</select></label>
        <label>Cidade vizinha<select key={recipient.slot} name="destination">{recipient.cities.map(city=><option key={city.id} value={city.id}>{city.name}</option>)}</select></label>
        <button disabled={busy}>Propor ligação</button>
      </form>}
    </section><section aria-label="Acordos territoriais">
      {linkOffers.map(item=>{
        const incoming=item.recipient===state.slot;
        const origin=state.realms.find(realm=>realm.slot===item.sender);
        const destination=state.realms.find(realm=>realm.slot===item.recipient);
        const pending=item.state==="pending"&&Date.parse(item.expires)>Date.now();
        return <article key={item.id} className="reign-mission-result">
          <strong>{origin?.name} ↔ {destination?.name}</strong>
          <p>{origin?.cities.find(city=>city.id===item.terms.from)?.name} ↔ {destination?.cities.find(city=>city.id===item.terms.destination)?.name}</p>
          <span>{({pending:"Pendente",accepted:"Aceita",declined:"Recusada",cancelled:"Cancelada"})[item.state as "pending"]}</span>
          {pending&&<div className="valley-actions">{incoming?<><button type="button" disabled={busy} onClick={()=>respond("accept",item)}>Aceitar ligação</button>
            <button type="button" disabled={busy} onClick={()=>respond("decline",item)}>Recusar</button></>:
            <button type="button" disabled={busy} onClick={()=>respond("cancel",item)}>Cancelar</button>}</div>}
        </article>;
      })}
    </section></div>}
    {tab==="alliance"&&<AlliancePanel identity={identity} peers={peers} call={alliance} onProjects={()=>setTab("projects")}/>}
    {(tab==="trade"||tab==="projects")&&<CooperationPanel key={tab} target="" peers={peers} openProjects={tab==="projects"} treasury={game.checkpoint?.campaign}
      game={{active:true,queueCount:game.queueCount,message:game.message,pull:game.pull,enter:async()=>{},exit:()=>{}}} call={market} onWorldChange={()=>{}}/>}
    {notice&&<p role="status">{notice}</p>}
    </div>
  </section>;
}
