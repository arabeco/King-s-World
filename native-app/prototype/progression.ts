import {riverStory} from "./riverStory";
import {armyAt} from "./army";
import {foundationQuote,ascensionQuote,luxuryOrder,resources,cityStatus,type Campaign,type realmEconomy} from "./campaign";
import {luxuryLevels} from "./valley";
import type {City} from "./cities";
export type TrailAction="housing"|"people"|"governor"|"water"|"council"|"supply"|"routes"|"colony"|"economy"|"found"|"ascend"|"type"|"army"|"storage";
export type TrailGoal={id:string;title:string;why:string;ready:boolean;action:TrailAction;city?:City["id"];current?:number;target?:number;signal?:"care"|"story"};
export function progressionTrail(state:Campaign,economy:ReturnType<typeof realmEconomy>,soloInfluence=true){
 const q=foundationQuote(state,economy),expanded=economy.length>1;
 const titles:Partial<Record<TrailAction,string>>={council:"Ouvir o primeiro pedido",housing:"Abrir espaço para famílias",governor:"Confiar a Capital a um herói",water:"Levar água à Capital",supply:"Ter colheita para compartilhar",routes:"Unir as cidades"};
 const foundations=q.checks.slice().sort((a,b)=>Number(b.id==="council")-Number(a.id==="council")).filter(c=>c.id!=="people"&&c.id!=="colony").map(c=>({...c,title:titles[c.id]??c.label,action:c.id,ready:expanded||c.ready}));
 const people=q.checks.find(c=>c.id==="people")!;
 const departure:TrailGoal[]=[{...people,title:people.label,action:"people",ready:expanded||people.ready},
  ...Object.entries(resources).map(([resource,label])=>{const key=resource as keyof typeof resources;return {id:"stock-"+key,title:label+" para partir",why:q.cost[key]+" para a caravana; "+state.reserve[key]+" ficam de reserva. A produção abastece a partida.",ready:expanded||state.stock[key]>=q.budget[key],current:Math.floor(state.stock[key]),target:q.budget[key],action:"economy" as const}}),
  {id:"found",title:"Fundar a segunda cidade",why:"Escolha uma vocação para a nova cidade complementar a Capital.",ready:expanded,action:"found"}];
 const colony=economy.find(c=>c.city.id!=="capital"),status=colony&&cityStatus(state,colony),consolidated=economy.length>2;
 const settlement:TrailGoal[]=[
  {id:"type",title:"Dar uma vocação à cidade",why:"O tipo muda os limites, as obras com desconto e a competência ideal do governador.",ready:consolidated||!!colony?.city.specialty,action:"type",city:colony?.city.id},
  {id:"governor",title:"Nomear o governador",why:"Um herói governa cada cidade. Combine sua competência com a vocação local.",ready:consolidated||!!colony?.governor,action:"governor",city:colony?.city.id},
  {id:"water",title:"Levar água às famílias",why:"O primeiro poço atende a cidade e ajuda a manter a satisfação.",ready:consolidated||!!colony?.waterService,action:"water",city:colony?.city.id},
  {id:"people",title:"Acolher seis moradores",why:"Moradia, alimentos e satisfação permitem crescer. A próxima expansão exige cidades cuidadas.",ready:consolidated||(status?.population??0)>=6,action:"colony",city:colony?.city.id,current:Math.floor(status?.population??0),target:6},
  {id:"supply",title:"Produzir o próprio alimento",why:"Libere a colheita da Capital para sustentar novos projetos.",ready:consolidated||!!status&&status.food>=status.demand,action:"supply",city:colony?.city.id}];
 const chapters=[{id:"capital",title:"Cuidar da Capital",goals:foundations},{id:"expansion",title:"Preparar a caravana",goals:departure},{id:"settlement",title:colony?"Firmar raízes em "+colony.city.name:"Firmar novas raízes",goals:settlement}];
 for(let i=1;i<luxuryOrder.length;i++){
  const rank=luxuryOrder[i],done=luxuryOrder.indexOf(state.rank)>=i;
  const a=ascensionQuote({...state,rank:luxuryOrder[i-1]},economy,soloInfluence)!;
  chapters.push({id:rank,title:"Um reino "+luxuryLevels[rank],goals:[
   {id:"cities",title:"Cuidar das cidades",why:"Moradores, ligação e satisfação sustentam a ascensão.",ready:done||a.qualified>=a.cities,action:"colony",current:a.qualified,target:a.cities},
   {id:"influence",title:"Fortalecer as cinco áreas",why:"Obras, governo, população, tropas e realizações dão influência ao reino.",ready:done||(a.influence? a.influence.total>=a.influence.points:a.standardReady),action:"ascend",current:a.influence?.total,target:a.influence?.points},
   {id:"ascend",title:"Ascender a "+luxuryLevels[rank],why:"Confirme a ascensão e depois melhore a aparência das construções sem demolir.",ready:done,action:"ascend"}
  ]});
 }
 return chapters;
}

export function trailSuggestions(state:Campaign,economy:ReturnType<typeof realmEconomy>,goals:TrailGoal[]){
 const suggestions:TrailGoal[]=[];
 const linked=economy.filter(t=>t.connected),balance=linked.reduce((sum,t)=>{const p=cityStatus(state,t);return sum+p.food-p.demand},0);
 if(balance<-.05){
  const city=linked.slice().sort((a,b)=>Number(b.city.specialty==="celeiro")-Number(a.city.specialty==="celeiro"))[0];
  if(city)suggestions.push({id:"care-food",title:"A despensa precisa de você",why:"Faltam "+Math.abs(balance).toLocaleString("pt-BR",{maximumFractionDigits:1})+" alimentos/h. Reforce a colheita antes de ampliar a população.",ready:false,action:"supply",city:city.city.id,signal:"care"});
 }
 const isolated=economy.find(t=>!t.connected);
 if(isolated)suggestions.push({id:"care-route",title:isolated.city.name+" está isolada",why:"Reconecte a estrada para voltar a compartilhar as reservas.",ready:false,action:"routes",city:isolated.city.id,signal:"care"});
 const crowded=economy.find(t=>{const p=cityStatus(state,t);return t.housing>0&&p.population>=t.housing-.1});
 if(crowded)suggestions.push({id:"care-homes",title:"Mais famílias em "+crowded.city.name,why:"As moradias estão cheias. Abra espaço para a cidade voltar a crescer.",ready:false,action:"housing",city:crowded.city.id,signal:"care"});
 const hungryArmy=economy.find(t=>{const a=armyAt(state,t.city.id);return a.soldiers>0&&(!a.supplied||state.stock.food<=0||state.stock.gold<=0)});
 if(hungryArmy)suggestions.push({id:"care-army",title:"Sua guarda precisa de provisões",why:"Confira alimentos e ouro antes de recrutar. Você pode devolver soldados à vida civil.",ready:false,action:"army",city:hungryArmy.city.id,signal:"care"});
 const story=riverStory(state,economy);
 if(story.current&&!story.goal)suggestions.push({id:"story-river",title:story.current.title,why:story.current.text,ready:false,action:"council",signal:"story"});
 for(const goal of goals.filter(g=>!g.ready))if(!suggestions.some(s=>s.action===goal.action&&(s.city===goal.city||s.action==="council")))suggestions.push(goal);
 return suggestions.slice(0,3);
}
