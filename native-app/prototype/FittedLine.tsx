import { useLayoutEffect, useRef } from "react";

// Fit the actual font and available width, including late font loads and translated labels.
export function FittedLine({text}:{text:string}){
  const ref=useRef<HTMLSpanElement>(null);
  useLayoutEffect(()=>{
    const box=ref.current!,line=box.firstElementChild as HTMLElement;
    const resize=()=>{
      const width=box.clientWidth;
      if(!width)return;
      line.style.fontSize="";
      const needed=line.getBoundingClientRect().width;
      if(needed>width)line.style.fontSize=(Math.floor(1000*(width-1)/needed)/10)+"%";
    };
    const observer=new ResizeObserver(resize);
    observer.observe(box);
    document.fonts.addEventListener("loadingdone",resize);
    resize();
    return ()=>{observer.disconnect();document.fonts.removeEventListener("loadingdone",resize);};
  },[text]);
  return <span ref={ref} className="fitted-line"><span>{text}</span></span>;
}
