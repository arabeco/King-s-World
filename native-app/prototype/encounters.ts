import {newResidents} from "./residentCatalog";
import {personIds,villagers,type Person} from "./villagers";
import type {Campaign} from "./campaign";
import type {City} from "./cities";
import type {Specialty} from "./cityType";
import type {Kind} from "./valley";

// IDs carry bonds and training. Only the cast and the circumstances of meeting change.
const women=["Alba","Amélia","Bia","Celina","Cora","Dália","Dora","Ema","Flora","Inês","Íris","Joana","Lia","Lina","Luísa","Marina","Nara","Olívia","Rosa","Sofia","Teresa","Violeta","Yara","Clara","Aurora","Beatriz","Cecília","Elisa","Helena","Isabel","Laura","Marta","Paula","Rita","Sara","Vitória"];
const men=["Afonso","Artur","Álvaro","Caio","Dário","Dinis","Elias","Félix","Gael","Hugo","Ivo","Jaime","Leandro","Martim","Nuno","Otávio","Paulo","Raul","Rui","Simão","Teo","Vicente","Adriano","Bernardo","Bruno","Daniel","Eduardo","Gabriel","Joaquim","Leonardo","Miguel","Pedro","Rafael","Samuel"];
const surnames=["Vale","Prado","Rios","Fontes","Matos","Neves","Campos","Pereira","Teixeira","Ribeiro","Moura","Faria"];
const namePool=(base:string[])=>[...base,...base.flatMap(name=>surnames.map(surname=>name+" "+surname))];
const femaleNames=namePool(women),maleNames=namePool(men);
const roles:Local[]=personIds.filter(id=>id!=="lina"&&id!=="dalia");
type Local=Exclude<Person,"lina"|"dalia">;
const preference:Record<Specialty,Local[]>={
  celeiro:["iris","rosa","nuno"],metropole:["dario","rosa","clara"],
  posto_avancado:["clara","raul"],bastiao:["nuno","raul"],
};
const works:Record<Local,Kind[]>={
  rosa:["mill","granary"],iris:["crop","orchard"],nuno:["mill","forge"],
  ...Object.fromEntries(Object.entries(newResidents).map(([id,p])=>[id,p.focus==="supply"?["crop","mill"]:p.focus==="balanced"?["forge","house"]:p.focus==="welfare"?["garden","library"]:["market","stall"]])) as Record<keyof typeof newResidents,Kind[]>,
  clara:["library","infirmary"],raul:["market","stall"],dario:["market","guildhall"],
};
const stories={
  native:"Já vivia aqui quando a Coroa chegou.",
  settlers:"Veio com as primeiras famílias.",
  proposal:"Vocês se conheceram ao atender um pedido da cidade.",
  work:"Vocês se conheceram durante uma obra.",
  expedition:"Veio com a expedição de volta ao vale.",
  road:"Chegou com uma caravana pela estrada.",
};
type Meeting={city:City["id"];at:number;reason:keyof typeof stories};
export type Cast={seed:number;names:Record<Person,string>;meetings:Partial<Record<Local,Meeting>>};
type Run={cast?:Cast};

export function encounterRoll(seed:number,key:string){
  let n=seed|0;
  for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
export function newCast(now:number,slot=0):Cast{
  const seed=(Math.floor(now)^Math.imul(slot,0x9e3779b1))>>>0;
  const girls=femaleNames.slice(),boys=maleNames.slice();
  const names={} as Cast["names"];
  for(const id of personIds){
    const pool=(["dario","raul","nuno"].includes(id)|| (id in newResidents&&!newResidents[id as keyof typeof newResidents].female))?boys:girls;
    names[id]=pool.splice(Math.floor(encounterRoll(seed,id)*pool.length),1)[0];
  }
  const pick=(ids:Local[],key:string)=>ids[Math.floor(encounterRoll(seed,key)*ids.length)];
  const food=pick(roles.filter(id=>villagers[id].focus==="supply"),"bread");
  const route=pick(roles.filter(id=>villagers[id].focus==="trade"),"trade");
  const start:Meeting={city:"capital",at:0,reason:"native"};
  return {seed,names,meetings:{[food]:start,[route]:start}};
}
export function readCast(raw:Cast|undefined,homes:string[]):Cast|undefined{
  if(!raw||!Number.isInteger(raw.seed)||!raw.names||!raw.meetings)return;
  const {seed}=raw;
  const names={...raw.names};
  const used=new Set(Object.values(names));
  for(const id of personIds)if(!names[id]){
    const male=["dario","raul","nuno"].includes(id)||(id in newResidents&&!newResidents[id as keyof typeof newResidents].female);
    const pool=(male?maleNames:femaleNames).filter(name=>!used.has(name));
    const name=pool[Math.floor(encounterRoll(seed,id)*pool.length)];
    if(!name)return;
    names[id]=name;used.add(name);
  }
  if(personIds.some(id=>typeof names[id]!=="string"||!/^\p{L}{1,14}( \p{L}{1,12})?$/u.test(names[id]))||
    new Set(personIds.map(id=>names[id])).size!==personIds.length)return;
  const meetings:Cast["meetings"]={};
  for(const id of roles){
    const m=raw.meetings[id];
    if(m&&homes.includes(m.city)&&Number.isFinite(m.at)&&m.at>=0&&Object.hasOwn(stories,m.reason))
      meetings[id]={city:m.city,at:m.at,reason:m.reason};
  }
  return {seed,names,meetings};
}
export function settleLocals(state:Campaign,city:City["id"]):Campaign{
  const cast=state.cast;
  if(!cast||city==="capital"||Object.values(cast.meetings).some(m=>m.city===city))return state;
  const type=state.foundations.find(f=>"cidade-"+f.x+"-"+f.y===city)?.specialty;
  const left=roles.filter(id=>!cast.meetings[id]);
  const preferred=type?left.filter(id=>preference[type].includes(id)||villagers[id].focus===({celeiro:"supply",metropole:"trade",bastiao:"balanced",posto_avancado:"trade"} as const)[type]):[];
  const pool=preferred.length?preferred:left;
  if(!pool.length)return state;
  const id=pool[Math.floor(encounterRoll(cast.seed,city)*pool.length)];
  const delay=[0,2,4,6,8][Math.floor(encounterRoll(cast.seed,"wait"+city)*5)];
  const meeting:Meeting={city,at:state.simulatedHours+delay,reason:"settlers"};
  return {...state,cast:{...cast,meetings:{...cast.meetings,[id]:meeting}}};
}
export function meetEarly(state:Campaign,city:City["id"],reason:"work"|"expedition"|"road"|"proposal",building?:Kind):Campaign{
  const cast=state.cast;
  if(!cast)return state;
  let current=state;
  let id=roles.find(id=>cast.meetings[id]?.city===city&&cast.meetings[id]!.at>state.simulatedHours);
  if(!id){
    const known=roles.filter(key=>cast.meetings[key]?.city===city);
    const population=state.residents[city]?.population??0;
    const limit=Math.min(6,Math.floor(population/3));
    const last=Math.max(0,...known.map(key=>cast.meetings[key]!.at));
    if(known.length>=limit||state.simulatedHours-last<24)return state;
    const pool=roles.filter(key=>!cast.meetings[key]&&
      (reason!=="work"||!!building&&works[key].includes(building))&&
      (reason!=="road"||villagers[key].focus==="trade"));
    if(!pool.length)return state;
    id=pool[Math.floor(encounterRoll(cast.seed,city+reason+Math.floor(state.simulatedHours/24))*pool.length)];
    current={...state,cast:{...cast,meetings:{...cast.meetings,[id]:{city,at:state.simulatedHours+1,reason}}}};
  }
  if(!id||current.cast!.meetings[id]!.at<=state.simulatedHours)return state;
  if(reason==="work"&&(!building||!works[id].includes(building)))return state;
  if(reason==="road"&&id!=="clara"&&villagers[id].focus!=="trade")return state;
  return {...current,cast:{...current.cast!,meetings:{...current.cast!.meetings,[id]:{city,at:state.simulatedHours,reason}}}};
}
export function meetingOf(state:Run,id:Person){
  return id==="lina"||id==="dalia"?undefined:state.cast?.meetings[id];
}
export function introduction(state:Run,id:Person){
  const m=meetingOf(state,id);
  return m&&m.reason!=="native"?stories[m.reason]:undefined;
}
export function residentName(state:Run,id:Person){
  return state.cast?.names[id]??villagers[id].name;
}
export function localText(state:Run,text:string){
  return text.replace(/Lina|Dália/g,name=>residentName(state,name==="Lina"?"lina":"dalia"));
}

export function nextArrival(state:Campaign,city:City["id"]){
  const later=Object.values(state.cast?.meetings??{}).find(m=>m.city===city&&m.at>state.simulatedHours);
  if(later)return Math.ceil(later.at-state.simulatedHours);
}
