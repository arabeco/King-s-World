import type {Campaign} from "./campaign";
import type {Governor} from "./governance";

export const initialMorale=50;
export const reliable=70;
export const clampMorale=(value:number)=>Math.min(100,Math.max(0,Math.round(value)));
export function trust(value:number){
  if(value>=100)return "Confiança excepcional";
  if(value>=90)return "Lealdade comprovada";
  if(value>=reliable)return "Confiável";
  if(value>=initialMorale)return "Confiança inicial";
  if(value>0)return "Com reservas";
  return "Incompatível com a mesa";
}

export function bondOf(state:Pick<Campaign,"bonds"|"bondScale">,id:Governor,fallback=initialMorale){
  const value=state.bonds?.[id];
  if(typeof value!=="number"||!Number.isInteger(value))return fallback;
  if(state.bondScale===100)return value>=0&&value<=100?value:fallback;
  return Math.abs(value)<=3?initialMorale+10*value:fallback;
}
