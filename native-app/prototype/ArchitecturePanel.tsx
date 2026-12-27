import { type City } from "./cities";
import { defaultLuxury, type Architecture } from "./architecture";
import { costLabel } from "./campaign";
import { neighborhoodLandmarkId, urbanInvestments, type UrbanInvestment, type quoteUrbanInvestment } from "./urbanInvestment";
import { luxuryLevels, name, type Luxury, type Piece } from "./valley";
import { ChevronLeft, ChevronRight, Hammer, MapPin, X } from "lucide-react";
import { useState } from "react";

export function ArchitecturePanel({ architecture, city, places, onCity, onPreference, rank, onClose, investments, onReview, onInvest, onClearPreview, onLandmark }: {
  architecture: Architecture;
  city: City;
  places: City[];
  rank?: Luxury;
  onCity: (city: City) => void;
  onPreference: (luxury: Luxury) => void;
  onClose?:()=>void;
  investments?:Record<UrbanInvestment,ReturnType<typeof quoteUrbanInvestment>>;
  onReview?:(anchor:Piece,id:UrbanInvestment)=>void;
  onInvest?:(id:UrbanInvestment)=>void;
  onClearPreview?:()=>void;
  onLandmark?:(id:UrbanInvestment,landmark:string)=>void;
}) {
  const [project,setProject]=useState<UrbanInvestment>("civic");
  const order=Object.keys(luxuryLevels);
  const preferred = architecture.preferences[city.id] ?? defaultLuxury;
  const proposal=investments?.[project];
  const landmark=proposal?.anchor;
  const markers=proposal?.markers??[];
  const markerIndex=landmark?markers.findIndex(marker=>marker.id===neighborhoodLandmarkId(landmark)):-1;
  return <section className="valley-object valley-architecture" aria-label="Arquitetura do império">
    <div className="reign-panel-header"><h2>Arquitetura</h2>{onClose&&<button type="button"
      aria-label="Fechar arquitetura" onClick={onClose}><X/></button>}</div>
    <div className="valley-actions" aria-label="Cidade da arquitetura">
      {places.map(place=><button type="button" key={place.id} aria-pressed={place.id===city.id}
        onClick={()=>onCity(place)}>{place.name}</button>)}
    </div>
    <fieldset className="valley-stages">
      <legend>Luxo das novas obras</legend>
      <div className="valley-actions">{(Object.entries(luxuryLevels) as [Luxury,string][]).map(([id,label])=>
        <button type="button" key={id} aria-pressed={preferred===id} disabled={rank!==undefined&&order.indexOf(id)>order.indexOf(rank)}
          onClick={()=>onPreference(id)}>{label}</button>)}</div>
    </fieldset>
    <p>Preferência aplicada a novas casas rurais e prefeituras.</p>
    {proposal&&<section className="reign-urban-investments" aria-label="Obras de bairro">
      <h3><Hammer aria-hidden="true"/>Obras de bairro</h3>
      <div className="valley-actions" role="group" aria-label="Escolher conjunto arquitetônico">
        {(Object.entries(urbanInvestments) as [UrbanInvestment,(typeof urbanInvestments)[UrbanInvestment]][]).map(([id,plan])=>
          <button type="button" key={id} aria-pressed={project===id} onClick={()=>{setProject(id);onClearPreview?.();}}>{plan.name}</button>)}
      </div>
      {landmark&&markers.length>1&&<div className="reign-neighborhood-landmarks" role="group" aria-label="Marco do bairro">
        <button type="button" aria-label="Marco anterior" disabled={markerIndex<=0}
          onClick={()=>onLandmark?.(project,markers[markerIndex-1].id)}><ChevronLeft aria-hidden="true"/></button>
        <span aria-live="polite">{name[landmark.kind]} · {markerIndex+1} de {markers.length}</span>
        <button type="button" aria-label="Próximo marco" disabled={markerIndex>=markers.length-1}
          onClick={()=>onLandmark?.(project,markers[markerIndex+1].id)}><ChevronRight aria-hidden="true"/></button>
      </div>}
      {proposal.targets.length>0?<p>{proposal.targets.length} {proposal.targets.length===1?"peça":"peças"} em volta do marco · {costLabel(proposal.cost)}</p>:
        <p>{landmark?"O entorno deste marco já tem acabamento Imperial.":"Construa um marco para reunir as peças do bairro. "+urbanInvestments[project].landmark+"."}</p>}
      {!proposal.reachable&&proposal.targets.length>0&&<p>O tesouro ainda não cobre o conjunto todo. Peças individuais podem ser refinadas no mapa.</p>}
      <div className="valley-actions">
        {landmark&&<button type="button" onClick={()=>onReview?.(landmark,project)}><MapPin aria-hidden="true"/>Ver no mapa</button>}
        <button className="reign-primary" type="button" disabled={!proposal.reachable} onClick={()=>onInvest?.(project)}>Aplicar acabamento Imperial</button>
      </div>
    </section>}
  </section>;
}
