"use client";
import type {InfluenceReference} from '@/lib/cozy/influence-reference';
import styles from './cozy-influence-track.module.css';
const number=(value:number)=>Math.round(value).toLocaleString('pt-BR');
export default function CozyInfluenceTrack({ score, onOpen }: { score: number; onOpen: () => void }) {
  const goal = 1500;
  return (
    <button type="button" className={styles.button} data-influence-track
      aria-label={`Glória do Reino. ${number(score)} de influência. Meta do Portal: ${number(goal)}. Ver detalhes.`}
      onClick={onOpen}>
      <span>Glória do Reino</span>
      <span className={styles.track} aria-hidden="true">
        <progress value={Math.max(0, Math.min(goal, score))} max={goal} />
      </span>
      <span className={styles.score} aria-hidden="true">
        <strong>{number(score)}</strong><span> / {number(goal)}</span>
      </span>
    </button>
  );
}
export function InfluenceReferenceDetails({reference}:{reference:InfluenceReference|null}){
 if(!reference)return null;
 return <section className={styles.explanation} aria-label="Referência de evolução">
 <div><span className={styles.swatch} aria-hidden="true"/><strong>Referência do período</strong><b>{number(reference.low)}–{number(reference.high)}</b></div>
 <p>A faixa cinza vem de simulações. Não é uma média dos jogadores nem uma meta: sua evolução pode acontecer em saltos.</p>
 <details><summary>Como é calculada</summary><p>Amostra de {reference.samples} trajetórias de bots, com rotinas diferentes, com e sem aliança. Não inclui disputas entre jogadores. A referência acompanha o tempo da temporada. Ela não altera sua influência, a meta de 1.500 ou suas recompensas.</p></details>
 </section>;
}
