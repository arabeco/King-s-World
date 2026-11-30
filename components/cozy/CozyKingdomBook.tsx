"use client";

import { useState } from "react";
import { Check, Circle, Gift } from "lucide-react";
import { HERO_ROLES } from "@/lib/cozy/catalog";
import { BOOK_CHAPTER_REWARDS } from "@/lib/cozy/kingdom-book";
import type { CozyHeroRole } from "@/lib/cozy/types";
import { CrownButton, type CrownPanelProps } from "./CozyCrownUI";
import CozyArt from "./CozyArt";
import styles from "./cozy-achievements.module.css";

export default function CozyKingdomBook({ data, act, locked }: CrownPanelProps) {
  const [role, setRole] = useState<CozyHeroRole>("engineer");
  const chapters = data.computed.kingdomBook;
  if (!chapters) return null;

  const current = chapters.find(chapter=>chapter.goals.some(goal=>!goal.complete)) ?? chapters.at(-1);
  const claimed = data.state.kingdomBook?.founderRewardClaimed;
  const hasRoom = data.state.heroes.length < 10;
  return (
    <section className={styles.kingdomBook} aria-label="Capítulos do Livro do Reino">
      {chapters.map((chapter, index) => {
        const done = chapter.goals.filter(goal=>goal.complete).length;
        const titleChapter=chapter.id==="growth"||chapter.id==="glory"?chapter.id:null;
        const chapterClaimed=titleChapter&&data.state.kingdomBook?.chaptersClaimed?.[titleChapter];
        return (
          <details className={styles.bookChapter} open={chapter.id===current?.id ||
            (chapter.id==="foundation" && !claimed && done===chapter.goals.length)} key={chapter.id}>
            <summary>
              <strong>{index+1} · {chapter.name}</strong>
              <span>{done}/{chapter.goals.length}</span>
            </summary>
            <ul>
              {chapter.goals.map(goal=><li key={goal.id} data-complete={goal.complete||undefined}>
                {goal.complete?<Check size={16} aria-label="Concluída"/>:<Circle size={16} aria-hidden="true"/>}
                <span>{goal.label}</span>
                {goal.target>1 && <span>{goal.progress.toLocaleString("pt-BR")}/{goal.target.toLocaleString("pt-BR")}</span>}
                {goal.claimed ? <small className={styles.bookGoalReward}>Recebido</small> :
                  goal.complete&&!data.computed.readOnly ? <div className={styles.bookGoalReward}>
                    <CrownButton disabled={locked} aria-label={`Receber prêmio da meta: ${goal.label}`}
                      aria-description={`${goal.materials} materiais`}
                      onClick={()=>void act({type:"book_goal_reward",goalId:goal.id})}>
                      Receber <CozyArt src="/icons/upgrade-materials.svg" size={19}/> +{goal.materials}
                    </CrownButton>
                  </div> : !goal.complete&&!data.computed.readOnly
                    ? <small className={styles.bookGoalReward}>
                      <CozyArt src="/icons/upgrade-materials.svg" size={16}/><span className="sr-only">Materiais</span><strong>+{goal.materials}</strong>
                    </small> : null}
              </li>)}
            </ul>
            {chapter.id==="foundation"&&<div className={styles.bookReward}>
              <strong><Gift size={16} aria-hidden="true"/> {claimed?"Herói recebido":"Herói para a próxima cidade"}</strong>
              {!claimed && done===chapter.goals.length && !data.computed.readOnly &&
                <form onSubmit={event=>{event.preventDefault();void act({type:"book_founder_reward",role});}}>
                  <label>Escolher herói<select value={role} onChange={event=>setRole(event.target.value as CozyHeroRole)}>
                    {HERO_ROLES.map(hero=><option key={hero.id} value={hero.id}>{hero.name}</option>)}
                  </select></label>
                  <CrownButton type="submit" disabled={locked||!hasRoom}>Receber herói</CrownButton>
                  {!hasRoom&&<small>As dez vagas de herói estão ocupadas.</small>}
                </form>}
            </div>}
            {titleChapter&&<div className={styles.bookReward}>
              <strong><Gift size={16} aria-hidden="true"/> {titleChapter==="growth"?"Brasão da Colheita":"Título Guardião do Reino"}</strong>
              <p>{chapterClaimed?"Prêmio recebido":`Até ${BOOK_CHAPTER_REWARDS[titleChapter]} de Legado`}</p>
              {!chapterClaimed&&done===chapter.goals.length&&!data.computed.readOnly&&
                <CrownButton disabled={locked} onClick={()=>void act({type:"book_chapter_reward",chapter:titleChapter})}>
                  Receber prêmio de {chapter.name}
                </CrownButton>}
            </div>}
            {chapter.id==="exodus"&&<div className={styles.bookReward}>
              <strong><Gift size={16} aria-hidden="true"/> Selo de Vitória</strong>
              <p>{data.state.portalCrossedAt!==null||data.state.ascension
                ? "Selo registrado na travessia."
                : "Receba o selo ao concluir a travessia."}</p>
            </div>}
          </details>
        );
      })}
    </section>
  );
}
