import { useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { applyEconomyIntent, settleEconomy, type EconomyCheckpoint, type EconomyIntent } from "./valeEconomy";

type Row={owner:string;revision:number;checkpoint:EconomyCheckpoint};
type Batch={id:string;sealed?:true;intents:EconomyIntent[]};
type Local={row:Row;queue:Batch[]};
type Receipt={row:Row;editorVersion?:number;errors?:(string|null)[]};
const prefix="kw:vale-cooperative:v1:";
const modeKey="kw:vale-cooperative-owner:v1";
export const coopErrors:Record<string,string>={
  VALE_ECONOMY_INACTIVE:"Os dois soberanos precisam de um reinado cooperativo.",
  VALE_INPUT:"Confira os dados da operação.",
  VALE_TRADE_NOT_FOUND:"Essa proposta não está disponível.",
  VALE_TRADE_CLOSED:"A proposta já foi encerrada.",
  VALE_TRADE_EXPIRED:"A proposta expirou.",
  VALE_TRADE_INSUFFICIENT:"Um dos reinados está sem os recursos necessários.",
  VALE_TRADE_STORAGE:"Um dos reinados não tem espaço para receber os recursos.",
  VALE_TRADE_LIMIT:"Você já tem vinte propostas abertas.",
  VALE_VISIT_UNAVAILABLE:"O código de visita do soberano não está disponível.",
  VALE_ALLIANCE_LEADER:"A liderança da aliança pode iniciar a obra.",
  VALE_PROJECT_MEMBERSHIP:"A contribuição é reservada aos membros dessa aliança.",
  VALE_PROJECT_COMPLETE:"A aliança já concluiu a obra.",
  VALE_PROJECT_TARGET:"A obra precisa de uma quantidade menor desse recurso.",
  VALE_PROJECT_INSUFFICIENT:"O tesouro não tem esse recurso em quantidade suficiente.",
};
function read(owner:string) {
  try{
    const value=JSON.parse(localStorage.getItem(prefix+owner)??"null") as Local|null;
    return value?.row?.owner===owner&&Array.isArray(value.queue)?value:null;
  }catch{return null;}
}
export async function coopCall<T>(action:string,args:Record<string,unknown>={}):Promise<T> {
  const {data,error}=await getSupabaseBrowserClient().functions.invoke("vale-cooperation",{body:{action,...args},
    ...(["state","batch"].includes(action)?{timeout:15000}:{})});
  if(error)throw error;
  if(data?.error)throw Error(data.error);
  return data as T;
}

export function useValeCooperation(owner?:string) {
  const [activeOwner,setActiveOwner]=useState<string|null>(()=>{try{return localStorage.getItem(modeKey);}catch{return null;}});
  const [local,setLocal]=useState<Local|null>(null);
  const [message,setMessage]=useState("");
  const [decisionError,setDecisionError]=useState("");
  const [editorVersion,setEditorVersion]=useState(0);
  const [now,setNow]=useState(Date.now);
  const latest=useRef<Local|null>(null);
  const current=useRef(owner);
  const flight=useRef(false);
  const polling=useRef(false);
  const writeVersion=useRef(0);
  current.current=owner;
  const active=!!owner&&activeOwner===owner&&local?.row.owner===owner;

  function store(value:Local) {
    latest.current=value;
    setLocal(value);
    try{localStorage.setItem(prefix+value.row.owner,JSON.stringify(value));}
    catch{setMessage("O navegador não conseguiu gravar as operações pendentes.");}
  }
  useEffect(()=>{
    latest.current=owner?read(owner):null;
    setLocal(latest.current);
    setMessage("");
    setEditorVersion(0);
    setDecisionError("");
  },[owner]);

  async function pull() {
    const account=current.current;
    if(!account)return;
    const currentRevision=latest.current?.row.owner===account?latest.current.row.revision:undefined;
    const version=writeVersion.current;
    const {row,editorVersion:remote}=await coopCall<{row:Row|null;editorVersion?:number}>("state",{revision:currentRevision});
    if(current.current!==account||version!==writeVersion.current||flight.current)return;
    setEditorVersion(remote??0);
    if(row?.owner!==account)return;
    const previous=latest.current;
    if(!previous||previous.row.owner!==account||previous.row.revision<=row.revision)
      store({row,queue:previous?.row.owner===account?previous.queue:[]});
    setNow(Date.now());
  }
  async function enter() {
    if(!owner)return;
    const account=owner;
    const {row,editorVersion:remote}=await coopCall<Receipt>("open");
    if(current.current!==account||row.owner!==account)return;
    setEditorVersion(remote??0);
    const cached=latest.current?.row.owner===account?latest.current:read(account);
    store({row,queue:cached?.queue??[]});
    try{localStorage.setItem(modeKey,account);}catch{}
    setActiveOwner(account);
    setNow(Date.now());
  }
  function exit() {
    setActiveOwner(null);
    try{localStorage.removeItem(modeKey);}catch{}
  }
  function enqueue(intent:EconomyIntent) {
    const value=latest.current;
    if(!value||value.row.owner!==owner)return false;
    const queue=[...value.queue],tail=queue.at(-1);
    if(intent.type==="mandate"&&queue.some(batch=>batch.intents.some(item=>
      item.type==="mandate"&&item.city===intent.city&&item.kind===intent.kind)))return false;
    const command=editorVersion>=2?{...intent,editId:crypto.randomUUID()}:intent;
    if(tail&&!tail.sealed&&tail.intents.length<12)queue[queue.length-1]={...tail,intents:[...tail.intents,command]};
    else {
      if(queue.length>=30){setMessage("Reconecte para enviar as operações pendentes antes de continuar.");return false;}
      queue.push({id:crypto.randomUUID(),intents:[command]});
    }
    if(intent.type==="mandate")setDecisionError("");
    store({...value,queue});setNow(Date.now());
    return true;
  }

  const queueCount=active?(local?.queue.reduce((sum,batch)=>sum+batch.intents.length,0)??0):0;
  const pendingDecisions=active?local?.queue.flatMap(batch=>batch.intents).filter(intent=>intent.type==="mandate").length??0:0;
  useEffect(()=>{
    if(!active)return;
    let alive=true;
    async function tick() {
      const value=latest.current;
      const first=value?.queue[0];
      if(!value||value.row.owner!==owner||!navigator.onLine||document.hidden||flight.current)return;
      if(!first&&polling.current)return;
      if(first){flight.current=true;writeVersion.current++;}
      else polling.current=true;
      try{
        if(!first){await pull();return;}
        if(!first.sealed)store({...value,queue:[{...first,sealed:true},...value.queue.slice(1)]});
        const accepted=await coopCall<Receipt>("batch",{id:first.id,intents:first.intents});
        const currentValue=latest.current;
        if(current.current!==owner||!currentValue||currentValue.row.owner!==accepted.row.owner)return;
        store({row:currentValue.row.revision>accepted.row.revision?currentValue.row:accepted.row,
          queue:currentValue.queue.filter(item=>item.id!==first.id)});
        if(accepted.errors?.some(Boolean))setMessage("O servidor recusou uma ou mais operações. Confira o mapa e o tesouro atualizados.");
        if(accepted.errors?.some((error,i)=>error&&first.intents[i]?.type==="mandate"))
          setDecisionError("Decisão recusada. O saldo e as propostas foram atualizados.");
        setNow(Date.now());
      }catch{
        if(alive)setMessage("A sincronização cooperativa está aguardando conexão.");
      }finally{
        if(first)flight.current=false;
        else polling.current=false;
      }
    }
    const timeout=window.setTimeout(()=>void tick(),pendingDecisions?0:queueCount?650:4000);
    const period=window.setInterval(()=>{setNow(Date.now());void tick();},pendingDecisions?2200:20000);
    const wake=()=>{setNow(Date.now());void tick();};
    window.addEventListener("online",wake);document.addEventListener("visibilitychange",wake);
    return ()=>{
      alive=false;
      window.clearTimeout(timeout);window.clearInterval(period);
      window.removeEventListener("online",wake);document.removeEventListener("visibilitychange",wake);
    };
  },[active,owner,queueCount,pendingDecisions]);

  const checkpoint=useMemo(()=>{
    if(!active||!local)return null;
    let projected=settleEconomy(local.row.checkpoint,now);
    for(const batch of local.queue)for(const intent of batch.intents)
      projected=applyEconomyIntent(projected,intent,now).checkpoint;
    return projected;
  },[active,local,now]);
  return {active,editorVersion,checkpoint,queueCount,enter,exit,enqueue,pull,message,
    pendingDecisions,decisionError,dismissDecisionError:()=>setDecisionError("")};
}
export type ValeCooperation=ReturnType<typeof useValeCooperation>;

