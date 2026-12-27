import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Map, type LucideIcon } from "lucide-react";
import { ResourceCost } from "./ResourceMark";
import type { Stock } from "./campaign";
import { InfluenceGain,areaLabels,type Projection } from "./RealmInfluence";
import { FittedLine } from "./FittedLine";

export type Panorama=(node:HTMLCanvasElement|null)=>(()=>void)|undefined;
export function CapitalView({panorama}:{panorama:Panorama}){
  const ref=useRef<HTMLCanvasElement>(null);
  useLayoutEffect(()=>panorama(ref.current),[panorama]);
  return <canvas ref={ref} className="capital-panorama" aria-hidden="true"/>;
}

export type RealmChoice={
  label:string;title?:string;note?:ReactNode;cost?:Stock;preview?:Projection;run:()=>void;
  image?:string;icon?:LucideIcon;portrait?:boolean;
};

export function RealmChoices({cards}:{cards:RealmChoice[]}){
  const track=useRef<HTMLDivElement>(null);
  const [edges,setEdges]=useState({start:true,end:false});
  const check=()=>{
    const row=track.current;
    if(row)setEdges({start:row.scrollLeft<=1,end:row.scrollWidth-row.clientWidth-row.scrollLeft<=1});
  };
  useLayoutEffect(()=>{
    const row=track.current!;
    const observer=new ResizeObserver(check);
    observer.observe(row);
    check();
    return ()=>observer.disconnect();
  },[cards.length]);
  const move=(direction:number)=>{
    const row=track.current!;
    const next=row.children[1] as HTMLElement|undefined;
    if(!next)return;
    const stride=next.offsetLeft-(row.firstElementChild as HTMLElement).offsetLeft;
    row.scrollBy({left:direction*stride*Math.max(1,Math.round(row.clientWidth/stride)),
      behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };
  return <section className="realm-choices" aria-label="Ações do reino">
    <button type="button" className="choice-page" aria-label="Ações anteriores" disabled={edges.start} onClick={()=>move(-1)}><ChevronLeft/></button>
    <div ref={track} className="choice-track" onScroll={check}
      onWheel={e=>{if(!e.deltaX&&!e.ctrlKey)e.currentTarget.scrollLeft+=e.deltaY;}}>
      {cards.map(({label,title,note,run,image,icon:Icon,cost,portrait,preview})=>
        <button type="button" className="realm-choice" key={label} onClick={run} aria-label={label}
          aria-description={preview&&(preview.changes.map(c=>areaLabels[c.id]+" +"+c.gain).join(", ")||"Sem influência imediata")}
          data-project={preview?true:undefined}>
          {image?<img data-portrait={portrait||undefined} src={image} alt=""/>:Icon?<Icon aria-hidden="true"/>:<Map aria-hidden="true"/>}
          <span className="choice-copy">
            <strong><FittedLine text={title??label}/></strong>
            {cost&&<ResourceCost cost={cost}/>}
            {(note||preview)&&<span className="choice-detail">
              {typeof note==="string"?<FittedLine text={note}/>:note}
              {preview&&<InfluenceGain preview={preview}/>}
            </span>}
          </span>
          <ChevronRight aria-hidden="true"/>
        </button>)}
    </div>
    <button type="button" className="choice-page" aria-label="Mais ações" disabled={edges.end} onClick={()=>move(1)}><ChevronRight/></button>
  </section>;
}
