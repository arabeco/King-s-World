import { useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient, hasPublicSupabaseEnv } from "@/lib/supabase-browser";

export type Publication={code:string;listed:boolean;publishedAt:string};
export type SavedReign={layout:unknown;revision:number;savedAt:string};
export type CloudReign={save:SavedReign|null;publication:Publication|null};
type Binding={owner:string;revision:number;stamp:string};
type Account={id:string;email?:string};
type SyncStatus="local"|"waiting"|"saving"|"saved"|"offline"|"conflict"|"unavailable";
const bindingKey="kw:vale-cloud-binding:v1";

function readBinding():Binding|null {
  try {
    const saved=JSON.parse(localStorage.getItem(bindingKey)??"null") as Binding|null;
    return saved&&typeof saved.owner==="string"&&Number.isSafeInteger(saved.revision)&&saved.revision>0&&
      typeof saved.stamp==="string"?saved:null;
  } catch {
    return null;
  }
}
export function reignStamp(layout:unknown) {
  const value=(layout as {syncStamp?:unknown}|null)?.syncStamp;
  return typeof value==="string"?value:"";
}
function isConflict(error:unknown) {
  return error&&typeof error==="object"&&"message" in error&&String(error.message).includes("VALE_SAVE_CONFLICT");
}
export async function valeRpc<T>(name:string,args?:Record<string,unknown>):Promise<T> {
  const response=await getSupabaseBrowserClient().rpc(name,args);
  if(response.error)throw response.error;
  return response.data as T;
}
export const syncMessages:Record<SyncStatus,string>={
  local:"Jogo local",
  waiting:"Alterações locais aguardando envio",
  saving:"Sincronizando…",
  saved:"Salvamento automático ativo",
  offline:"Offline · alterações guardadas neste navegador",
  conflict:"Há outra versão na nuvem. Escolha qual partida preservar.",
  unavailable:"Sincronização indisponível · partida guardada neste navegador",
};

export function useReignCloud(enabled:boolean,layout:unknown,onRestore:(value:unknown)=>boolean) {
  const [account,setAccount]=useState<Account|null>();
  const [status,setStatus]=useState<SyncStatus>("local");
  const [binding,setBinding]=useState(readBinding);
  const [save,setSave]=useState<SavedReign|null>(null);
  const latest=useRef({layout,onRestore,account,binding,status});
  const inFlight=useRef(false);
  const lastCheck=useRef<{owner:string;at:number}>();
  latest.current={layout,onRestore,account,binding,status};
  const owner=account?.id;
  const stamp=reignStamp(layout);
  const configured=enabled&&hasPublicSupabaseEnv();

  useEffect(()=>{
    if(!configured)return;
    const {data:{subscription}}=getSupabaseBrowserClient().auth.onAuthStateChange((_event,session)=>{
      setAccount(previous=>previous?.id===session?.user.id&&previous!==undefined?previous:session?.user??null);
    });
    return ()=>subscription.unsubscribe();
  },[configured]);
  useEffect(()=>{
    setSave(null);
    setStatus("local");
  },[owner]);

  function remember(owner:string,revision:number,stamp:string) {
    const updated={owner,revision,stamp};
    latest.current.binding=updated;
    setBinding(updated);
    try {localStorage.setItem(bindingKey,JSON.stringify(updated));} catch {
      // The active tab can continue syncing even if the browser rejects this metadata.
    }
  }
  function report(next:SyncStatus) {
    latest.current.status=next;
    setStatus(next);
  }

  async function inspect() {
    const session=latest.current.account?.id;
    const data=await valeRpc<CloudReign>("kw_vale_my_cloud");
    if(latest.current.account?.id===session)setSave(data.save);
    return data;
  }

  async function upload(expected:number) {
    const {account,layout}=latest.current;
    if(!account||inFlight.current)throw Error("VALE_SYNC_BUSY");
    inFlight.current=true;report("saving");
    try {
      const receipt=await valeRpc<Omit<SavedReign,"layout">>("kw_vale_save",{p_layout:layout,p_expected:expected});
      if(latest.current.account?.id!==account.id)return;
      remember(account.id,receipt.revision,reignStamp(layout));
      setSave({...receipt,layout});
      report("saved");
    } catch(error) {
      if(latest.current.account?.id===account.id)report(isConflict(error)?"conflict":navigator.onLine?"unavailable":"offline");
      throw error;
    } finally {
      inFlight.current=false;
    }
  }

  async function restore(expected:number) {
    if(inFlight.current)throw Error("VALE_SYNC_BUSY");
    const session=latest.current.account?.id;
    const startStamp=reignStamp(latest.current.layout);
    inFlight.current=true;
    try {
      const remote=(await inspect()).save;
      if(!session||latest.current.account?.id!==session||reignStamp(latest.current.layout)!==startStamp||
        !remote||remote.revision!==expected)return "changed";
      if(!latest.current.onRestore(remote.layout))return "invalid";
      remember(session,remote.revision,reignStamp(remote.layout));
      report("saved");
      return "restored";
    } finally {
      inFlight.current=false;
    }
  }

  useEffect(()=>{
    if(!owner||binding?.owner!==owner)return;
    async function tick() {
      const {account,binding,status,layout}=latest.current;
      if(!account||binding?.owner!==account.id||inFlight.current||document.hidden)return;
      const currentStamp=reignStamp(layout);
      if(!navigator.onLine){if(currentStamp!==binding.stamp)report("offline");return;}
      if(status==="conflict")return;
      if(currentStamp===binding.stamp){
        if(lastCheck.current?.owner===account.id&&Date.now()-lastCheck.current.at<90000)return;
        lastCheck.current={owner:account.id,at:Date.now()};
        try {
          const remote=(await inspect()).save;
          if(latest.current.account?.id!==account.id||latest.current.binding?.revision!==binding.revision||
            reignStamp(latest.current.layout)!==currentStamp||inFlight.current)return;
          report(remote?.revision===binding.revision?"saved":"conflict");
        } catch {
          if(latest.current.account?.id===account.id&&!inFlight.current)report("unavailable");
        }
        return;
      }
      try {
        await upload(binding.revision);
      } catch(error) {
        if(!isConflict(error))return;
        try {
          const remote=(await inspect()).save;
          if(!remote||latest.current.account?.id!==account.id)return;
          if(currentStamp&&reignStamp(remote.layout)===currentStamp) {
            remember(account.id,remote.revision,currentStamp);
            report("saved");
          }
        } catch {
          // Keep the original conflict visible and preserve the local layout.
        }
      }
    }
    function schedule() {
      if(document.hidden)return;
      if(latest.current.status!=="conflict"&&stamp!==latest.current.binding?.stamp)
        report(navigator.onLine?"waiting":"offline");
    }
    schedule();
    const debounce=window.setTimeout(()=>void tick(),1250);
    const retry=window.setInterval(()=>void tick(),30000);
    const reconnect=()=>void tick();
    window.addEventListener("online",reconnect);
    window.addEventListener("offline",schedule);
    document.addEventListener("visibilitychange",reconnect);
    return ()=>{
      window.clearTimeout(debounce);window.clearInterval(retry);
      window.removeEventListener("online",reconnect);window.removeEventListener("offline",schedule);
      document.removeEventListener("visibilitychange",reconnect);
    };
  },[owner,binding?.owner,binding?.revision,stamp]);

  return {configured,account,save,inspect,status,upload,restore,linked:!!owner&&binding?.owner===owner};
}
export type ReignCloud=ReturnType<typeof useReignCloud>;

