"use client";

import { ArrowRight } from "lucide-react";
import { portalRiteChoices, PORTAL_RITES } from "@/lib/cozy/portal-rites";
import CozyArt from "./CozyArt";
import { CrownButton, crownRemaining, type CrownPanelProps } from "./CozyCrownUI";
import styles from "./cozy-achievements.module.css";

export default function CozyPortalRite({ data, act, locked, now, onPortal }: CrownPanelProps & {onPortal:()=>void}) {
  const {state,computed}=data, rite=state.portalRite;
  if(!rite||state.portalCrossedAt!==null)return null;
  const definition=PORTAL_RITES[rite.path];
  const latest=state.reports.find(report=>report.portalRite?.attempt===rite.attempt&&report.portalRite.path===rite.path);
  const stage=definition.stages[rite.step];
  const choices=rite.status==="ready" ? portalRiteChoices(state,rite.path,rite.step,computed.armyPower,now,computed.dayMs,computed.endsAt) : [];
  return (
    <section className={styles.riteCard} aria-label="Etapa do rito da Travessia">
      <header>
        <CozyArt src={definition.art} size={36}/>
        <div>
          <small>{definition.name} · {Math.min(rite.step+1,definition.stages.length)}/{definition.stages.length}</small>
          <h3>{rite.status==="complete"?"Rito concluído":rite.status==="failed"?"Tentativa encerrada":stage[0]}</h3>
        </div>
      </header>
      {latest&&<blockquote>
        <p>{latest.body}</p>
        {latest.decisionAuthor&&latest.decisionAuthor.kind!=="counselor"&&<cite>{latest.decisionAuthor.name}</cite>}
      </blockquote>}
      {rite.status==="waiting"&&<p>Relato em {crownRemaining(rite.readyAt,now)}.</p>}
      {rite.status==="ready"&&<>
        <p>{stage[1]}</p>
        <div className={styles.riteChoices}>
          {choices.map(choice=><button type="button" key={choice.id} disabled={locked||!choice.fits}
            onClick={()=>void act({type:"portal_rite_choose",attempt:rite.attempt,step:rite.step,choice:choice.id})}>
            <strong>{choice.label}</strong>
            <small>{choice.fits?`${choice.successPercent}% de sucesso · ${choice.days===1?"1 dia":"meio dia"} de jogo`:"Prazo insuficiente"}</small>
          </button>)}
        </div>
      </>}
      <CrownButton quiet onClick={onPortal}>Ver Portal <ArrowRight size={15}/></CrownButton>
    </section>
  );
}
