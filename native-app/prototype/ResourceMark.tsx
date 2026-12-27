import {RealmClock} from "./RealmClock";
import type {Campaign} from "./campaign";
import { createContext, useContext, useState } from "react";
import { costLabel, resources, type cityNetwork, type realmInfluence, type Resource, type Stock } from "./campaign";
import { influenceSeal, peopleSeal } from "./RealmInfluence";

const marks={
  food:new URL("./art/interface/food.webp",import.meta.url).href,
  materials:new URL("./art/interface/materials.svg",import.meta.url).href,
  gold:new URL("./art/interface/gold.webp",import.meta.url).href,
};

export function ResourceMark({resource}:{resource:Resource}) {
  return <img className="reign-resource-mark" src={marks[resource]} width={32} height={32} alt=""/>;
}

type Treasury={
  clock?:Campaign;onAdvance?:()=>void;
  governmentCount?:number;
  cityRequests?:boolean;
  stock:Stock; influence:ReturnType<typeof realmInfluence>; cities:ReturnType<typeof cityNetwork>["cities"];
  onHousing:()=>void; onInfluence:()=>void;
};
export const RealmStockContext=createContext<Treasury|undefined>(undefined);
const ids=Object.keys(resources) as Resource[];

export function RealmStock({onHousing,onInfluence,onTreasury}:Partial<Pick<Treasury,"onHousing"|"onInfluence">>&{onTreasury?:()=>void}){
  const realm=useContext(RealmStockContext);
  const [labels,setLabels]=useState(false);
  if(!realm)return null;
  const {stock,cities,influence:{total:influence}}=realm;
  let residents=0,capacity=0,vacancies=0;
  for(const {status} of cities){
    const people=Math.floor(status.population);
    residents+=people;
    capacity+=status.capacity;
    vacancies+=Math.max(0,status.capacity-people);
  }
  const free=vacancies===1?"1 vaga livre":vacancies+" vagas livres";
  const amount=(id:Resource)=>Math.floor(stock[id]+1e-6).toLocaleString("pt-BR");
  return <div className="realm-stock">
    <button type="button" aria-label={onTreasury?"Abrir tesouro do império":"Recursos do reino"}
      aria-description={ids.map(id=>resources[id]+" "+amount(id)).join(", ")}
      aria-expanded={onTreasury?undefined:labels} onBlur={()=>setLabels(false)} onClick={onTreasury??(()=>setLabels(!labels))}>
      {ids.map(id=><span key={id} data-stock={id} title={resources[id]}>
        <ResourceMark resource={id}/><b>{amount(id)}</b>
      </span>)}
      {labels&&<span className="stock-key">{ids.map(id=><span key={id}><ResourceMark resource={id}/>{resources[id]} <b>{amount(id)}</b></span>)}</span>}
    </button>
    <button type="button" className="housing-link" aria-label="Moradia do reino" title="Moradia do reino"
      aria-description={residents+" moradores para "+capacity+" vagas. "+free} onClick={onHousing??realm.onHousing}>
      <img src={peopleSeal} alt=""/><strong>{cities.length===1?residents+"/"+capacity:residents}</strong>
    </button>
    <button type="button" className="influence-link" aria-label="Ver influência do reino" title="Influência do reino"
      aria-description={influence+" pontos. Ver as cinco áreas."} onClick={onInfluence??realm.onInfluence}>
      <img src={influenceSeal} alt=""/><strong>{influence}</strong>
    </button>
    {realm.clock&&<RealmClock state={realm.clock} advance={realm.onAdvance}/>}
  </div>;
}

export function ResourceCost({cost,stock,materialRebate}:{cost:Stock;stock?:Stock;materialRebate?:number}){
  const label=costLabel(cost)+(materialRebate?" · "+materialRebate+"% de desconto em materiais":"");
  return <span className="realm-cost" role="img" aria-label={label} title={label}>
    {ids.filter(id=>cost[id]>0).map(id=><span key={id} data-short={stock&&stock[id]+1e-7<cost[id]||undefined}>
      <ResourceMark resource={id}/>{cost[id]}
      {id==="materials"&&!!materialRebate&&<span className="town-rebate">−{materialRebate}%</span>}
    </span>)}
    {!ids.some(id=>cost[id]>0)&&"Grátis"}
  </span>;
}

