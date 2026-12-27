import type {Campaign} from "./campaign";
export function realmTime(state:Campaign,now=Date.now()){
  if(state.turnBased){
    const minutes=Math.floor(state.simulatedHours*60+1e-6);
    return {day:1+Math.floor(minutes/1440),time:String(Math.floor(minutes/60)%24).padStart(2,"0")+":"+String(minutes%60).padStart(2,"0")};
  }
  const origin=state.startedAt??state.settledAt-state.simulatedHours*3600000;
  const date=new Date(now),start=new Date(origin);
  const calendar=(d:Date)=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  return {day:Math.max(1,1+calendar(date)-calendar(start)),time:date.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",hour12:false})};
}
