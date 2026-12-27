import {getSupabaseBrowserClient} from "@/lib/supabase-browser";
import {useEffect,useRef,useState} from "react";

export const guestKey="kw:vale-campanha-25d:v1:vale-ampliado";
export const memberKey=(owner:string)=>guestKey+":"+owner;
export const guestGame="./campanha-25d.html?vale=ampliado&vista=reinado&interface=coroa";
export const memberGame=guestGame+"&perfil=conta";
export type SoloSave={syncStamp?:string;valleySeed?:{version:number;seed:string};pieces:unknown[];
  campaign:{simulatedHours:number;rank:string;foundations:unknown[]};identity?:{name:string};editUndo?:unknown};
export type Snapshot={layout:SoloSave;revision:number;savedAt:string};
export type Link={revision:number;stamp:string};
const transferred="kw:solo:imported:v1";
const linkKey=(owner:string)=>memberKey(owner)+":link";
export function readSave(key:string):SoloSave|null{
  const raw=localStorage.getItem(key);
  if(!raw)return null;
  const value=JSON.parse(raw);
  if(!valid(value))throw Error("INVALID");
  return value;
}
const valid=(value:SoloSave)=>value?.valleySeed?.version===3&&!!value.valleySeed.seed&&
  !!value.campaign&&Array.isArray(value.pieces)&&value.pieces.length>0&&Array.isArray(value.campaign.foundations);
export function binding(owner:string):Link|null{
  return JSON.parse(localStorage.getItem(linkKey(owner))??"null");
}
export function link(owner:string,revision:number,stamp:string){
  localStorage.setItem(linkKey(owner),JSON.stringify({revision,stamp}));
}
export function eligibleGuest(){
  const save=readSave(guestKey);
  return save&&guestTag(save)!==localStorage.getItem(transferred)?save:null;
}
const guestTag=(save:SoloSave)=>save.valleySeed?.seed+"@"+(save.syncStamp??"");
export async function readCloud(owner:string){
  const {error,data}=await getSupabaseBrowserClient().rpc("kw_solo_read",{p_owner:owner});
  if(error)throw error;
  if(data&&(!valid(data.layout)||!data.layout.syncStamp||!Number.isSafeInteger(data.revision)))throw Error("INVALID");
  return data as Snapshot|null;
}
export async function writeCloud(owner:string,expected:number,value:SoloSave){
  const {editUndo:_,...layout}=value;
  if(!valid(layout)||!layout.syncStamp)throw Error("INVALID");
  const {error,data}=await getSupabaseBrowserClient().rpc("kw_solo_save",{p_owner:owner,p_expected:expected,p_layout:layout});
  if(error)throw error;
  if(data?.revision!==expected+1)throw Error("CONFLICT");
  return {...data,layout} as Snapshot;
}
export function adopt(owner:string,saved:Snapshot,guest?:SoloSave){
  const key=memberKey(owner);
  const old=readSave(key);
  if(old&&old.syncStamp!==saved.layout.syncStamp)localStorage.setItem(key+":backup",JSON.stringify(old));
  localStorage.setItem(key,JSON.stringify(saved.layout));
  link(owner,saved.revision,saved.layout.syncStamp!);
  if(guest){
    localStorage.setItem(transferred,guestTag(guest));
    const intro=localStorage.getItem("kw:vale-intro:25d:vale-ampliado");
    if(intro)localStorage.setItem("kw:vale-intro:25d:"+owner,intro);
  }
}
export function usePersonalSync(owner:string|undefined,save:SoloSave|undefined){
  const [status,setStatus]=useState("Salvo neste navegador");
  const last=useRef(save);
  last.current=save;
  const push=useRef<()=>void>();
  useEffect(()=>{
    if(!owner)return;
    const client=getSupabaseBrowserClient();
    let active=true,busy=false,paused=false;
    let base=binding(owner);
    const sub=client.auth.onAuthStateChange((_,session)=>{
      if(active&&session?.user.id!==owner){paused=true;location.replace("./reinado.html");}
    });
    const sync=async()=>{
      const current=last.current;
      if(!active||!current||!base||paused||busy)return;
      if(!navigator.onLine){setStatus("Salvo aqui · aguardando conexão");return;}
      busy=true;
      try{
        if(base.stamp===current.syncStamp){
          const cloud=await readCloud(owner);
          if(!active)return;
          if(cloud?.revision!==base.revision)throw Error("CONFLICT");
        }else{
          setStatus("Salvando na conta…");
          const saved=await writeCloud(owner,base.revision,current);
          if(!active)return;
          base={revision:saved.revision,stamp:saved.layout.syncStamp!};
          if((binding(owner)?.revision??0)<=saved.revision)link(owner,base.revision,base.stamp);
        }
        setStatus("Salvo na conta");
      }catch(e){
        if(!active)return;
        const conflict=String((e as Error).message).includes("CONFLICT");
        paused=conflict;
        setStatus(conflict?"Conferir dois saves":"Salvo aqui · envio pendente");
      }finally{
        busy=false;
        if(active&&current.syncStamp!==last.current?.syncStamp)void sync();
      }
    };
    push.current=sync;
    const wake=()=>void sync();
    const timer=window.setInterval(wake,60000);
    window.addEventListener("online",wake);
    document.addEventListener("visibilitychange",wake);
    return ()=>{active=false;sub.data.subscription.unsubscribe();window.clearInterval(timer);
      window.removeEventListener("online",wake);document.removeEventListener("visibilitychange",wake);};
  },[owner]);
  useEffect(()=>{
    if(!owner)return;
    const timer=window.setTimeout(()=>push.current?.(),600);
    return ()=>window.clearTimeout(timer);
  },[owner,save?.syncStamp]);
  return status;
}
