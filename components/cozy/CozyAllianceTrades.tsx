"use client";

import {useId,useState} from "react";
import {ArrowLeftRight} from "lucide-react";
import {ALLIANCE_GIFT_PACKS,ALLIANCE_GIFT_RESOURCES} from "@/lib/cozy/alliance-gifts";
import {requestedTradeResource} from "@/lib/cozy/alliance-trades";
import type {CozyGiftResource} from "@/lib/cozy/types";
import {CrownButton,crownNumber,crownRemaining,type CrownPanelProps} from "./CozyCrownUI";
import CozySymbol from "./CozySymbol";
import CozyArt from "./CozyArt";
import styles from "./cozy-alliance.module.css";
import craft from "./cozy-craft.module.css";

function TradeAmount({resource, amount, incoming}: {resource:CozyGiftResource;amount:number;incoming:boolean}) {
  const count=crownNumber(amount);
  return <span className={styles.tradeAmount} role="group"
    aria-label={`Você ${incoming?"recebe":"entrega"} ${count} ${ALLIANCE_GIFT_RESOURCES[resource]}`}>
    <small>{incoming?"Recebe":"Entrega"}</small>
    <span>
      {resource==="materials" ? <CozyArt src="/icons/upgrade-materials.svg" size={22}/> : <CozySymbol name={resource} size={22}/>}
      <strong>{count}</strong>
    </span>
  </span>;
}

export default function CozyAllianceTrades({data,act,locked,now}:CrownPanelProps) {
  const id=useId();
  const [editing,setEditing]=useState(false);
  const [recipientId,setRecipientId]=useState("");
  const [offer,setOffer]=useState<CozyGiftResource>("materials");
  const [offerAmount,setOfferAmount]=useState<number>(ALLIANCE_GIFT_PACKS[0]);
  const [requestAmount,setRequestAmount]=useState<number>(ALLIANCE_GIFT_PACKS[0]);
  const {state,allianceGifts}=data;
  if(!allianceGifts||data.world.combatMode==="competitive")return null;

  const name=(playerId:string)=>data.players.find(player=>player.playerId===playerId)?.playerName??"Aliado";
  const trades=(data.allianceTrades??[]).filter(trade=>trade.expiresAt>now);
  const hasOutgoing=trades.some(trade=>trade.senderId===state.playerId);
  const target=allianceGifts.recipients.find(recipient=>recipient.playerId===recipientId);
  const canSend=target&&!locked&&state.resources[offer]>=offerAmount;
  const amountOptions=ALLIANCE_GIFT_PACKS.map(amount=><option key={amount} value={amount}>{amount}</option>);

  return <section aria-labelledby={id} className={`${styles.card} ${styles.gifts}`}>
    <header className={styles.row}><ArrowLeftRight size={22} aria-hidden="true"/><h2 id={id}>Trocas</h2></header>
    {trades.map(trade=>{
      const incoming=trade.recipientId===state.playerId;
      const requested=requestedTradeResource(trade.offer);
      const affordable=state.resources[requested]>=trade.requestAmount;
      return <article key={trade.id} className={styles.giftForm} aria-label={`Troca com ${name(incoming?trade.senderId:trade.recipientId)}`}>
        <strong>{incoming?"Proposta de":"Aguardando"} {name(incoming?trade.senderId:trade.recipientId)}</strong>
        <div className={styles.tradeFlow}>
          <TradeAmount incoming={false} resource={incoming?requested:trade.offer} amount={incoming?trade.requestAmount:trade.offerAmount}/>
          <ArrowLeftRight size={16} aria-hidden="true"/>
          <TradeAmount incoming resource={incoming?trade.offer:requested} amount={incoming?trade.offerAmount:trade.requestAmount}/>
        </div>
        <small>Expira em {crownRemaining(trade.expiresAt,now)}</small>
        {incoming&&!affordable&&<small>Seu saldo de {ALLIANCE_GIFT_RESOURCES[requested]} é insuficiente.</small>}
        <div className={styles.giftOptions}>
          {incoming&&<CrownButton className={`${craft.action} ${styles.tradeAccept}`} disabled={locked||!affordable} onClick={()=>void act({type:"alliance_trade_respond",tradeId:trade.id,accept:true})}>Aceitar troca</CrownButton>}
          <button type="button" className={styles.quiet} disabled={locked} onClick={()=>void act({type:"alliance_trade_respond",tradeId:trade.id,accept:false})}>
            {incoming?"Recusar":"Cancelar proposta"}
          </button>
        </div>
      </article>;
    })}
    {!hasOutgoing&&allianceGifts.recipients.length>0&&<button type="button" className={styles.quiet}
      disabled={locked} aria-expanded={editing} onClick={()=>setEditing(value=>!value)}>
      {editing?"Fechar proposta":"Propor troca"}
    </button>}
    {!hasOutgoing&&editing&&<form className={styles.giftForm} onSubmit={async event=>{
      event.preventDefault();
      if(!canSend)return;
      if(await act({type:"alliance_trade_offer",allianceId:allianceGifts.allianceId,
        recipientId,offer,offerAmount,requestAmount})){
        setEditing(false);
        setRecipientId("");
      }
    }}>
      <label htmlFor={`${id}-ally`}>Aliado</label>
      <select id={`${id}-ally`} value={target?recipientId:""} disabled={locked} onChange={event=>setRecipientId(event.target.value)}>
        <option value="" disabled>Escolha um aliado</option>
        {allianceGifts.recipients.map(ally=><option key={ally.playerId} value={ally.playerId}>{name(ally.playerId)}</option>)}
      </select>
      <label htmlFor={`${id}-offer`}>Você oferece</label>
      <select id={`${id}-offer`} value={offer} disabled={locked} onChange={event=>setOffer(event.target.value as CozyGiftResource)}>
        <option value="materials">Materiais</option><option value="supplies">Suprimentos</option>
      </select>
      <label htmlFor={`${id}-offer-amount`}>Quantidade oferecida</label>
      <select id={`${id}-offer-amount`} value={offerAmount} disabled={locked} onChange={event=>setOfferAmount(Number(event.target.value))}>{amountOptions}</select>
      <label htmlFor={`${id}-request-amount`}>Quantidade pedida em {ALLIANCE_GIFT_RESOURCES[requestedTradeResource(offer)]}</label>
      <select id={`${id}-request-amount`} value={requestAmount} disabled={locked} onChange={event=>setRequestAmount(Number(event.target.value))}>{amountOptions}</select>
      {state.resources[offer]<offerAmount&&<small>Saldo insuficiente para essa proposta.</small>}
      <small>Os recursos mudam de tesouro só quando o aliado aceita. A proposta vale por 24 horas.</small>
      <CrownButton type="submit" className={`${styles.giftPrimary} ${craft.action}`} disabled={!canSend}>Enviar proposta</CrownButton>
    </form>}
    {allianceGifts.recipients.length===0&&<p className={styles.hint}>As trocas abrem quando outro aliado tiver um reino ativo.</p>}
  </section>;
}
