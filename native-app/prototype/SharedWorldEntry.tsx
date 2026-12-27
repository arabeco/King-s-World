import { useEffect, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import "./inputViewport";
import { getSupabaseBrowserClient, hasPublicSupabaseEnv } from "@/lib/supabase-browser";
import { Imperio } from "./Imperio";
import { sharedCall, sharedError, useSharedReign } from "./useSharedReign";
import { ArrowLeft, Castle, Flag, KeyRound, Plus } from "lucide-react";

const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const params=new URLSearchParams(location.search);
const initialWorld=params.get("mundo")??"";
const initialInvite=params.get("convite")??"";
const publicId=params.get("publico")??"";
const origin=params.get("origem");
declare const __KW_WEB_25D_CANDIDATE__: boolean;
const artisanEntry=import.meta.env.DEV||
  (typeof __KW_WEB_25D_CANDIDATE__!=="undefined"&&__KW_WEB_25D_CANDIDATE__);
const returnTo=artisanEntry&&origin==="conta"?"./conta.html?continuar=1":
  artisanEntry&&origin==="ampliado"?"./campanha-25d.html?vale=ampliado&interface=coroa&vista=reinado":
  artisanEntry&&origin==="25d"?"./campanha-25d.html":
  artisanEntry?"./reinado.html":"./imperio.html?jogar=1";
const loginPage="./conta.html?voltar=vale"+(uuid.test(initialInvite)?"&convite="+initialInvite:"");
type World={id:string;title:string;mode:string};
type OpenVale={id:string;title:string;seats:number;occupied:number;status:"member"|"left"|"open"};

function Session({world,account,leave}:{world:string;account:string;leave:()=>void}){
  const reign=useSharedReign(account,world,leave);
  if(!reign.checkpoint||!reign.rules)return <section className="shared-world-entry">
    <h1>Vale Compartilhado</h1><p role="status">{reign.message||"Abrindo o Vale…"}</p>
    <button type="button" onClick={leave}>Seus mundos</button>
  </section>;
  return <Imperio key={world} shared={reign} onWorlds={leave}/>;
}

function Entry(){
  const [action,setAction]=useState<"create"|"join"|null>(initialInvite?"join":null);
  const [signingIn,setSigningIn]=useState(Boolean(initialInvite||initialWorld));
  const [account,setAccount]=useState("");
  const [world,setWorld]=useState(uuid.test(initialWorld)?initialWorld:"");
  const [listing,setListing]=useState<{account:string;worlds:World[]}>();
  const [selection,setSelection]=useState(uuid.test(publicId)&&!initialInvite?publicId:"");
  const [directory,setDirectory]=useState<{account:string;vales:OpenVale[];error:boolean}>();
  const [refresh,setRefresh]=useState(0);
  const current=directory?.account===account?directory:undefined;
  const chosen=current?.vales.find(item=>item.id===selection);
  const list=listing?.account===account?listing.worlds:[];
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [ready,setReady]=useState(false);
  const configured=hasPublicSupabaseEnv();
  useEffect(()=>{
    if(!configured){setReady(true);return;}
    const client=getSupabaseBrowserClient();
    const {data}=client.auth.onAuthStateChange((_,session)=>{
      setAccount(session?.user.id??"");setReady(true);
    });
    return ()=>data.subscription.unsubscribe();
  },[configured]);
  useEffect(()=>{
    if(!ready||!configured||world)return;
    let active=true;
    const load=async()=>{
      const {data,error}=await getSupabaseBrowserClient().rpc("kw_public_valleys");
      if(active)setDirectory({account,vales:Array.isArray(data)?data:[],error:!!error});
    };
    void load();
    const timer=window.setInterval(()=>{if(!document.hidden)void load();},30000);
    return ()=>{active=false;clearInterval(timer);};
  },[ready,configured,account,world,refresh]);
  useEffect(()=>{
    if(!account||world)return;
    let active=true;
    void sharedCall<{worlds:World[]}>("list").then(result=>{if(active)setListing({account,worlds:result.worlds});})
      .catch(err=>{if(active)setMessage(sharedError(err));});
    return ()=>{active=false;};
  },[account,world]);
  function enter(id:string) {
    const address=new URL(location.href);
    address.searchParams.delete("convite");
    address.searchParams.delete("publico");
    setSelection("");setAction(null);setDirectory(undefined);
    if(id)address.searchParams.set("mundo",id);else address.searchParams.delete("mundo");
    history.replaceState(null,"",address);
    setWorld(id);setMessage("");
  }
  function selectPublic(id:string){
    const address=new URL(location.href);
    address.searchParams.delete("convite");
    if(id)address.searchParams.set("publico",id);else address.searchParams.delete("publico");
    history.replaceState(null,"",address);
    setSelection(id);setSigningIn(false);setAction(null);setMessage("");
  }
  async function submit(event:FormEvent<HTMLFormElement>,operation:(data:FormData)=>Promise<void>){
    event.preventDefault();
    if(busy)return;
    setBusy(true);setMessage("");
    try{await operation(new FormData(event.currentTarget));}
    catch(error){setMessage(sharedError(error));}
    finally{setBusy(false);setRefresh(n=>n+1);}
  }
  if(account&&world)return <Session key={account+world} account={account} world={world} leave={()=>enter("")}/>;
  return <main className="shared-world-entry shared-world-lobby">
    <header className="shared-world-cover"><Flag aria-hidden="true"/><h1>Vale Compartilhado</h1>
      <a href={returnTo}><ArrowLeft aria-hidden="true"/> {returnTo==="./reinado.html"?"Voltar à entrada":"Voltar ao meu reinado"}</a></header>
    <div className="shared-world-content">
    {!ready?<p>Preparando sua sessão…</p>:!configured?<p>A conexão do Vale está indisponível.</p>:selection?
      <section className="public-vale" aria-label="Vale público">
        {!current?<p role="status">Consultando o Vale…</p>:!chosen?<p>{current.error?"Não foi possível consultar o Vale.":"Esse Vale não está disponível."}</p>:<>
          <small>Vale público · Sem convite</small>
          <h2>{chosen.title}</h2>
          <p>{chosen.occupied} de {chosen.seats} soberanos</p>
          {chosen.status==="member"?<button onClick={()=>enter(chosen.id)}>Continuar meu império</button>:
            chosen.status==="left"?<p>Você deixou este Vale em definitivo.</p>:
            chosen.occupied>=chosen.seats?<p>Este Vale está cheio.</p>:
            !account?<><p>Entre com sua conta para jogar neste mapa com outros soberanos.</p>
              <a className="public-enter" href={"./conta.html?voltar=vale&publico="+chosen.id}>Entrar ou criar conta</a></>:
            <form aria-label="Entrar no Vale público" onSubmit={event=>void submit(event,async data=>{
              const name=String(data.get("name")).trim();
              if(name.length<2)throw Error("Escolha um nome com pelo menos duas letras.");
              const result=await sharedCall<{id:string}>("join-public",{world:chosen.id,name});
              enter(result.id);
            })}>
              <label>Nome do seu império<input name="name" minLength={2} maxLength={32} required autoComplete="off"/></label>
              <small>Seu império começa do zero. Seu reinado solo fica separado.</small>
              <button disabled={busy}>{busy?"Entrando…":"Entrar no Vale"}</button>
            </form>}
        </>}
        {current?.error&&<button onClick={()=>setRefresh(n=>n+1)}>Tentar novamente</button>}
        <button type="button" className="shared-world-quiet" onClick={()=>selectPublic("")}>Ver outros mundos</button>
      </section>:!account&&!signingIn?
      <section className="shared-world-gate" aria-label="Entrada no Vale Compartilhado">
        <h2>Um Vale entre amigos</h2>
        {current?.vales.map(item=><button className="public-enter" key={item.id} onClick={()=>selectPublic(item.id)}>
          {item.title} · Público · {item.occupied}/{item.seats}</button>)}
        <p>Crie um Vale privado ou aceite um convite para jogar com outros soberanos.</p>
        <div className="shared-world-actions">
          <button type="button" onClick={()=>{setAction("create");setSigningIn(true);}}><Plus aria-hidden="true"/> Criar um Vale</button>
          <button type="button" onClick={()=>{setAction("join");setSigningIn(true);}}><KeyRound aria-hidden="true"/> Tenho um convite</button>
        </div>
        <button type="button" className="shared-world-quiet" onClick={()=>setSigningIn(true)}>Entrar no Vale</button>
        <a href={loginPage}>Criar conta ou entrar com Google</a>
      </section>:!account?
      <form aria-label="Entrar no Vale" className="reign-adventure-form" onSubmit={event=>void submit(event,async data=>{
        const {error}=await getSupabaseBrowserClient().auth.signInWithPassword({email:String(data.get("email")),password:String(data.get("password"))});
        if(error)throw Error("Confira o e-mail e a senha.");
        if(localStorage.getItem("kw:vale-campanha-25d:v1:vale-ampliado"))location.assign(loginPage);
      })}>
        <h2>Entrar no Vale</h2><label>E-mail<input name="email" type="email" autoComplete="username" required/></label>
        <label>Senha<input name="password" type="password" autoComplete="current-password" required/></label>
        <a href={loginPage}>Criar conta ou entrar com Google</a>
        <div className="shared-world-actions"><button disabled={busy}>Entrar</button>
          <button type="button" className="shared-world-quiet" onClick={()=>{setSigningIn(false);setMessage("");}}>Voltar ao portão</button></div>
      </form>:<>
        <h2>Seus mundos</h2>
        <div className="shared-world-list">{list.map(item=><button type="button" key={item.id} onClick={()=>enter(item.id)}>
          <Castle aria-hidden="true"/><span>{item.title}<small>{item.mode==="solo"?"Reinado individual":item.mode==="public"?"Vale público":"Vale privado"}</small></span></button>)}</div>
        {current?.vales.some(item=>item.status==="open"&&!list.some(w=>w.id===item.id))&&<h2 className="public-heading">Vales públicos</h2>}
        {current?.vales.filter(item=>item.status==="open"&&!list.some(w=>w.id===item.id)).map(item=>
          <button className="public-enter" key={item.id} onClick={()=>selectPublic(item.id)}>
            <Flag aria-hidden="true"/>{item.title} · {item.occupied}/{item.seats}</button>)}
        <div className="shared-world-actions">
          <button type="button" aria-expanded={action==="create"} onClick={()=>setAction(action==="create"?null:"create")}><Plus aria-hidden="true"/> Criar mundo</button>
          <button type="button" aria-expanded={action==="join"} onClick={()=>setAction(action==="join"?null:"join")}><KeyRound aria-hidden="true"/> Entrar por convite</button>
        </div>
        {action==="create"&&<form aria-label="Novo mundo" className="reign-adventure-form" onSubmit={event=>void submit(event,async data=>{
          const {id}=await sharedCall<{id:string}>("create",{title:data.get("title"),name:data.get("name"),mode:data.get("mode"),seats:10});
          enter(id);
        })}>
          <label>Nome do mundo<input name="title" required minLength={2} maxLength={48}/></label>
          <label>Seu império<input name="name" required minLength={2} maxLength={32}/></label>
          <label>Modalidade<select name="mode"><option value="private">Vale privado · até dez soberanos</option>
            <option value="solo">Reinado individual</option></select></label>
          <p>O reinado individual usa uma vaga. No Vale privado, até dez soberanos podem jogar por convite.</p>
          <button disabled={busy}>Fundar mundo</button>
        </form>}
        {action==="join"&&<form aria-label="Entrar por convite" className="reign-adventure-form" onSubmit={event=>void submit(event,async data=>{
          const input=String(data.get("code")).trim();
          const code=input.includes("://")?new URL(input).searchParams.get("convite"):input;
          if(!code||!uuid.test(code))throw Error("Confira o código do convite.");
          enter((await sharedCall<{id:string}>("join",{code,name:data.get("name")})).id);
        })}>
          <label>Código de convite<input name="code" defaultValue={initialInvite} required/></label>
          <label>Seu império<input name="name" required minLength={2} maxLength={32}/></label>
          <button disabled={busy}>Aceitar convite</button>
        </form>}
        <button type="button" onClick={()=>void getSupabaseBrowserClient().auth.signOut({scope:"local"})}>Sair da conta</button>
      </>}
    {message&&<p role="status">{message}</p>}
    </div>
  </main>;
}

createRoot(document.getElementById("shared-world-entry")!).render(<Entry/>);
