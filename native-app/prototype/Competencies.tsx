import type {Governor} from "./governance";
import {affinity,competency,skills} from "./cityAffinity";
import {townTypes,type Specialty} from "./cityType";
import {Wheat,HandCoins,Hammer,Heart,Swords} from "lucide-react";
const symbols={supply:Wheat,trade:HandCoins,balanced:Hammer,welfare:Heart,command:Swords};
export function Competencies({id,level=2,icons=false,type}:{id:Governor;level?:number;icons?:boolean;type?:Specialty}){
  const match=type&&affinity(type,id);
  return <div className="competencies" aria-label="Competências">
    {Object.entries(skills).map(([skill,title])=>{
      const Icon=symbols[skill as keyof typeof symbols];
      const score=competency(id,skill as keyof typeof skills,level);
      return <span key={skill} data-match={skill===match?.skill||undefined}><small>{icons&&<Icon aria-hidden="true"/>}{title}</small>
        <meter aria-label={title} min={0} max={5} value={score}/><b>{score}/5</b>
      </span>;
    })}
    {type&&match&&<div className="affinity-mark"><img alt="" src={townTypes[type].icon}/>
      <div><small>{townTypes[type].name}</small><b>{match.label}</b></div></div>}
  </div>;
}
