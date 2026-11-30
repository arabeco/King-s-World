export const STARTER_CRESTS=Array.from({length:20},(_,i)=>`empire-crest-${String(i+1).padStart(2,'0')}`);
const extras=['premium-griffin','extra-dragon','premium-phoenix','extra-hippocampus','extra-crowned-serpent','extra-winged-lion'];
const earnedCrests: Record<string,string> = {
  "crest-book-harvest":"/icons/influence-infrastructure.png",
  "crest-rite-warrior":"/icons/action-defend.png",
  "crest-rite-prosperous":"/icons/resource-gold-v1.png",
  "crest-rite-beloved":"/icons/influence-society.png",
};
export function isCrestId(id:unknown):id is string{return typeof id==='string'&&(STARTER_CRESTS.includes(id)||extras.includes(id)||Object.hasOwn(earnedCrests,id));}
export function crestImage(id:unknown){return isCrestId(id)?earnedCrests[id]??`/collection/catalog-v1/${id}-96.png`:null;}
