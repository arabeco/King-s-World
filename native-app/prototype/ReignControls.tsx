import { useState, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { Minus, Plus } from "lucide-react";

type Choice<T extends string> = {value:T; label:string; preview?:ReactNode};
const touchControls=()=>Capacitor.isNativePlatform()||window.matchMedia("(pointer: coarse)").matches;

export function ReignChoice<T extends string>({label,value,choices,onChange}:{
  label:string;value:T;choices:readonly Choice<NoInfer<T>>[];onChange:(value:NoInfer<T>)=>void;
}) {
  if(!touchControls())return <label>{label}<select value={value}
    onChange={event=>onChange(event.target.value as T)}>
    {choices.map(choice=><option key={choice.value} value={choice.value}>{choice.label}</option>)}
  </select></label>;
  return <fieldset className="reign-touch-choice">
    <legend>{label}</legend>
    <div>{choices.map(choice=><button key={choice.value} type="button" aria-pressed={choice.value===value}
      onClick={()=>onChange(choice.value)}>{choice.preview}<span>{choice.label}</span></button>)}</div>
  </fieldset>;
}

export function ReignQuantity({label,max,value,onChange}:{label:string;max:number;value:string;onChange:(value:string)=>void}) {
  const [step,setStep]=useState(1);
  if(!touchControls())return <label>{label}<input type="number" min={1} max={max} required
    value={value} onChange={event=>onChange(event.target.value)}/></label>;
  const amount=Number(value)||1;
  const increment=Math.min(step,10**Math.floor(Math.log10(max)));
  const format=(number:number)=>number.toLocaleString("pt-BR");
  return <fieldset className="reign-touch-quantity">
    <legend>{label}</legend>
    <div>
      <button type="button" aria-label={"Diminuir "+label.toLowerCase()+" em "+format(increment)} disabled={amount<=1}
        onClick={()=>onChange(String(Math.max(1,amount-increment)))}><Minus aria-hidden="true"/></button>
      <output>{format(amount)}</output>
      <button type="button" aria-label={"Aumentar "+label.toLowerCase()+" em "+format(increment)} disabled={amount>=max}
        onClick={()=>onChange(String(Math.min(max,amount+increment)))}><Plus aria-hidden="true"/></button>
      {max>=10&&<button type="button" className="reign-quantity-step" aria-label={"Alterar passo de "+label.toLowerCase()+", atual "+format(increment)}
        onClick={()=>setStep(increment*10<=max?increment*10:1)}>×{format(increment)}</button>}
    </div>
  </fieldset>;
}
