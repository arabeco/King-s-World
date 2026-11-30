import type { CozyDecree, CozyState } from "./types";

export function counselorRelationship(state:CozyState,id:string) {
  const recent=state.decisionInbox?.affinity[id]??[];
  if(recent.length===3&&recent.every(agreement=>!agreement))return "Em tensão";
  if(recent.filter(Boolean).length>=2)return "Boa relação";
  return "Em diálogo";
}

export function suggestedCouncilOption(decree:CozyDecree) {
  const prefersCare=decree.counselorId==="helena"||decree.counselorId==="ines";
  return decree.options.find(option=>option.id===(prefersCare?"care":"invest"))?.id;
}
