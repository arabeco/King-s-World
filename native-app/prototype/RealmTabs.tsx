import "./realm-sidebar.css";
import { useContext } from "react";
import { Castle, Crown } from "lucide-react";
import type { ReignHomePage } from "./ReignHome";
import type { InfluenceArea } from "./campaign";
import { areaLabels, seals } from "./RealmInfluence";
import { RealmStockContext } from "./ResourceMark";
import { FittedLine } from "./FittedLine";

export const areaLink={
  infrastructure:"cities",government:"court",military:"expedition",society:"society",legacy:"council",
} as const satisfies Record<InfluenceArea,ReignHomePage>;
const areas=Object.keys(areaLink) as InfluenceArea[];
export const areaForPage=(page:ReignHomePage)=>areas.find(id=>areaLink[id]===page)??(page==="world"?"infrastructure":undefined);

export function RealmTabs({active,onPage,selected}:{active:ReignHomePage;selected?:InfluenceArea;onPage:(page:ReignHomePage)=>void}){
  const treasury=useContext(RealmStockContext);
  const score=treasury?.influence;
  const current=selected??areaForPage(active);
  return <nav className="realm-tabs" aria-label="Áreas do reino">
    <button type="button" aria-label="Reinado" title="Reinado" aria-current={!current&&active==="today"?"page":undefined} onClick={()=>onPage("today")}>
      <Castle aria-hidden="true"/><FittedLine text="Reinado"/>
    </button>
    {areas.map(id=><button key={id} type="button" data-area={id} title={areaLabels[id]} aria-label={areaLabels[id]}
      aria-description={score&&score.areas[id].score+" de 500 pontos"+(id==="government"&&treasury?.governmentCount?", "+treasury.governmentCount+" avisos":"")} aria-current={current===id?"page":undefined}
      onClick={()=>onPage(areaLink[id])}>
      <span className="area-score"><img src={seals[id]} alt=""/></span>
      <FittedLine text={areaLabels[id]}/>
      {id==="society"&&treasury?.cityRequests&&current!==id&&<span className="request-dot" aria-label="Pedidos das cidades"/>}
      {id==="government"&&!!treasury?.governmentCount&&current!==id&&<b className="council-total">{treasury.governmentCount}</b>}
    </button>)}
    <button type="button" aria-label="Ascensão" title="Ascensão" aria-current={!current&&active==="legacy"?"page":undefined} onClick={()=>onPage("legacy")}>
      <Crown aria-hidden="true"/><FittedLine text="Ascensão"/>
    </button>
  </nav>;
}
