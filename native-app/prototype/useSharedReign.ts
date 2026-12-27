import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { sharedValleyGeography } from "./sharedValleyGeography";
import { applySharedIntent, sharedEconomyMap, type PublicCity, type SharedLink } from "./sharedValleyReign";
import { settleEconomy, type EconomyCheckpoint, type EconomyIntent } from "./valeEconomy";
import type { Piece } from "./valley";

export type SharedRegion = {revision:number;pieces:Record<string,Piece[]>};
export type SharedOffer={id:string;sender:number;recipient:number;type:"trade"|"link";state:string;expires:string;
  created_at:string;terms:Record<string,string|number>};
export type SharedState={id:string;seed:string;version:number;slot:number;title:string;host:boolean;mode:"solo"|"private"|"public";
  revision:number;mapRevision:number;allies?:number[];checkpoint:EconomyCheckpoint|null;offers:SharedOffer[];
  realms:{slot:number;name:string;departed?:boolean;crest?:"tower"|"crown"|"oak"|"banner";cities:PublicCity[]}[];links:SharedLink[];regions:Record<string,SharedRegion>};
const isDecision=(intent:EconomyIntent)=>intent.type==="resident"||intent.type==="river-choice"||intent.type==="mandate"||intent.type==="council-reply";
type QueueEntry={id:string;intent:EconomyIntent;at:number};
type Local={state:SharedState & {checkpoint:EconomyCheckpoint};queue:QueueEntry[];regions:Record<string,SharedRegion>};

export async function sharedCall<T>(action:string,fields:Record<string,unknown>={},signal?:AbortSignal):Promise<T>{
  const {data,error}=await getSupabaseBrowserClient().functions.invoke("vale-pilot",{body:{action,...fields},signal,...(signal?{timeout:15000}:{})});
  if(error){
    const context=(error as Error&{context?:Response}).context;
    const details=await context?.json?.().catch(()=>null);
    throw Error(details?.error??"KW_PILOT_SERVICE");
  }
  return data as T;
}
const storageKey=(account:string,world:string)=>"kw:vale-shared:campaign:v1:"+account+":"+world;
export function forgetSharedReign(account:string,world:string) {
  try {
    localStorage.removeItem(storageKey(account,world));
    localStorage.removeItem("kw:shared-valley:v1:"+account+":"+world);
  }catch{}
}
function readLocal(account:string,world:string):Local|null{
  try{
    const cached=JSON.parse(localStorage.getItem(storageKey(account,world))??"null") as Local|null;
    if(cached?.state.id===world&&[1,2].includes(cached.state.version)&&cached.state.checkpoint&&Array.isArray(cached.queue))return cached;
  }catch{}
  try{
    const old=JSON.parse(localStorage.getItem("kw:shared-valley:v1:"+account+":"+world)??"null");
    if(old?.state?.id===world&&old.state.version===1&&old.state.checkpoint&&Array.isArray(old.queue)&&Array.isArray(old.chunks))
      return {state:old.state,queue:old.queue,regions:Object.fromEntries(old.chunks)};
  }catch{}
  return null;
}
export const sharedMessages:Record<string,string>={
  foundation_unprepared:"Prepare a Capital e as cidades atuais antes de fundar. Confira a trilha do reino.",
  army_unavailable:"Ordem militar indisponível. Confira moradores, vagas, provisões e tropas ocupadas.",
  invalid_army:"Confira a cidade, a ordem e a quantidade de militares.",
  invalid_specialty:"Esta cidade não pode trocar de tipo.",invalid_policy:"Governador indisponível.",
  ascension_requirements:"Confira os requisitos de influência e o custo da ascensão.",
  action_unavailable:"Ação indisponível. Confira as condições do reino.",city_name:"Escolha outro nome para a cidade.",
  KW_PILOT_AUTH:"Entre novamente na sua conta.",KW_PILOT_MEMBERSHIP:"Este Vale está disponível apenas para seus membros.",
  KW_PILOT_INVITE:"O convite expirou ou já foi usado.",KW_PILOT_FULL:"Este Vale está cheio.",
  KW_PILOT_RETRY:"O Vale mudou durante a operação. Tente novamente.",KW_PILOT_FUNDS:"Um dos tesouros está sem recursos para a operação.",
  KW_PILOT_CAPACITY:"Não há espaço suficiente no armazém.",KW_PILOT_LINK:"Não há uma ligação livre ou ela já foi aprovada.",
  KW_PILOT_DEPARTED:"Você deixou este Vale.",KW_PILOT_SERVICE:"O serviço do Vale está indisponível.",insufficient_resources:"Recursos insuficientes.",
};
export const sharedError=(error:unknown)=>error instanceof Error?(sharedMessages[error.message]??error.message):"O Vale está indisponível.";

export function useSharedReign(account:string,world:string,onAccessLost:()=>void){
  const [local,setLocal]=useState(()=>readLocal(account,world));
  const [message,setMessage]=useState("");
  const [now,setNow]=useState(Date.now);
  const [openedAt]=useState(Date.now);
  const latest=useRef(local);
  const requested=useRef<string[]>([]);
  const flight=useRef<{command:boolean;controller:AbortController}|null>(null);
  const [decisionError,setDecisionError]=useState("");
  const mounted=useRef(false);
  const lost=useRef(onAccessLost);
  lost.current=onAccessLost;
  const persist=useCallback((next:Local)=>{
    latest.current=next;
    setLocal(next);
    try{localStorage.setItem(storageKey(account,world),JSON.stringify(next));}
    catch{setMessage("O navegador não conseguiu gravar os comandos pendentes.");}
  },[account,world]);
  const refresh=useCallback(async ()=>{
    if(!mounted.current||document.hidden||!navigator.onLine)return;
    const command=!!latest.current?.queue.length;
    // A poll started before a tap must never block or overwrite that tap.
    if(flight.current){
      if(flight.current.command||!command)return;
      flight.current.controller.abort();
    }
    const controller=new AbortController();
    flight.current={command,controller};
    const {signal}=controller;
    try{
      if(command){
        // Acknowledge in order. New taps join the same drain without waiting for a poll.
        while(mounted.current&&!document.hidden&&navigator.onLine){
          const head=latest.current?.queue[0];
          if(!head)return;
          const result=await sharedCall<{revision:number;checkpoint:EconomyCheckpoint;error?:string}>(
            "command",{world,id:head.id,intent:head.intent},signal);
          const current=latest.current;
          if(!mounted.current||signal.aborted||current?.queue[0]?.id!==head.id)return;
          if(!result?.checkpoint?.campaign||!Number.isInteger(result.revision)||result.revision<current.state.revision)
            throw Error("KW_PILOT_SERVICE");
          const rejected=isDecision(head.intent)&&result.error;
          const reason=rejected?"Decisão recusada. O saldo e as propostas foram atualizados.":result.error?sharedError(Error(result.error)):"";
          if(rejected)setDecisionError(reason);
          setMessage(reason);
          persist({...current,queue:current.queue.slice(1),state:{...current.state,
            revision:result.revision,checkpoint:result.checkpoint}});
          setNow(Date.now());
        }
        return;
      }
      const before=latest.current;
      const locations=requested.current;
      const next=await sharedCall<SharedState>("state",{world,privateRevision:before?.state.revision??0,
        regions:Object.fromEntries(locations.map(id=>[id,before?.regions[id]?.revision??-1]))},signal);
      if(!mounted.current||signal.aborted)return;
      const current=latest.current;
      if(current&&next.revision<current.state.revision)return;
      const checkpoint=next.checkpoint??current?.state.checkpoint;
      if(!checkpoint||![1,2].includes(next.version))throw Error("Versão do Vale indisponível.");
      const merged={...current?.regions,...next.regions};
      const wanted=new Set(locations);
      const keys=Object.keys(merged);
      for(const id of keys.slice(0,Math.max(0,keys.length-145)))if(!wanted.has(id))delete merged[id];
      const previous=current?.state;
      const realms=JSON.stringify(previous?.realms)===JSON.stringify(next.realms)?previous!.realms:next.realms;
      const links=JSON.stringify(previous?.links)===JSON.stringify(next.links)?previous!.links:next.links;
      const offers=JSON.stringify(previous?.offers)===JSON.stringify(next.offers)?previous!.offers:next.offers;
      if(!previous||previous.revision!==next.revision||previous.mapRevision!==next.mapRevision||
        String(previous.allies)!==String(next.allies)||previous.host!==next.host||previous.title!==next.title||previous.offers!==offers||Object.keys(next.regions).length){
        persist({state:{...next,realms,links,offers,checkpoint,regions:{}},queue:current?.queue??[],
          regions:Object.keys(next.regions).length?merged:current?.regions??{}});
      }
      setMessage(prior=>(prior===sharedMessages.KW_PILOT_SERVICE||prior.startsWith("Sem conexão."))?"":prior);
    }catch(error){
      if(!mounted.current||signal.aborted)return;
      if(error instanceof Error&&(["KW_PILOT_MEMBERSHIP","KW_PILOT_DEPARTED","KW_PILOT_AUTH"].includes(error.message))){
        forgetSharedReign(account,world);
        latest.current=null;setLocal(null);lost.current();
      }
      setMessage(sharedError(error));
    }finally{
      if(flight.current?.controller===controller)flight.current=null;
    }
  },[account,world,persist]);
  useEffect(()=>{
    mounted.current=true;
    void refresh();
    const timer=window.setInterval(()=>void refresh(),2200);
    const clock=window.setInterval(()=>{if(!document.hidden)setNow(Date.now());},15000);
    const wake=()=>{setNow(Date.now());void refresh();};
    document.addEventListener("visibilitychange",wake);
    const offline=()=>setMessage("Sem conexão. Os comandos ficam na fila deste dispositivo.");
    window.addEventListener("online",wake);window.addEventListener("offline",offline);
    return ()=>{mounted.current=false;flight.current?.controller.abort();flight.current=null;window.clearInterval(timer);window.clearInterval(clock);
      document.removeEventListener("visibilitychange",wake);window.removeEventListener("online",wake);window.removeEventListener("offline",offline);};
  },[refresh]);
  const seed=local?.state.seed,slot=local?.state.slot,version=local?.state.version;
  const geography=useMemo(()=>seed?sharedValleyGeography(seed,version):undefined,[seed,version]);
  const rules=useMemo(()=>geography&&slot!==undefined?sharedEconomyMap(geography,slot):undefined,[geography,slot]);
  const checkpoint=useMemo(()=>{
    if(!local||!rules)return null;
    let projected=settleEconomy(local.state.checkpoint,openedAt,rules,true);
    for(const item of local.queue)projected=applySharedIntent(projected,item.intent,item.at,rules).checkpoint;
    return settleEconomy(projected,now,rules);
  },[local,rules,now,openedAt]);
  function enqueue(intent:EconomyIntent){
    const value=latest.current;
    if(!value||!checkpoint||!rules)return false;
    if(value.queue.length>=80){setMessage("A fila está cheia. Reconecte para continuar.");return false;}
    if(intent.type==="mandate"&&value.queue.some(item=>item.intent.type==="mandate"&&
      item.intent.city===intent.city&&item.intent.kind===intent.kind))return false;
    const signature=(command:EconomyIntent)=>JSON.stringify(Object.fromEntries(Object.entries(command).filter(([key])=>key!=="editId").sort(([a],[b])=>a.localeCompare(b))));
    const interactive=isDecision(intent)||["launch","field","crew","hire","army"].includes(intent.type);
    if(interactive&&value.queue.some(item=>signature(item.intent)===signature(intent)))return false;
    const id=crypto.randomUUID(), at=Date.now();
    const command={...intent,editId:id};
    // Consecutive taps can arrive before React renders the latest projection.
    let current=settleEconomy(value.state.checkpoint,openedAt,rules,true);
    for(const item of value.queue)current=applySharedIntent(current,item.intent,item.at,rules).checkpoint;
    current=settleEconomy(current,at,rules);
    const result=applySharedIntent(current,command,at,rules);
    if(result.error){
      const reason=intent.type==="council-reply"?"O recado mudou. Confira o conselho.":intent.type==="mandate"?"A proposta mudou. Confira o saldo e a reserva.":sharedError(Error(result.error));
      if(isDecision(intent))setDecisionError(reason);
      setMessage(reason);return false;
    }
    if(isDecision(intent))setDecisionError("");
    setMessage("");
    persist({...value,queue:[...value.queue,{id,at,intent:command}]});
    setNow(at);void refresh();
    return true;
  }
  const watch=useCallback((ids:string[])=>{
    if(ids.join(",")===requested.current.join(","))return;
    requested.current=ids;
  },[]);
  return {state:local?.state,regions:local?.regions,geography,rules,checkpoint,queueCount:local?.queue.length??0,message,
    pendingDecisions:local?.queue.filter(item=>isDecision(item.intent)).length??0,decisionError,
    dismissDecisionError:()=>{setDecisionError("");setMessage(old=>old===decisionError?"":old);},
    enqueue,pull:refresh,watch,account,world};
}
export type SharedReign = ReturnType<typeof useSharedReign>;
