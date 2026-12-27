import {Handshake} from "lucide-react";
import {trust,clampMorale,initialMorale} from "./morale";
import "./morale.css";

export function MoraleBar({value,compact=false}:{value:number;compact?:boolean}){
  const score=clampMorale(value);
  const label=trust(score);
  return <span className="morale-bar" data-compact={compact||undefined} data-tone={Math.sign(score-initialMorale)}
    role="meter" aria-label="Moral" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}
    aria-valuetext={label+", "+score+" de 100"} title={"Moral · "+label}>
    <Handshake aria-hidden="true"/>
    <i aria-hidden="true"><b style={{width:score+"%"}}/></i>
  </span>;
}
