import { useState } from "react";
import { ArrowRight, ChevronRight, Info } from "lucide-react";
import type { ascensionQuote, buildingInfluence, InfluenceArea, realmInfluence } from "./campaign";
import { luxuryLevels } from "./valley";

export const influenceSeal=new URL("./art/interface/influence.svg",import.meta.url).href;
export const peopleSeal=new URL("./art/interface/housing.svg",import.meta.url).href;
export const seals:Record<InfluenceArea,string>={
  infrastructure:new URL("./art/interface/infrastructure.svg",import.meta.url).href,
  government:new URL("./art/interface/government.svg",import.meta.url).href,
  military:new URL("./art/interface/military.svg",import.meta.url).href,
  society:new URL("./art/interface/society.svg",import.meta.url).href,
  legacy:new URL("./art/interface/legacy.svg",import.meta.url).href,
};
export const areaLabels={infrastructure:"Infraestrutura",government:"Governo",military:"Militar",society:"Sociedade",legacy:"Legado"};
export const areaPurpose={
  infrastructure:"Amplie as moradias, ligue cidades e abra mercados e oficinas.",
  government:"Nomeie governadores, desenvolva heróis e construa praças.",
  military:"Fortaleça a defesa com torres e envie expedições pelo quartel.",
  society:"Atraia moradores e melhore a satisfação com serviços variados.",
  legacy:"Erga marcos, exponha descobertas e dedique obras ao reino.",
};
export type Projection=ReturnType<typeof buildingInfluence>;
export function InfluenceGain({preview}:{preview:Projection}){
  if(!preview.changes.length)return <span className="gain-area" role="img" title="Sem influência imediata" aria-label="Sem influência imediata">
    <img src={influenceSeal} alt=""/>+0</span>;
  return <>{preview.changes.map(({id,gain})=>
    <span key={id} className="gain-area" data-area={id} role="img" title={areaLabels[id]+" +"+gain} aria-label={areaLabels[id]+" +"+gain}>
      <img src={seals[id]} alt=""/>+{gain}
    </span>)}</>;
}
const keys=Object.keys(seals) as InfluenceArea[];
type Score=ReturnType<typeof realmInfluence>;
type Ascent=ReturnType<typeof ascensionQuote>;

export function InfluenceBadge({score,ascent,open}:{score:Score;ascent:Ascent;open:()=>void}){
  const max=ascent?.influence?.points??2500;
  const status=ascent?.available?"Ascensão disponível":ascent?luxuryLevels[ascent.target]+" · "+max+" pts":"Limite · 2500 pts";
  return <button type="button" className="stage-influence influence-badge" aria-label="Influência"
    aria-description={score.total+" pontos. "+status+". Ver as cinco áreas."} onClick={open}>
    <img src={influenceSeal} alt=""/>
    <span><span>Influência <strong>{score.total}</strong></span>
      <progress aria-label="Influência atual" value={Math.min(score.total,max)} max={max}/>
      <small>{status}</small>
      {ascent?.influence&&score.total<max&&<span className="power-needed">{max-score.total===1?"Falta 1 ponto":"Faltam "+(max-score.total)+" pontos"}</span>}
    </span>
    <ChevronRight aria-hidden="true"/>
  </button>;
}

export function InfluenceScreen({score,ascent,selected,onSelect,onAscension,action,onAction,preview}:{
  score:Score;ascent:Ascent;selected:InfluenceArea;onSelect:(key:InfluenceArea)=>void;
  preview?:{id:InfluenceArea;gain:number}[];
  onAscension:()=>void;action:string;onAction:()=>void;
}){
  const [tips,setTips]=useState(false);
  const area=score.areas[selected];
  const goal=ascent?.influence;
  const remaining=goal?Math.max(0,goal.points-score.total):0;
  const limit=goal?.points??2500;
  const percentage=Math.min(score.total/limit,1)*100;
  const cityCount=goal&&ascent?Math.min(ascent.qualified,goal.cities):0;
  return <section className="influence-view" aria-label="Influência do reino">
    <div className="influence-total">
      <div className="influence-dial" role="img" aria-label={score.total+" de "+limit+" pontos"}>
        <svg viewBox="0 0 112 112" aria-hidden="true">
          <circle cx="56" cy="56" r="52" pathLength="100"/>
          <circle cx="56" cy="56" r="52" pathLength="100" strokeDasharray={percentage+" 100"}/>
        </svg>
        <img src={influenceSeal} alt=""/>
      </div>
      <div className="influence-target">
        <strong>{score.total}<small> / {limit}</small></strong>
        <span>{ascent&&goal?(remaining?("Faltam "+remaining+(remaining===1?" ponto":" pontos")):"Meta atingida"):"Influência total"}</span>
        <button type="button" onClick={onAscension}>
          <span>{ascent?luxuryLevels[ascent.target]:"Legado imperial"}
            {goal&&<small>{cityCount}/{goal.cities} {goal.cities===1?"cidade apta":"cidades aptas"}</small>}
          </span><ChevronRight aria-hidden="true"/>
        </button>
      </div>
    </div>
    <div className="influence-index" role="group" aria-label="Áreas de influência">
      {keys.map(id=>{
        const stat=score.areas[id];
        return <button key={id} data-area={id} type="button" aria-label={stat.name} aria-description={stat.score+" de 500 pontos"}
          aria-pressed={id===selected} onClick={()=>{onSelect(id);setTips(false);}}>
          <img src={seals[id]} alt=""/>
          <span>{stat.name}</span><strong>{stat.score}
            {preview?.filter(item=>item.id===id).map(item=><em key={id}> +{item.gain}</em>)}
          </strong>
          <progress aria-label={stat.name} max={500} value={stat.score}/>
        </button>;
      })}
    </div>
    <article key={selected} className="influence-detail">
      <header><h3>{area.name} <small>{area.score}/500</small></h3>
        <button type="button" aria-expanded={tips} onClick={()=>setTips(!tips)}>
          <Info aria-hidden="true"/>{tips?"Ver pontos":"Como ganhar pontos"}
        </button>
      </header>
      {tips?<p>{area.tip}</p>:<ul>{area.contributions.map(item=>
        <li key={item.label}>{item.label} <b>+{item.value}</b></li>)}</ul>}
      <div className="stage-actions">
        <button type="button" className="stage-primary" onClick={onAction}>{action}<ArrowRight aria-hidden="true"/></button>
      </div>
    </article>
  </section>;
}
