import { ReignChoice } from "./ReignControls";
import { reignTouch } from "./reignFeel";
import { useEffect, useState, type FormEvent } from "react";
import { CrestMark, type RealmIdentity } from "./ReignHud";
import { valeRpc } from "./valeCloud";

type Crest=RealmIdentity["crest"];
type Invitation={id:string;name:string;crest:Crest};
type Alliance=Invitation&{leader:boolean;members:string[]};
type AllianceState={alliance:Alliance|null;invites:Invitation[]};
const crests={oak:"Colheita",tower:"Torre",crown:"Coroa",banner:"Estandarte"} satisfies Record<Crest,string>;
const codePattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const errors:Record<string,string>={
  VALE_ALLIANCE_MEMBER:"Você já faz parte de uma aliança.",
  VALE_ALLIANCE_IDENTITY:"Confira o nome e o brasão da aliança.",
  VALE_ALLIANCE_LEADER:"A liderança é responsável pelos convites.",
  VALE_ALLIANCE_RECIPIENT:"Esse império encerrou a visita ou já faz parte de uma aliança.",
  VALE_ALLIANCE_FULL:"A aliança já tem cinco impérios.",
  VALE_ALLIANCE_INVITE:"O convite expirou ou já foi respondido.",
  VALE_ALLIANCE_INVITE_LIMIT:"A aliança já possui dez convites em aberto.",
};
const unavailable="A aliança não pôde ser consultada. Tente novamente.";

export function AlliancePanel({identity,initialTarget="",onProjects,call=valeRpc,peers}:{
  identity:RealmIdentity;initialTarget?:string;onProjects:()=>void;call?:typeof valeRpc;peers?:{id:string;name:string}[];
}) {
  const [state,setState]=useState<AllianceState>();
  const [name,setName]=useState("");
  const [crest,setCrest]=useState<Crest>(identity.crest);
  const [target,setTarget]=useState(initialTarget);
  const [feedback,setFeedback]=useState("");
  const [busy,setBusy]=useState(false);
  const [leaving,setLeaving]=useState(false);
  const label=identity.sovereign||identity.name;

  useEffect(()=>{
    let active=true;
    void call<AllianceState>("kw_vale_alliance_status").then(status=>{
      if(active)setState(status);
    }).catch(()=>{if(active)setFeedback(unavailable);});
    return ()=>{active=false;};
  },[call]);

  async function run(task:()=>Promise<AllianceState>,message="") {
    if(busy)return;
    setBusy(true);setFeedback("");
    try {setState(await task());setFeedback(message);if(message)reignTouch("dispatch");}
    catch(error) {
      const code=error&&typeof error==="object"&&"message" in error?String(error.message):"";
      setFeedback(errors[code]??unavailable);
      reignTouch("blocked");
    } finally {setBusy(false);setLeaving(false);}
  }
  function act(action:string,id?:string) {
    const labels:Record<string,string>={found:"Aliança fundada.",invite:"Convite enviado.",accept:"Você entrou na aliança.",
      decline:"Convite recusado.",leave:"Você saiu da aliança."};
    void run(()=>call<AllianceState>("kw_vale_alliance_act",{
      p_action:action,p_id:id??null,p_name:name,p_crest:crest,p_member:label,
    }),labels[action]);
  }
  const ally=state?.alliance;
  return <section aria-label="Alianças" className="reign-diplomacy-grid reign-alliance">
    {busy&&<p className="reign-network-progress" role="status">Processando na aliança…</p>}
    <div>
      {ally?<article className="reign-alliance-charter">
        <header className="reign-alliance-standard"><CrestMark crest={ally.crest}/><div><h3>{ally.name}</h3><p>{ally.members.length} de 5 impérios</p></div></header>
        <section className="reign-alliance-chamber" aria-label="Membros da aliança">
        <h4>Soberanos da aliança</h4><ul className="reign-alliance-roll">
          {ally.members.map((member,i)=><li key={i}><CrestMark crest={ally.crest}/><strong>{member}</strong></li>)}
        </ul>
        <div className="valley-actions reign-charter-actions">
          <button type="button" onClick={onProjects}>Obras da aliança</button>
        </div>
        {leaving?<div className="valley-actions">
          <button type="button" disabled={busy} onClick={()=>act("leave")}>Confirmar saída</button>
          <button type="button" disabled={busy} onClick={()=>setLeaving(false)}>Cancelar</button>
        </div>:<button type="button" disabled={busy} onClick={()=>setLeaving(true)}>Sair da aliança</button>}</section>
      </article>:state&&<article className="reign-alliance-charter">
        <header className="reign-alliance-standard"><CrestMark crest={crest}/><h3>Fundar uma aliança</h3></header>
        <form className="reign-adventure-form" onSubmit={(event:FormEvent)=>{event.preventDefault();act("found");}}>
          <label>Nome da aliança<input value={name} onChange={event=>setName(event.target.value)} minLength={2} maxLength={32} required/></label>
          <ReignChoice label="Brasão" value={crest} choices={(Object.keys(crests) as Crest[]).map(value=>({
            value,label:crests[value],preview:<CrestMark crest={value}/>
          }))} onChange={setCrest}/>
          <button className="reign-primary" disabled={busy||name.trim().length<2}>Fundar aliança</button>
        </form>
      </article>}
    </div>
    <div>
      {ally?.leader&&<article>
        <h3>Convidar um soberano</h3>
        <form className="reign-adventure-form" onSubmit={event=>{event.preventDefault();act("invite",target.trim());}}>
          {peers?<ReignChoice label="Soberano" value={target} onChange={setTarget}
            choices={[{value:"",label:"Escolher soberano"},...peers.map(peer=>({value:peer.id,label:peer.name}))]}/>:
            <label>Código de visita do império<input value={target} onChange={event=>setTarget(event.target.value)} maxLength={60} spellCheck={false}/></label>}
          <button disabled={busy||!(peers?peers.some(peer=>peer.id===target):codePattern.test(target.trim()))||ally.members.length>=5}>Enviar convite</button>
        </form>
      </article>}
      {state&&!ally&&<article>
        <h3>Convites recebidos</h3>
        {state.invites.length?state.invites.map(invite=><div className="valley-actions" key={invite.id}>
          <CrestMark crest={invite.crest}/><strong>{invite.name}</strong>
          <button type="button" disabled={busy} onClick={()=>act("accept",invite.id)}>Aceitar</button>
          <button type="button" disabled={busy} onClick={()=>act("decline",invite.id)}>Recusar</button>
        </div>):<p>Nenhum convite em aberto.</p>}
      </article>}
      <button type="button" disabled={busy} onClick={()=>void run(()=>call("kw_vale_alliance_status"))}>Atualizar alianças</button>
      {feedback&&<p role="status">{feedback}</p>}
    </div>
  </section>;
}
