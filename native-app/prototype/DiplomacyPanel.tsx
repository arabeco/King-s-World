import { RealmStock } from "./ResourceMark";
import { useEffect, useState, type FormEvent } from "react";
import { Cloud, HandCoins, Handshake, Shield, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { CrestMark, type RealmIdentity } from "./ReignHud";
import { AlliancePanel } from "./AlliancePanel";
import { CooperationPanel } from "./CooperationPanel";
import { useReignSectionTransition } from "./useReignSectionTransition";
import type { ValeCooperation } from "./valeCooperation";
import { readRealmVisit, type OpenVisit, type RealmVisit } from "./realmVisit";

import { syncMessages, valeRpc as rpc, type Publication, type ReignCloud } from "./valeCloud";
type Profile=Pick<RealmVisit,"identity"|"title"|"highlights">&{code:string};
type Dialog="save"|"restore";
const date=(value:string)=>new Date(value).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"});
const codePattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function onlineError(error:unknown) {
  const message=error&&typeof error==="object"&&"message" in error?String(error.message):"";
  const code=error&&typeof error==="object"&&"code" in error?error.code:null;
  if(message==="VALE_GEOGRAPHY_UNAVAILABLE")return "O servidor ainda precisa da atualização de geografia para publicar este mapa.";
  if(message.includes("VALE_SAVE_CONFLICT"))return "Outra sessão enviou uma cópia mais recente. Confira a revisão na nuvem antes de substituir.";
  if(message.includes("VALE_INVALID_SAVE")||message.includes("VALE_INVALID_VISIT"))return "O servidor recusou os dados desta partida.";
  if(code==="PGRST202")return "A Diplomacia ainda não está disponível neste servidor.";
  if(message==="VALE_SYNC_BUSY")return "Aguarde o envio atual terminar.";
  if(code==="invalid_credentials")return "Confira o e-mail e a senha da conta.";
  return message==="VISIT_UNAVAILABLE"?"O anfitrião encerrou esta visita ou o código mudou.":"A ação online falhou. Sua partida local continua disponível.";
}



export function DiplomacyPanel({cloudSync,cooperation,snapshot,identity,onVisit,onWorldChange,onClose}:{
  cloudSync:ReignCloud;cooperation:ValeCooperation;snapshot:()=>RealmVisit;identity:RealmIdentity;
  onVisit:(visit:OpenVisit)=>void;onWorldChange:()=>void;onClose:()=>void;
}) {
  const {configured,account,save:backup,inspect,linked,status}=cloudSync;
  const [publication,setPublication]=useState<Publication|null>(null);
  const [profiles,setProfiles]=useState<Profile[]>([]);
  const [search,setSearch]=useState("");
  const [invite,setInvite]=useState("");
  const [busy,setBusy]=useState(false);
  const [loadedOwner,setLoadedOwner]=useState<string>();
  const [feedback,setFeedback]=useState("");
  const [confirm,setConfirm]=useState<Dialog>();
  const [section,setSection]=useState<"visits"|"alliances"|"cooperation">("visits");
  const [inviteTarget,setInviteTarget]=useState("");
  const [openProjects,setOpenProjects]=useState(false);
  const content=useReignSectionTransition(section,true);
  const accountId=account?.id;
  const ready=!!accountId&&loadedOwner===accountId;


  useEffect(()=>{
    if(!accountId)return;
    let active=true;
    async function load() {
      try {
        const [stored,list]=await Promise.all([inspect(),rpc<Profile[]>("kw_vale_directory")]);
        if(active){setPublication(stored.publication);setProfiles(list);setLoadedOwner(accountId);}
      } catch(error) {
        if(active)setFeedback(onlineError(error));
      }
    }
    void load();
    return ()=>{active=false;};
  },[accountId]);

  async function run(action:()=>Promise<void>) {
    if(busy)return;
    setBusy(true);setFeedback("");
    try {await action();}
    catch(error){setFeedback(onlineError(error));}
    finally {setBusy(false);setConfirm(undefined);}
  }
  function signIn(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    void run(async()=>{
      const {error}=await getSupabaseBrowserClient().auth.signInWithPassword({email:String(form.get("email")).trim(),password:String(form.get("password"))});
      if(error)throw error;
    });
  }
  function refresh() {
    void run(async()=>{
      const [stored,list]=await Promise.all([inspect(),rpc<Profile[]>("kw_vale_directory",{p_search:search})]);
      setPublication(stored.publication);setProfiles(list);setLoadedOwner(accountId);
    });
  }
  function save() {
    void run(async()=>{
      await cloudSync.upload(backup?.revision??0);
      setFeedback("Cópia privada salva. O salvamento automático está ativo.");
    });
  }
  function restore() {
    void run(async()=>{
      if(!backup)return;
      const result=await cloudSync.restore(backup.revision);
      setFeedback(result==="restored"?"Partida restaurada neste navegador.":result==="changed"?
        "A revisão mudou. Confira a cópia antes de restaurar.":"Esta cópia é incompatível com o Vale atual.");
    });
  }
  function publish(listed:boolean|null) {
    void run(async()=>{
      const payload=listed===null?null:snapshot();
      if(payload){
        readRealmVisit(payload);
        if(payload.valleySeed?.version===2){
          const supported=await rpc<number>("kw_vale_geography_version").catch(()=>0);
          if(supported<2)throw Error("VALE_GEOGRAPHY_UNAVAILABLE");
        }
      }
      const published=await rpc<Publication|null>("kw_vale_publish",{p_snapshot:payload,p_listed:listed});
      setPublication(published);
      setFeedback(published?"Mapa publicado para visitas.":"Visitas encerradas.");
    });
  }
  function visit(code:string) {
    if(!codePattern.test(code))return;
    void run(async()=>{
      const data=await rpc<unknown>("kw_vale_visit",{p_code:code});
      if(!data) {
        setProfiles(old=>old.filter(profile=>profile.code!==code));
        throw Error("VISIT_UNAVAILABLE");
      }
      onVisit(readRealmVisit(data));
    });
  }

  return <section className="reign-hall reign-scene reign-embassy-scene" data-room-tab={section==="cooperation"?"trade":section} aria-label="Diplomacia">
    <header className="reign-scene-title">{section==="alliances"?<Shield aria-hidden="true"/>:section==="cooperation"?<HandCoins aria-hidden="true"/>:<Handshake aria-hidden="true"/>}
      <h2>{section==="alliances"?"Alianças":section==="cooperation"?"Comércio do Vale":"Diplomacia"}</h2><RealmStock/></header>
    <button className="reign-scene-close" type="button" disabled={busy} aria-label="Fechar Diplomacia" onClick={onClose}><X/></button>
    <div className="reign-embassy-stage">
      <div className="reign-embassy-standard"><CrestMark crest={identity.crest}/><strong>Chancelaria do Vale</strong></div>
      {configured&&account&&<nav className="reign-embassy-tabs" aria-label="Seções da Diplomacia">
            <button type="button" disabled={busy} aria-pressed={section==="visits"} onClick={()=>setSection("visits")}><Handshake aria-hidden="true"/>Visitas e salvamento</button>
            <button type="button" disabled={busy} aria-pressed={section==="cooperation"} onClick={()=>{setInviteTarget("");setOpenProjects(false);setSection("cooperation");}}><HandCoins aria-hidden="true"/>Comércio e projetos</button>
            <button type="button" disabled={busy} aria-pressed={section==="alliances"} onClick={()=>{setInviteTarget("");setSection("alliances");}}><Shield aria-hidden="true"/>Alianças</button>
          </nav>}
    </div>
    {busy&&<p className="reign-network-progress" role="status">Processando no Vale…</p>}
    <div className="reign-scene-paper reign-embassy-paper reign-diplomacy" data-chamber={section} ref={content}>
      {!configured?<article className="reign-embassy-unavailable">
        <h3>Chancelaria fechada</h3>
        <p>Visitas, comércio e alianças precisam de uma conexão com o Vale Compartilhado.</p>
        <button type="button" onClick={onClose}>Fechar chancelaria</button>
      </article>:account===undefined?<p>Consultando sua conta…</p>:
        !account?<form className="reign-embassy-login" onSubmit={signIn}>
          <h3>Abrir sua chancelaria</h3>
          <p>Entre com sua conta para visitar impérios e guardar seu reinado na nuvem.</p>
          <label>E-mail<input name="email" type="email" autoComplete="email" required/></label>
          <label>Senha<input name="password" type="password" autoComplete="current-password" required/></label>
          <button className="reign-scene-primary" disabled={busy}>Entrar</button>
        </form>:<>
          <div className="reign-diplomacy-toolbar">
          <details className="reign-diplomacy-account"><summary>Conta</summary><span>{account.email}</span>
            <button type="button" disabled={busy} onClick={()=>void run(async()=>{
              const {error}=await getSupabaseBrowserClient().auth.signOut({scope:"local"});
              if(error)throw error;
              setLoadedOwner(undefined);setPublication(null);setProfiles([]);setSection("visits");
            })}>Sair da conta</button></details>
          </div>
          {section==="cooperation"?<CooperationPanel key={account.id} game={cooperation} target={inviteTarget} onWorldChange={onWorldChange} openProjects={openProjects}/>:
          section==="alliances"?<AlliancePanel key={account.id} identity={identity} initialTarget={inviteTarget} onProjects={()=>{setInviteTarget("");setOpenProjects(true);setSection("cooperation");}}/>: 
          !ready?<button type="button" disabled={busy} onClick={refresh}>Consultar serviço online</button>:
          <div className="reign-diplomacy-grid reign-visits">
            <div className="reign-embassy-directory">
              <header className="reign-embassy-banner"><CrestMark crest={identity.crest}/><h3>Impérios do Vale</h3></header>
              <form className="reign-adventure-form" onSubmit={event=>{
                event.preventDefault();
                void run(async()=>setProfiles(await rpc<Profile[]>("kw_vale_directory",{p_search:search})));
              }}>
                <label>Buscar impérios<input value={search} onChange={event=>setSearch(event.target.value)} maxLength={32}/></label>
                <button disabled={busy}>Buscar</button>
              </form>
              {profiles.length?<ul className="reign-diplomacy-profiles">{profiles.map(profile=><li className="reign-envoy" key={profile.code}>
                <CrestMark crest={profile.identity.crest}/><div><strong>{profile.identity.name}</strong>
                  <span>{[profile.identity.sovereign,profile.title].filter(Boolean).join(" · ")}</span>
                  {profile.highlights.length>0&&<ul>{profile.highlights.map((label,i)=><li key={i}>{label}</li>)}</ul>}
                </div><div className="valley-actions">
                  <button className="reign-primary" type="button" disabled={busy} onClick={()=>visit(profile.code)}>Visitar</button>
                  <button type="button" disabled={busy} onClick={()=>{setInviteTarget(profile.code);setOpenProjects(false);setSection("cooperation");}}>Propor troca</button>
                  <button type="button" disabled={busy} onClick={()=>{setInviteTarget(profile.code);setSection("alliances");}}>Convidar para aliança</button>
                </div>
              </li>)}</ul>:<p>Nenhum império encontrado no diretório.</p>}
              <form className="reign-adventure-form" onSubmit={event=>{event.preventDefault();visit(invite.trim());}}>
                <label>Código de visita<input value={invite} onChange={event=>setInvite(event.target.value)} maxLength={60} spellCheck={false}/></label>
                <button disabled={busy||!codePattern.test(invite.trim())}>Abrir visita por código</button>
              </form>
            </div>
            <div className="reign-embassy-archive">
              <article>
                <h3><Cloud/> Cópia privada do reinado solo</h3>
                <p role="status">{syncMessages[status]}</p>
                <p>{backup?"Revisão "+backup.revision+" · "+date(backup.savedAt):"Você ainda não enviou uma cópia deste reinado."}</p>
                <div className="valley-actions">
                  <button type="button" disabled={busy||status==="saving"} onClick={()=>backup?setConfirm("save"):save()}>{linked?"Salvar agora":"Salvar na nuvem"}</button>
                  <button type="button" disabled={busy||status==="saving"||!backup} onClick={()=>setConfirm("restore")}>Restaurar cópia</button>
                </div>
                {confirm&&<p role="group" aria-label="Confirmar cópia">{confirm==="save"?"Substituir a cópia da nuvem pela partida deste navegador?":
                  "Substituir a partida deste navegador pela cópia da nuvem?"}{" "}
                  <button type="button" disabled={busy} onClick={confirm==="save"?save:restore}>Confirmar</button>{" "}
                  <button type="button" disabled={busy} onClick={()=>setConfirm(undefined)}>Cancelar</button></p>}
              </article>
              <article>
                <h3>Receber visitantes</h3>
                <p>{publication?"Mapa publicado em "+date(publication.publishedAt):"Seu império está privado."}</p>
                <div className="valley-actions">
                  <button type="button" disabled={busy} onClick={()=>publish(true)}>{publication?.listed?"Atualizar no diretório":"Publicar no diretório"}</button>
                  <button type="button" disabled={busy} onClick={()=>publish(false)}>{publication?.listed===false?"Atualizar mapa por código":"Publicar só por código"}</button>
                  {publication&&<button type="button" disabled={busy} onClick={()=>publish(null)}>Encerrar visitas</button>}
                </div>
                {publication&&<label>Código para convidados<input readOnly value={publication.code} onFocus={e=>e.target.select()}/></label>}
              </article>
            </div>
          </div>}
        </>}
      {feedback&&<p role="status">{feedback}</p>}
    </div>
  </section>;
}

