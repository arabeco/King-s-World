"use client";

import CozySanctuaryDefense from "./CozySanctuaryDefense";



import CozyBonus from "./CozyBonus";
import CozySymbol from "./CozySymbol";
import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {ArrowRight,CheckCircle2,Crown,Plus,Shield,Users,ChevronRight,Sparkles} from 'lucide-react';
import {SECTORS} from '@/lib/cozy/catalog';
import {activeHordeMission,missionChance,usesOptionalHordes} from '@/lib/cozy/mini-missions';
import {ALLIANCE_LIMIT,ALLIANCE_PROJECTS,projectTotals} from '@/lib/cozy/alliances';
import type {CozyAllianceProjectKind,CozyResources} from '@/lib/cozy/types';
import type {CrownPanelProps} from './CozyCrownUI';
import {crownNumber as number,crownRemaining as remaining} from './CozyCrownUI';
import CozyArt from './CozyArt';
import {entryNotice,invitationNotice,isNewNotice,supportNotice,unreadAllianceGifts} from '@/lib/cozy/notices';
import {CozyNovelty,VisibleNotice} from './CozyNovelty';
import CozyAllianceGifts from './CozyAllianceGifts';
import CozyAllianceTrades from './CozyAllianceTrades';
import styles from './cozy-alliance.module.css';

const resources={gold:{name:'ouro'},materials:{name:'materiais'},supplies:{name:'suprimentos'}};
function ResourceArt({resource,size=24}:{resource:keyof CozyResources;size?:number}){return <CozySymbol name={resource} size={size}/>;}
const tabs=[['overview','Visão geral'],['projects','Projetos'],['members','Membros']] as const;
type Tab=typeof tabs[number][0];
export default function CozyAlliance({data,act,locked,now}:CrownPanelProps){
 const [name,setName]=useState(''),[tab,setTab]=useState<Tab>('overview');
 const [entry,setEntry]=useState<'create'|'find'>('create');
 const [query,setQuery]=useState('');
 const tabRefs=useRef<(HTMLButtonElement|null)[]>([]),rootRef=useRef<HTMLElement|null>(null);
 useEffect(()=>{rootRef.current?.parentElement?.scrollTo({top:0});},[tab]);
 const {state,shared,computed}=data,me=state.playerId;
 const alliance=shared.alliances.find(a=>a.id===state.allianceId),leader=alliance?.founderId===me;
 const unseen = (id:string) => data.world.persistent && isNewNotice(state,id) ? id : undefined;
 const hasNewEntry=Boolean(leader&&alliance?.requests?.some(id=>unseen(entryNotice(alliance,id))));
 const matches=shared.alliances.filter(a=>a.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 const playerName=(id:string)=>data.players.find(p=>p.playerId===id)?.playerName??'Reino';
 const projects=(shared.allianceProjects??[]).filter(p=>p.allianceId===alliance?.id);
 const current=projects.find(p=>p.completedAt===null&&p.canceledAt===undefined);
 const active=projects.filter(p=>(p.until??0)>now&&p.completedAt!==null);
 const previousProject=useRef<string|undefined>(current?.id),benefitTarget=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(previousProject.current&&!current)benefitTarget.current?.scrollIntoView({block:'nearest'});previousProject.current=current?.id;},[current?.id]);
 const requests=shared.support.filter(s=>s.allianceId===alliance?.id&&s.arrivesAt>now).sort((a,b)=>a.arrivesAt-b.arrivesAt);
 const mission=activeHordeMission(state,now);
 const mine=requests.find(s=>s.requesterId===me&&(mission?s.missionId===mission.id:!s.missionId&&s.waveDay===computed.nextHorde?.day)),myRequest=!!mine;
 const waiting=requests.filter(r=>r.supporterId===null&&r.requesterId!==me),confirmed=requests.filter(r=>r.supporterId!==null);
 const hasNewHelp=waiting.some(request=>unseen(supportNotice(request.id)));
 const hasNewGift=data.world.persistent && unreadAllianceGifts(state).length>0;
 const hasTradeToAnswer=data.allianceTrades?.some(trade=>trade.recipientId===me&&trade.expiresAt>now);
 const horde=computed.nextHorde,totalDefense=computed.defensePower+(horde?.supportPower??0),defenseGap=Math.max(0,(horde?.power??0)-totalDefense);
 const requiredResources=current?(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>ALLIANCE_PROJECTS[current.kind].cost[r]>0).length:0;
 const metResources=current?(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>ALLIANCE_PROJECTS[current.kind].cost[r]>0&&projectTotals(current)[r]>=ALLIANCE_PROJECTS[current.kind].cost[r]).length:0;
 const nextSupportAt=state.supportSentAt===null?0:state.supportSentAt+computed.dayMs,cooling=nextSupportAt>now;
 const invites=shared.alliances.filter(a=>a.invitations?.includes(me));
 const available=data.players.filter(p=>!shared.alliances.some(a=>a.members.includes(p.playerId))&&p.playerId!==me&&!p.finalized);
 const history=(shared.allianceBattles??[]).filter(b=>b.allianceId===alliance?.id).sort((a,b)=>b.at-a.at).slice(0,6);
 function moveTab(event:KeyboardEvent<HTMLButtonElement>,index:number){
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
  setTab(tabs[next][0]);tabRefs.current[next]?.focus();
 }
 const usedResources=(id:string)=>Object.entries(resources).map(([key,resource])=>{const r=key as keyof CozyResources,total=projects.filter(p=>p.completedAt!==null).reduce((sum,p)=>sum+(p.contributions[id]?.[r]??0),0);return total?`${number(total)} ${resource.name}`:'';}).filter(Boolean).join(' · ');
 const projectCopy=(kind:CozyAllianceProjectKind)=>`+${number(ALLIANCE_PROJECTS[kind].bonus*100)}% ${kind==='defense'?'de defesa contra hordas':'de produção de suprimentos'}`;
 return <section ref={rootRef} className={styles.root} aria-label="Aliança do reino">
  <header className={styles.banner} data-unaffiliated={!alliance || undefined} data-compact={!!alliance&&tab!=='overview'||undefined}>
   <span className={styles.crest}><CozySymbol name="alliance" size={56}/></span>
   <div><h1>{alliance?.name??'Nenhuma aliança'}</h1><p>{alliance?<><span className={styles.slots}>{alliance.members.length}/{ALLIANCE_LIMIT} reinos</span>{leader?'Você lidera':'Você faz parte'}</>:'Até 5 reinos'}</p></div>
   <span className={styles.bannerHelp}></span>
  </header>
  {!computed.started&&!computed.readOnly&&<p className={styles.empty}>As alianças abrem quando a temporada começar.</p>}
  {data.world.persistent && !alliance && <CozyAllianceGifts data={data} act={act} locked={locked} now={now}/>}
  {alliance?<>
   <div className={styles.tabs} role="tablist" aria-label="Aliança">
    {tabs.map(([id,label],i)=>{
     const novel=id==='overview'?hasNewHelp||hasNewGift||hasTradeToAnswer:id==='members'?hasNewEntry:false;
     return <button key={id} ref={node=>{tabRefs.current[i]=node;}} id={`alliance-${id}-tab`} role="tab" aria-selected={tab===id} aria-controls={`alliance-${id}`} aria-description={novel?"Novidade":undefined} tabIndex={tab===id?0:-1} onClick={()=>setTab(id)} onKeyDown={event=>moveTab(event,i)}>{label}{data.world.persistent?novel&&<CozyNovelty/>:<>{id==='overview'&&waiting.length>0&&<span>{waiting.length}</span>}{id==='projects'&&active.length>0&&<span className={styles.bonusDot} aria-label={`${active.length} bônus ativo${active.length===1?'':'s'}`}>{active.length}</span>}{id==='members'&&leader&&!!alliance.requests?.length&&<span>{alliance.requests.length}</span>}</>}</button>;
    })}
   </div>
   <section role="tabpanel" id={`alliance-${tab}`} aria-labelledby={`alliance-${tab}-tab`} className={styles.content}>
    {tab==='overview'&&<>
     {data.world.persistent&&<CozyAllianceGifts data={data} act={act} locked={locked} now={now}/>}
     {data.world.persistent&&<CozyAllianceTrades data={data} act={act} locked={locked} now={now}/>}
     {(shared.sanctuaryPacts??[]).filter(p=>p.allianceId===alliance.id&&(computed.sanctuaryThreats?.some(t=>t.pactId===p.id)||p.raids?.waves.some(w=>!!w.outcome))).slice(-2).map(p=><CozySanctuaryDefense key={p.id} pact={p} data={data} act={act} locked={locked} now={now}/>)}
     <section className={styles.helpSection} aria-labelledby="alliance-help-title">
      <div className={styles.sectionTitle}><h2 id="alliance-help-title">Pedidos de apoio</h2><span>{waiting.length?`${waiting.length} para ajudar`:'Todos acompanhados'}</span></div>
      <p className={styles.hint} id="alliance-support-help" role="status">{computed.readOnly?'A temporada terminou. Os registros continuam disponíveis.':!computed.started?'Os pedidos ficam disponíveis quando a temporada começar.':cooling?`Você poderá apoiar outro aliado em ${remaining(nextSupportAt,now)}. O apoio já enviado continua registrado.`:'Você pode apoiar um aliado por dia de jogo. Nenhuma tropa sai do seu reino.'}</p>
      {waiting.map(request=><article key={request.id} className={`${styles.card} ${styles.helpCard}`}>
       <div className={styles.requestHead}><span className={styles.requestIcon}><CozyArt src="/icons/action-defend.png" size={32}/></span><div><small>Um aliado precisa de você</small><h3>{playerName(request.requesterId)} <VisibleNotice id={unseen(supportNotice(request.id))} act={act}/></h3></div></div>
       <p className={styles.arrival}><CozySymbol name="time" size={18}/>{request.missionId?"Missão do Conselho":`Horda do dia ${request.waveDay}`} · em {remaining(request.arrivesAt,now)}</p>
       <div className={styles.supportOffer}><span><small>Seu apoio acrescenta</small><strong>+{number(computed.supportOffer)} <small>de defesa</small></strong></span><button disabled={locked||cooling} aria-label={`Apoiar ${playerName(request.requesterId)}`} aria-describedby="alliance-support-help" onClick={()=>void act({type:'support_send',requestId:request.id})}><CozySymbol name="alliance" size={18}/>{cooling?'Aguarde':'Ajudar'}</button></div>
       <p className={styles.micro}>{request.missionId?"Sem custo de recursos. Aumenta a chance de sucesso da missão.":"Sem custo de recursos · reconhecido após a horda usar o apoio."}</p>
      </article>)}
      {!waiting.length&&<div className={styles.calmState}><CozyArt src="/icons/status-success.png" size={35}/><div><strong>Nenhum aliado aguardando ajuda</strong></div></div>}
      {confirmed.length>0&&<details className={styles.confirmedSupport} open={waiting.length===0}><summary><CheckCircle2 size={16}/>Apoios confirmados <span>{confirmed.length}</span></summary>{confirmed.map(request=><div key={request.id} className={styles.supportReceipt}><strong>{playerName(request.requesterId)}</strong><span className={styles.success}><CheckCircle2 size={14}/><strong>Apoiado</strong> · +{number(request.power)} de defesa</span><p>{playerName(request.supporterId!)} · horda do dia {request.waveDay}</p></div>)}</details>}
     </section>
     {active.length>0&&<section aria-label="Bônus da aliança" className={styles.overviewBonuses}><div className={styles.sectionTitle}><h2>Seu reino está recebendo</h2><Sparkles size={18}/></div>{active.map(p=><button key={p.id} className={styles.bonusShortcut} onClick={()=>setTab('projects')}><CozyArt src={p.kind==='defense'?'/icons/action-defend.png':'/icons/recursos.png'} size={32}/><span><strong>{projectCopy(p.kind)}</strong><small>Ativo por mais {remaining(p.until!,now)}</small></span><ChevronRight size={17}/></button>)}</section>}
     <article className={`${styles.card} ${styles.hordeCard}`} aria-label="Proteção do seu reino">
      <div className={styles.row}><CozyArt src="/icons/action-defend.png" size={30}/><h2>{mission?.miniMission?.title??(horde?`Horda do dia ${horde.day}`:'Fronteiras em paz')}</h2></div>
      {horde?<><p className={styles.arrival}><CozySymbol name="time" size={18}/>Chega em {remaining(horde.arrivesAt,now)}</p><div className={styles.metrics}><span>Sua defesa<strong>{number(computed.defensePower)}</strong></span><span>Apoio aliado<strong>+{number(horde.supportPower)}</strong></span><span>Força da horda<strong>{number(horde.power)}</strong></span></div><p className={styles.defenseStatus} data-ready={defenseGap===0}>{defenseGap?`Faltam ${number(defenseGap)} de defesa na força atual.`:'Sua defesa atual cobre a previsão da horda.'}</p>{computed.allianceDefenseBonus>0&&<p className={styles.hint}>Sua defesa já inclui +{number(computed.allianceDefenseBonus)} do projeto da aliança.</p>}</>:<p>As últimas defesas continuam no histórico abaixo.</p>}
      {mission?.miniMission && <p>
        Chance de sucesso {missionChance(mission.miniMission.successPercent!,mission.miniMission.enemyPower,mine?.power??0)}% · retorno em {remaining(mission.arrivesAt,now)}.
      </p>}
      {(!usesOptionalHordes(data.world)||mission)&&<button className={styles.fullButton} disabled={locked||(!horde&&!mission)||myRequest} onClick={()=>void act({type:'support_request'})}><Shield size={17}/>{mine?.supporterId?'Proteção confirmada':myRequest?'Apoio solicitado':'Pedir proteção'}</button>}
      {mine&&!mine.supporterId&&<p className={styles.hint}>Seu pedido está visível aos aliados. Aguarde um aceite antes da chegada.</p>}
     </article>
     <article className={`${styles.card} ${styles.projectShortcut}`}><div className={styles.sectionTitle}><h2>Objetivo compartilhado</h2><CozySymbol name="alliance" size={19}/></div><h3>{current?ALLIANCE_PROJECTS[current.kind].name:active.length?'Benefícios conquistados':'Um projeto para unir os reinos'}</h3><p>{current?`${metResources}/${requiredResources} metas de recursos completas. Cada ajuda aproxima o grupo do bônus.`:leader?'Escolha o próximo projeto para os reinos.':'O líder escolhe o projeto; cada reino ajuda como puder.'}</p><button className={styles.quiet} onClick={()=>setTab('projects')}>{current?'Ver o que falta e contribuir':'Ver projetos e bônus'}<ArrowRight size={15}/></button></article>
     <details className={styles.card}><summary>Últimas defesas da aliança <span className={styles.count}>{history.length}</span></summary>{history.length?history.map(b=><article className={styles.battle} key={b.id}><h3>{playerName(b.playerId)} · horda do dia {b.waveDay}</h3><p className={b.won?styles.success:styles.hint}>{b.won?'Horda contida':'Defesa rompida'} · {number(b.defense)} de defesa contra {number(b.enemyPower)}</p><p>{number(b.troopsLost)} tropas perdidas · +{number(b.supportPower)} de apoio aliado.</p>{b.damage&&<p>{b.damage.city}: {b.damage.integrityLost>0?`−${b.damage.integrityLost} de integridade`:'dano na Economia'}{b.damage.buildings?.length?` · ${b.damage.buildings.map(hit=>`${SECTORS.find(s=>s.id===hit.sector)?.name??hit.sector} ${hit.from}→${hit.to}`).join(', ')}`:''}{b.damage.infrastructureLost?` · −${number(b.damage.infrastructureLost)} influência de Infraestrutura`:''}{b.damage.lost?' · cidade perdida':''}.</p>}</article>):<p>Os resultados e danos aparecem após a chegada das hordas.</p>}</details>
    </>}
    {tab==='projects'&&<>
     {active.map(p=><article key={p.id} ref={node=>{if(p.id===active.at(-1)?.id)benefitTarget.current=node;}} className={`${styles.card} ${styles.benefit}`}><div className={styles.benefitHead}><CozyArt src={p.kind==='defense'?'/icons/action-defend.png':'/icons/recursos.png'} size={40}/><span className={styles.success}><CheckCircle2 size={16}/>Bônus ativo</span><CozyBonus kind={p.kind} value={ALLIANCE_PROJECTS[p.kind].bonus}/></div><h2>{ALLIANCE_PROJECTS[p.kind].name}</h2><p className={styles.arrival}><CozySymbol name="time" size={18}/>Por mais {remaining(p.until!,now)}</p></article>)}
     {current?(()=>{const definition=ALLIANCE_PROJECTS[current.kind],totals=projectTotals(current);return <article className={styles.card}><div className={styles.projectStage}><small>Projeto em preparação</small><span>{metResources}/{requiredResources} metas completas</span></div><h2>{definition.name}</h2><div className={styles.plannedReward}><CozyArt src={current.kind==='defense'?'/icons/action-defend.png':'/icons/recursos.png'} size={27}/><span><strong>{projectCopy(current.kind)}</strong><small>{definition.days} dias de jogo · para todos os aliados</small></span></div>
      {(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>definition.cost[r]>0).map(resource=>{const left=definition.cost[resource]-totals[resource],owned=Math.floor(state.resources[resource]);return <div className={styles.resource} data-complete={left<=0||undefined} key={resource}><div className={styles.row}><ResourceArt resource={resource} size={25}/><strong>{resources[resource].name}</strong><span className={styles.resourceCount}>{number(totals[resource])}<small> / {number(definition.cost[resource])}</small></span></div><progress aria-label={`Meta de ${resources[resource].name}`} value={totals[resource]} max={definition.cost[resource]}/><div className={styles.resourceStatus}><span>{left>0?`Faltam ${number(left)}`:'Meta atendida'}</span><span>Você tem {number(owned)}</span></div>{left>0?<><p className={styles.micro}>Toque na quantidade para contribuir</p><div className={styles.amounts}>{([50,100,'max'] as const).map(amount=>{const value=Math.min(left,amount==='max'?Math.floor(state.resources[resource]):amount);return <button key={amount} disabled={locked||value<=0||state.resources[resource]<value} aria-label={`Contribuir ${amount==='max'?'máximo':Math.max(0,value)} de ${resources[resource].name}`} onClick={()=>void act({type:'alliance_project_contribute',projectId:current.id,resource,amount})}><ResourceArt resource={resource} size={21}/>{amount==='max'?`Máx. ${number(Math.max(0,value))}`:number(Math.max(0,value))}</button>;})}</div>{owned<=0&&<p className={styles.resourceWarning}>Sem {resources[resource].name} no tesouro. Ajude com outro recurso.</p>}</>:<span className={styles.success}><CheckCircle2 size={15}/>O grupo já completou esta meta.</span>}</div>;})}
      <p className={styles.personalReserve}>Sua reserva: {(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>current.contributions[me]?.[r]).map(r=>`${number(current.contributions[me][r]!)} ${resources[r].name}`).join(' · ')||'nenhuma contribuição ainda'}.</p>
      <p className={styles.hint}>A meta concluída usa os recursos e registra a participação de cada pessoa. Se a aliança for encerrada antes, as reservas são devolvidas.</p>
      <details><summary>Quem está ajudando</summary>{Object.entries(current.contributions).map(([id,c])=><p key={id}><strong>{playerName(id)}</strong> · {(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>c[r]).map(r=>`${number(c[r]!)} ${resources[r].name}`).join(' · ')}</p>)}</details>
     </article>;})():<><h2>{active.length===2?'Preparação concluída':leader?'Escolher o próximo projeto':'Próximo projeto'}</h2>{active.length===2?<p className={styles.empty}>Os dois benefícios estão ativos. Um novo projeto fica disponível quando um deles terminar.</p>:leader?(Object.entries(ALLIANCE_PROJECTS) as [CozyAllianceProjectKind,typeof ALLIANCE_PROJECTS[CozyAllianceProjectKind]][]).filter(([kind])=>!active.some(a=>a.kind===kind)).map(([kind,p])=><article className={styles.card} key={kind}><h3>{p.name}</h3><p>{p.description}</p><p className={styles.reward}>{projectCopy(kind)} · {p.days} dias de jogo</p><div className={styles.costs}>{(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>p.cost[r]>0).map(r=><span key={r}><ResourceArt resource={r}/>{number(p.cost[r])} {resources[r].name}</span>)}</div><button disabled={locked||active.some(a=>a.kind===kind)} onClick={()=>void act({type:'alliance_project_start',kind})}>{active.some(a=>a.kind===kind)?'Bônus já ativo':'Iniciar projeto'}</button></article>):<p className={styles.empty}>O líder escolhe o projeto. Todos podem contribuir conforme as possibilidades do seu reino.</p>}</>}
     <article className={styles.card}><h2>Sua participação</h2><p><strong>{Object.values(state.allianceProjectReceipts??{}).filter(r=>r==='completed').length}</strong> projetos concluídos com sua ajuda nesta temporada.</p><p className={styles.hint}>{computed.influenceDetails.model==='zero-v1'?'Projetos utilizados contribuem para Conquistas, dentro do limite de cooperação. ':''}Sua participação permanece mesmo ao sair do grupo.</p></article>
     {projects.filter(p=>p.completedAt!==null).length>0&&<details className={styles.card}><summary>Histórico de projetos</summary>{projects.filter(p=>p.completedAt!==null).map(p=><details key={p.id}><summary>{ALLIANCE_PROJECTS[p.kind].name} · {(p.until??0)>now?'bônus ativo':'bônus encerrado'}</summary>{Object.entries(p.contributions).map(([id,c])=><p key={id}><strong>{playerName(id)}</strong> · {(Object.keys(resources) as (keyof CozyResources)[]).filter(r=>c[r]).map(r=>`${number(c[r]!)} ${resources[r].name}`).join(' · ')}</p>)}</details>)}</details>}
    </>}
    {tab==='members'&&<>
     <div className={styles.sectionTitle}><h2>Reinos da aliança</h2><span>{alliance.members.length}/{ALLIANCE_LIMIT}</span></div>
     {alliance.members.map(id=><article className={`${styles.card} ${styles.member}`} key={id}><Crown size={24}/><div><h3>{playerName(id)}</h3><small>{id===alliance.founderId?'Líder':'Aliado'}{id===me?' · você':''}</small><p>{shared.support.filter(s=>s.allianceId===alliance.id&&s.supporterId===id&&s.resolvedAt!==undefined).length} apoios usados · {projects.filter(p=>p.completedAt!==null&&p.contributions[id]).length} projetos</p>{usedResources(id)&&<small>Recursos usados: {usedResources(id)}</small>}</div></article>)}
     {leader&&<article className={styles.card}><label htmlFor="alliance-admission">Entrada na aliança</label><select id="alliance-admission" value={alliance.admission??'open'} disabled={locked} onChange={event=>void act({type:'alliance_settings',admission:event.target.value as 'open'|'approval'})}><option value="open">Entrada livre</option><option value="approval">Por aprovação</option></select><p className={styles.hint}>Convites e aprovações aguardam o aceite do jogador. A vaga é confirmada na entrada.</p></article>}
     {leader&&!!alliance.requests?.length&&<section aria-label="Pedidos de entrada"><h2>Pedidos de entrada</h2>{alliance.requests.map(id=><article className={styles.card} key={id}><h3>{playerName(id)} <VisibleNotice id={unseen(entryNotice(alliance,id))} act={act}/></h3><div className={styles.actions}><button disabled={locked||alliance.members.length>=ALLIANCE_LIMIT} aria-label={`Aprovar ${playerName(id)}`} onClick={()=>void act({type:'alliance_respond',playerId:id,accept:true})}>Aprovar entrada</button><button className={styles.quiet} disabled={locked} aria-label={`Recusar ${playerName(id)}`} onClick={()=>void act({type:'alliance_respond',playerId:id,accept:false})}>Recusar</button></div></article>)}</section>}
     <h2>Convidar jogadores</h2>{alliance.members.length>=ALLIANCE_LIMIT?<p className={styles.empty}>A aliança está completa.</p>:available.length?available.map(p=><article className={styles.card} key={p.playerId}><div className={styles.row}><Users size={20}/><h3>{p.playerName}</h3></div><button disabled={locked||alliance.invitations?.includes(p.playerId)} aria-label={`Convidar ${p.playerName}`} onClick={()=>void act({type:'alliance_invite',playerId:p.playerId})}>{alliance.invitations?.includes(p.playerId)?'Convite enviado':'Convidar'}</button></article>):<p className={styles.empty}>Não há jogadores sem aliança disponíveis neste mundo.</p>}
     <details className={styles.card}><summary>Sair desta aliança</summary><p>Você deixa de acessar as áreas dos aliados e os bônus do grupo. Pedidos de apoio ainda não aceitos serão retirados. Apoios confirmados e sua participação em projetos continuam registrados.</p>{leader&&<p>{alliance.members.length>1?'O próximo membro assume como líder.':'Como você é o último membro, a aliança será encerrada e as reservas do projeto incompleto serão devolvidas.'}</p>}<button className={styles.quiet} disabled={locked} onClick={()=>void act({type:'alliance_leave'})}>Confirmar saída da aliança</button></details>
    </>}
   </section>
  </>:<div className={styles.content}>
   {!!invites.length&&<section aria-label="Convites de aliança"><h2>Você recebeu um convite</h2>{invites.map(a=><article className={styles.card} key={a.id}><h3>{a.name} <VisibleNotice id={unseen(invitationNotice(a,me))} act={act}/></h3><p>{a.members.length}/{ALLIANCE_LIMIT} reinos · convite de um aliado</p><div className={styles.actions}><button disabled={locked||a.members.length>=ALLIANCE_LIMIT} aria-label={`Aceitar convite de ${a.name}`} onClick={()=>void act({type:'alliance_join',allianceId:a.id})}>Aceitar convite</button><button className={styles.quiet} disabled={locked} aria-label={`Recusar convite de ${a.name}`} onClick={()=>void act({type:'alliance_decline',allianceId:a.id})}>Recusar</button></div></article>)}</section>}
   <div className={styles.entryLinks}><button type="button" aria-label="Mostrar criação de aliança" aria-pressed={entry==='create'} onClick={()=>setEntry('create')}>Criar aliança</button><button type="button" aria-pressed={entry==='find'} onClick={()=>setEntry('find')}>Buscar aliança</button></div>
   {entry==='find'&&<section><label htmlFor="alliance-search">Buscar por nome</label><input id="alliance-search" value={query} onChange={event=>setQuery(event.target.value)} /><h2 id="alliance-directory">Alianças deste mundo</h2>{matches.length?matches.map(a=><article className={styles.card} key={a.id}><h3>{a.name}</h3><p>{a.members.length}/{ALLIANCE_LIMIT} reinos · {a.admission==='approval'?'por aprovação':'entrada livre'}</p><p className={styles.hint}>{(shared.allianceProjects??[]).find(p=>p.allianceId===a.id&&p.completedAt===null&&p.canceledAt===undefined)?'Preparando um projeto coletivo':'Apoio contra hordas e áreas compartilhadas'}</p>{a.requests?.includes(me)?<><p className={styles.hint}>Pedido enviado. Aguardando o líder.</p><button className={styles.quiet} disabled={locked} onClick={()=>void act({type:'alliance_decline',allianceId:a.id})}>Cancelar pedido</button></>:<button disabled={locked||a.members.length>=ALLIANCE_LIMIT} aria-label={`${a.admission==='approval'&&!a.invitations?.includes(me)?'Pedir entrada em':'Participar de'} ${a.name}`} onClick={()=>void act(a.admission==='approval'&&!a.invitations?.includes(me)?{type:'alliance_request',allianceId:a.id}:{type:'alliance_join',allianceId:a.id})}>{a.members.length>=ALLIANCE_LIMIT?'Aliança completa':a.admission==='approval'&&!a.invitations?.includes(me)?'Pedir entrada':'Participar'}<ArrowRight size={15}/></button>}</article>):<p className={styles.empty}>Nenhuma aliança encontrada.</p>}</section>}
   {entry==='create'&&<form id="alliance-create" className={styles.card} onSubmit={async event=>{event.preventDefault();if(await act({type:'alliance_create',name}))setName('');}}><h2>Criar sua aliança</h2><label htmlFor="alliance-name">Nome da sua aliança</label><input id="alliance-name" value={name} onChange={e=>setName(e.target.value)} minLength={3} maxLength={32} required disabled={locked} placeholder="Ex.: Guardiões do Vale" autoComplete="off"/><p className={styles.hint}>De 3 a 32 caracteres · até 5 reinos.</p><button type="submit" disabled={locked||name.trim().length<3}><Plus size={16}/>Criar aliança</button></form>}
  </div>}
 </section>;
}
