import type {Campaign,DecisionKind} from "./campaign";
import {personIds,villagers,type Person} from "./villagers";
import {homeOf} from "./residentLife";
import type {City} from "./cities";
import {taleFor} from "./cityAffinity";

export function requestContact(state:Campaign,city:string,kind:DecisionKind,governor?:string):Person|undefined{
  const tale=taleFor(kind);
  if(!tale)return;
  const homes=[{id:"capital"},...state.foundations.map(f=>({id:"cidade-"+f.x+"-"+f.y}))] as City[];
  const locals=personIds.filter(id=>id!==governor&&homeOf(state,id,homes)===city);
  return locals.find(id=>villagers[id].focus===tale.skill)??locals[0];
}
