'use client';
import {useEffect,useId,useRef,useState} from 'react';
import CozyModalBack from "./CozyModalBack";
import {miniMissionOffer} from '@/lib/cozy/mini-missions';
import {COUNSELORS} from '@/lib/cozy/catalog';
import type {CozyPayload} from '@/lib/cozy/types';
import type {CozyCommand} from './useCozyWorld';
import {CrownActionQuote,CrownButton,CrownCost,crownRemaining} from './CozyCrownUI';
import CozyTimedOrder from "./CozyTimedOrder";
import CozyArt from './CozyArt';
import styles from './cozy-mini-mission.module.css';
import craft from './cozy-craft.module.css';

export default function CozyMiniMission({data,now,locked,act}:{data:CozyPayload;now:number;locked:boolean;act:(action:CozyCommand)=>Promise<boolean>}){
 const [open,setOpen]=useState<string|null>(null),dialog=useRef<HTMLDialogElement>(null);
 const quoteId=useId();
 const offer=miniMissionOffer(data.state,data.world,now);
 const active=data.state.orders.find(order=>order.miniMission);
 useEffect(()=>{if(!offer||open!==offer.id)return;const node=dialog.current;node?.showModal();return()=>{if(node?.open)node.close();};},[open,offer?.id]);
 if(active)return <CozyTimedOrder order={active} data={data} now={now} />;
 if(!offer)return null;
 const busy=data.state.orders.some(order=>order.kind==='attack');
 const counselor=offer.horde?COUNSELORS.find(person=>person.id===data.state.counselors[1]):undefined;
 const enough=data.state.resources.supplies>=offer.suppliesCost;
 const canSend=!locked&&!busy&&enough&&data.computed.armyPower>0;
 const submit=async(accept:boolean)=>{if(await act({type:'mini_mission',id:offer.id,accept}))setOpen(null);};
 return <><button className={styles.prompt} type="button" aria-haspopup="dialog" onClick={()=>setOpen(offer.id)}><CozyArt src="/icons/action-attack.png" size={30}/><span><strong>{offer.title}</strong><small>{counselor?.name??"Encontro disponível"} · {crownRemaining(offer.expiresAt,now)}</small></span><b>›</b></button>
 {open===offer.id&&<dialog ref={dialog} className={`${styles.dialog} kw-floating-modal`} aria-label={offer.title} onCancel={e=>{e.preventDefault();e.stopPropagation();setOpen(null);}}>
 <CozyModalBack label="Fechar" onClick={()=>setOpen(null)} />
 <div className="kw-modal-pane"><header><span>{offer.horde?"Missão opcional":"Encontro opcional"}</span></header>
 <div className={styles.body}>
 <div className={styles.story}>
   <h2>{offer.title}</h2><p>{offer.description}</p>
   {offer.horde&&<p>{counselor?.name ?? "O Conselho"} pede ajuda perto de {offer.horde.cityName}.</p>}
 </div>
 <p>{offer.enemy} · poder {offer.enemyPower}</p>
 <div className={styles.comparison}><span>Seu exército <strong>{data.computed.armyPower}</strong></span><span>{offer.horde
   ? `${offer.horde.successPercent>=80?"Chance alta":"Arriscado"} · ${offer.horde.successPercent}%`
   : data.computed.armyPower>=offer.enemyPower?'Força suficiente agora':'Reforce seu exército'}</span></div>
 <p>Recompensa se vencer</p><div className={styles.costs}>{offer.reward.gold>0&&<CrownCost kind="gold" amount={offer.reward.gold}/ >}{offer.reward.materials>0&&<CrownCost kind="materials" amount={offer.reward.materials}/ >}{offer.reward.supplies>0&&<CrownCost kind="supplies" amount={offer.reward.supplies}/>}</div>
 <small>{offer.horde
   ? "Baixas de até 6% na vitória ou 20% na derrota. Recusar pode deixar a cidade um pouco menos satisfeita. O prazo pode expirar sem prejuízo."
   : "Baixas por tipo de tropa: 6% na vitória ou 20% na derrota, arredondadas para baixo. A força é conferida no retorno. Se não escolher, o encontro termina sem prejuízo."}</small>
 {busy&&<p>O exército está em outra missão.</p>}{!enough&&<p>Suprimentos insuficientes.</p>}{data.computed.armyPower<=0&&<p>Recrute tropas para partir.</p>}
 <div className={styles.actions}>
   <CrownButton className={`${craft.action} ${craft.upgradeAction}`} aria-label="Enviar exército"
     aria-describedby={quoteId} disabled={!canSend} onClick={()=>void submit(true)}>
     <span>Enviar exército</span><CrownActionQuote id={quoteId} kind="supplies" amount={offer.suppliesCost}
       durationLabel="Retorno em" duration={crownRemaining(now+Math.round(data.computed.dayMs*.5),now)}/>
   </CrownButton>
   <CrownButton quiet disabled={locked} onClick={()=>void submit(false)}>Recusar</CrownButton>
 </div></div></div></dialog>}</>;
}
