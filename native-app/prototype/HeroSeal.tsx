import {newResidents} from "./residentCatalog";
import type {Campaign} from "./campaign";
import type {Governor} from "./governance";

const feminine=new Set<Governor>(["mira","elara","talia","rosa","lina","dalia","iris","clara",...Object.entries(newResidents).filter(([,p])=>p.female).map(([id])=>id as Governor)]);
export function personTitle(id:Governor,level=2){
  if(level===1)return "Em formação";
  if(level===0)return feminine.has(id)?"Cidadã":"Cidadão";
  return feminine.has(id)?"Heroína":"Herói";
}
export function officeTitle(id:Governor){
  return feminine.has(id)?"Governadora":"Governador";
}

export function HeroSeal({state,id,full=false}:{state:Campaign;id:Governor;full?:boolean}){
  const hours=Math.floor(state.history.court[id]?.hours??0);
  const tier=hours>=96?3:hours>=24?2:1;
  const rank=personTitle(id);
  const label=rank+" · "+tier+" de 3 estrelas · "+hours+" h de governo";
  return <span className="hero-seal" data-tier={tier} role="img" title={label} aria-label={label}>
    <i aria-hidden="true">{"★".repeat(tier)}</i>
    {full&&<span className="person-title">{rank}</span>}
  </span>;
}
