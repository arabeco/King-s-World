import {useEffect,useState,type FormEvent} from "react";
import {createRoot} from "react-dom/client";
import "./inputViewport";
import {ArrowLeft,Crown,CloudCheck} from "lucide-react";
import {getSupabaseBrowserClient,hasPublicSupabaseEnv} from "@/lib/supabase-browser";
import {android,callback,finishLogin,googleLogin} from "./accountLogin";
import {adopt,binding,eligibleGuest,guestGame,guestKey,memberGame,memberKey,readCloud,readSave,writeCloud,type Snapshot,type SoloSave} from "./personalSave";

const query=new URLSearchParams(location.search);
const intentKey="kw:login-return";
if(query.has("voltar")||query.has("salvar")){
  const invite=query.get("convite")??"";
  const open=query.get("publico")??"";
  sessionStorage.setItem(intentKey,query.get("voltar")==="vale"?
    (/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(open)?"public:"+open:"vale:"+invite):"save");
}else if(!query.has("code")&&!query.has("error")&&!android)sessionStorage.removeItem(intentKey);
const [intent,invite]=(sessionStorage.getItem(intentKey)??"").split(":");
const back="./reinado.html";
const vale="./vale-piloto.html?origem=entrada"+(invite?(intent==="public"?"&publico=":"&convite=")+encodeURIComponent(invite):"");
const describe=(s:SoloSave)=>(s.identity?.name??"Meu reino")+" · Dia "+(1+Math.floor(s.campaign.simulatedHours/24))+
  " · "+(1+s.campaign.foundations.length)+(s.campaign.foundations.length?" cidades":" cidade");
type Account={id:string;email?:string};
type Choice={source:SoloSave;guest:boolean;remote:Snapshot;local?:SoloSave};
const configured=hasPublicSupabaseEnv();
function AccountPage(){
  const [user,setUser]=useState<Account|null>();
  const [message,setMessage]=useState("");
  const [register,setRegister]=useState(false);
  const [busy,setBusy]=useState(false);
  const [choice,setChoice]=useState<Choice>();
  const [saved,setSaved]=useState<Snapshot>();
  const [fallback,setFallback]=useState(false);
  const [retry,setRetry]=useState(0);
  const [checked,setChecked]=useState(false);
  useEffect(()=>{
    if(!configured){setUser(null);return;}
    const client=getSupabaseBrowserClient();
    let active=true,done=false;
    const finish=async(url:string)=>{
      try{await finishLogin(url);}
      catch{if(active)setMessage("O acesso não foi concluído. Entre novamente.");}
      if(active){done=true;setUser((await client.auth.getSession()).data.session?.user??null);}
    };
    const sub=client.auth.onAuthStateChange((_event,session)=>{
      if(active&&done)setUser(session?.user??null);
    });
    const listener=android?import("@capacitor/app").then(async({App})=>{
      const handle=await App.addListener("appUrlOpen",({url})=>void finish(url));
      await finish((await App.getLaunchUrl())?.url??location.href);
      return handle;
    }):undefined;
    if(!android)void finish(location.href);
    return ()=>{active=false;sub.data.subscription.unsubscribe();void listener?.then(h=>h.remove());};
  },[]);
  useEffect(()=>{
    if(!user)return;
    let active=true;
    const owner=user.id;
    setBusy(true);setChecked(false);setMessage("");setChoice(undefined);setSaved(undefined);
    (async()=>{
      const remote=await readCloud(owner);
      if(!active)return;
      const local=readSave(memberKey(owner));
      const guest=eligibleGuest();
      const base=binding(owner);
      const pending=local&&local.syncStamp!==base?.stamp;
      let current=remote;
      if(local&&pending&&local.syncStamp!==remote?.layout.syncStamp){
        if(remote&&remote.revision!==base?.revision){
          setChoice({source:local,guest:false,remote});return;
        }
        current=await writeCloud(owner,remote?.revision??0,local);
      }
      if(!active)return;
      if(guest){
        if(current&&current.layout.syncStamp!==guest.syncStamp){
          if(local?.syncStamp!==current.layout.syncStamp)adopt(owner,current);
          setChoice({source:guest,guest:true,remote:current});return;
        }
        if(!current)current=await writeCloud(owner,0,{...guest,syncStamp:guest.syncStamp||crypto.randomUUID()});
        if(!active)return;
        adopt(owner,current,guest);
      }else if(current&&(!local||current.layout.syncStamp!==local.syncStamp||base?.revision!==current.revision)){
        adopt(owner,current);
      }
      setSaved(current??undefined);
      setChecked(true);
      sessionStorage.removeItem(intentKey);
      if(intent==="vale"||intent==="public")location.replace(vale);
      else if(current&&query.has("continuar"))location.replace(memberGame);
    })().catch(error=>{
      if(active)setMessage(error.message==="INVALID"?"Não foi possível ler um dos reinos. As cópias foram preservadas.":
        "Não foi possível sincronizar. Sua partida continua neste aparelho.");
    }).finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[user?.id,retry]);

  async function resolve(useLocal:boolean){
    if(!choice||!user||busy)return;
    setBusy(true);
    try{
      const {remote,source,guest}=choice;
      const latest=await readCloud(user.id);
      if(!latest||latest.revision!==remote.revision)throw Error("changed");
      let selected=latest;
      if(useLocal){
        localStorage.setItem(memberKey(user.id)+":cloud-backup",JSON.stringify(latest.layout));
        selected=await writeCloud(user.id,latest.revision,{...source,syncStamp:source.syncStamp||crypto.randomUUID()});
      }
      adopt(user.id,selected,guest?source:undefined);
      setChoice(undefined);setSaved(selected);setMessage("");setChecked(true);sessionStorage.removeItem(intentKey);
      if(intent==="vale"||intent==="public")location.replace(vale);
    }catch{setMessage("O reino mudou ou o envio falhou. Confira as versões novamente.");setRetry(n=>n+1);}
    finally{setBusy(false);}
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const form=new FormData(event.currentTarget);
    const credentials={email:String(form.get("email")).trim(),password:String(form.get("password"))};
    setBusy(true);setMessage("");
    try{
      const auth=getSupabaseBrowserClient().auth;
      const result=register?await auth.signUp({...credentials,options:{emailRedirectTo:callback}}):await auth.signInWithPassword(credentials);
      if(result.error)throw result.error;
      if(!result.data.session)setMessage("Confira seu e-mail e confirme a conta. Depois entre neste navegador para salvar seu reino.");
    }catch{setMessage(register?"Não foi possível criar a conta. Confira o e-mail e a senha.":"Confira e-mail, senha e conexão.");}
    finally{setBusy(false);}
  }
  async function google(external=false){
    setBusy(true);setMessage("");
    try{await googleLogin(external);}
    catch(e){
      const cancelled=/cancel|dismiss/i.test(String(e));
      setMessage(cancelled?"Login cancelado.":"Não foi possível entrar com Google.");
      setFallback(android&&!cancelled);
    }finally{setBusy(false);}
  }
  async function logout(){
    sessionStorage.removeItem(intentKey);
    await getSupabaseBrowserClient().auth.signOut({scope:"local"});
    location.replace(back);
  }
  const hasGuest=!!localStorage.getItem(guestKey);
  return <>
    <nav><a href={back}><ArrowLeft size={18}/> Início</a><Crown/></nav>
    {user===undefined?<p>Conferindo sua conta…</p>:!configured?<><h1>Jogue sem conta</h1><p>O salvamento na conta está indisponível aqui.</p></>:!user?<><h1>{register?"Criar conta":"Entrar no reino"}</h1>
      <p>{hasGuest?"Seu reino deste navegador será salvo se a conta estiver vazia. Se já houver outra partida, você escolhe.":"Use a mesma conta no site e no aplicativo."}</p>
      <form onSubmit={submit}>
        <label>E-mail<input required type="email" name="email" autoComplete="email"/></label>
        <label>Senha<input required type="password" name="password" minLength={register?6:1} autoComplete={register?"new-password":"current-password"}/></label>
        <button className="primary" disabled={busy}>{register?"Criar e continuar":"Entrar"}</button>
      </form>
      <button disabled={busy} onClick={()=>google()}>Continuar com Google</button>
      {fallback&&<button disabled={busy} onClick={()=>google(true)}>Abrir Google no navegador do sistema</button>}
      <footer><button disabled={busy} onClick={()=>{setRegister(!register);setMessage("");}}>{register?"Já tenho conta":"Criar conta"}</button>
        <a href={guestGame}>{hasGuest?"Voltar ao jogo":"Jogar sem conta"}</a></footer>
    </>:<>
      <h1>{choice?"Qual reino você quer manter?":"Minha conta"}</h1>
      <small>{user.email}</small>
      {choice?<><article>Neste aparelho<small>{describe(choice.source)}</small></article>
        <article>Na conta<small>{describe(choice.remote.layout)}</small></article>
        <p>Você pode manter a conta como está ou substituir a partida da conta pela deste aparelho. A outra cópia fica neste navegador.</p>
        <button className="primary" disabled={busy} onClick={()=>resolve(false)}>Manter o reino da conta</button>
        <button disabled={busy} onClick={()=>resolve(true)}>Substituir o da conta pelo local</button></>:checked?<>{saved?
          <><article><CloudCheck size={17}/> Salvo na conta<small>{describe(saved.layout)}</small></article>
            <a className="primary" href={memberGame}>Continuar meu reinado</a></>:
          <><p>Ainda não há um reino nesta conta.</p><a className="primary" href={memberGame+"&novo=1"}>Começar um reinado</a></>}
        <a href={vale}>Vales online</a></>:busy?<p>Conferindo seu reino…</p>:<button onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button>}
      <footer>{hasGuest&&<a href={guestGame}>Partida sem conta</a>}<button disabled={busy} onClick={logout}>Sair da conta</button></footer>
    </>}
    {message&&<p role="status">{message}</p>}
    {!configured&&<a className="primary" href={guestGame}>Jogar sem conta</a>}
  </>;
}
createRoot(document.querySelector("#account")!).render(<AccountPage/>);
