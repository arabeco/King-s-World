import {taleFor} from "./cityAffinity";
import {requestContact} from "./requestPeople";
import {personIds,villagers,type Person} from "./villagers";
import {changeBond} from "./riverStory";
import {canApproveMandate,capacities,cityStatus,councilSubject,decisionTitle,formatProduction,
  mandateProposals,proposalStatus,realmEconomy,storyReason,approveMandate,
  type Campaign,type CouncilReply,type CouncilTopic,type Realm,type Stock} from "./campaign";
import {governors,type Governor} from "./governance";
import {luxuryLevels} from "./valley";

type Decision=Campaign["decisions"][number];
type Economy=ReturnType<typeof realmEconomy>;
export type Dispatch={topic:CouncilTopic;title:string;text:string;proposals:Decision[];saved?:boolean;
  gift?:Stock;full?:boolean};
export type Seat={city:Realm["places"][number];hero?:Governor;mail:Dispatch[];connected:boolean};
export function isCityRequest(kind:Decision["kind"]){
  return !!taleFor(kind)||["fair","celebration","clinic","lumber","convoy"].includes(kind);
}
export const urgent=(item:Dispatch)=>!item.saved&&item.proposals.some(p=>p.kind==="provisions"||p.kind==="convoy"||p.kind==="clinic");
export function crownMail(seat:Seat){
  return seat.mail.filter(item=>!item.saved&&(urgent(item)||!item.proposals.some(p=>isCityRequest(p.kind)))).sort((a,b)=>Number(urgent(b))-Number(urgent(a)));
}
export const notices=(seat:Seat)=>seat.mail.filter(m=>!m.saved).length;

const reasons:Partial<Record<Decision["kind"],string>>={
  provisions:"A comida está acabando. Posso encomendar uma remessa antes que falte pão.",
  fair:"Uma feira animaria os moradores por algumas horas. O efeito passa com o tempo.",
  barter:"Temos comida de sobra. Posso vender parte da colheita aos mercadores.",
  works:"A madeira está no fim. Posso encomendar materiais para a próxima obra.",
  celebration:"A praça já recebe a cidade inteira. Vamos celebrar o crescimento do nosso povo?",
  market:"Há compradores na estrada. Podemos vender uma parte da colheita sem tocar na reserva."
};

function report(state:Campaign,town:Economy[number],hero:Governor){
  const people=cityStatus(state,town);
  const balance=people.food-people.demand;
  if(!town.connected)return "A estrada até a Capital está interrompida. Precisamos religar a cidade para retomar as entregas.";
  const full=people.population>=people.capacity;
  if(balance<0&&(hero==="maelis"||hero==="victor"))
    return "Faltam "+formatProduction(-balance)+" alimentos por hora aqui. Antes de vender a colheita, precisamos de mais uma fazenda.";
  const advice:Record<Governor,string>={
    ...Object.fromEntries(personIds.map(id=>[id,villagers[id].wish])) as Record<Person,string>,
    maelis:balance>0?"Nossa colheita rende "+formatProduction(balance)+" alimentos por hora além do consumo. "+(full?"Com mais moradias, poderemos acolher novas famílias.":"Podemos alimentar mais moradores."):"A colheita cobre o consumo por pouco. Vamos ampliar as lavouras antes que cheguem mais famílias.",
    mira:"A satisfação está em "+Math.round(people.satisfaction)+"%. "+(full?"Todas as casas estão ocupadas. Precisamos abrir espaço para novas famílias.":town.gardenService?"Na próxima feira, posso animar ainda mais os moradores.":"Um jardim ajudaria o bairro de forma permanente."),
    victor:town.market?"O mercado está aberto. Posso negociar o excedente quando o celeiro encher.":"Com um mercado, os comerciantes poderão se estabelecer aqui.",
    tomas:full?"As "+people.capacity+" vagas de moradia estão ocupadas. Reserve materiais para mais uma casa antes da próxima obra.":town.craft?"Os artesãos já trabalham aqui. Com material de sobra, podemos vender ferramentas.":"Uma oficina vai ajudar a abastecer nossas obras.",
    elara:"Temos "+town.serviceTypes+" de 3 serviços. "+(town.institutionService?"Vou acompanhar o bem-estar dos moradores.":"Uma instituição de saúde ou ensino faria diferença."),
    talia:town.city.id==="capital"?"Estradas melhores ajudam a trazer as mercadorias das outras cidades.":"Vou acompanhar a estrada da Capital. A pavimentação favorece nosso comércio."
  };
  return advice[hero];
}

// One shipment per connected city and rank. Changing governor cannot restock it.
const shipment:Record<Governor,Stock>={
  ...Object.fromEntries(personIds.map(id=>[id,{food:4,materials:2,gold:0}])) as Record<Person,Stock>,
  maelis:{food:8,materials:0,gold:0},mira:{food:0,materials:0,gold:2},
  victor:{food:0,materials:0,gold:2},tomas:{food:0,materials:5,gold:0},
  elara:{food:0,materials:5,gold:0},talia:{food:0,materials:0,gold:2}
};

export function councilSeats(state:Campaign,realm:Realm,economy=realmEconomy(realm),
  proposals=mandateProposals(state,realm,economy,true,true)):Seat[]{
  const cap=capacities(economy);
  return economy.map(town=>{
    const {city,connected}=town;
    const hero=realm.council[city.id]?.governor??undefined;
    const mail:Dispatch[]=[];
    if(!hero)return {city,connected,mail};
    for(const proposal of proposals){
      if(proposal.cityId!==city.id||proposal.governor!==hero)continue;
      const topic=councilSubject(proposal.kind);
      const group=mail.find(m=>m.topic===topic);
      if(group){
        group.proposals.push(proposal);
        group.title="Uma colheita, dois compradores";
        group.text="Só temos uma remessa. O padeiro paga em ouro e a serraria oferece madeira.";
      }else mail.push({topic,title:decisionTitle(proposal.kind),
        text:storyReason(proposal.kind)??reasons[proposal.kind]??decisionTitle(proposal.kind),
        proposals:[proposal],saved:proposalStatus(state,proposal)==="deferred"});
    }
    const marks=state.councilLog?.filter(m=>m.city===city.id&&m.rank===state.rank)??[];
    if(!marks.some(m=>m.topic==="report"&&m.governor===hero)){
      mail.push({topic:"report",title:"Notícias de "+city.name,text:report(state,town,hero),proposals:[]});
    }
    if(connected&&!marks.some(m=>m.topic==="delivery")){
      const gift=shipment[hero];
      const full=(Object.keys(gift) as (keyof Stock)[]).some(k=>gift[k]>0&&state.stock[k]+gift[k]>cap[k]+1e-7);
      mail.push({topic:"delivery",title:"Tributo de "+city.name,proposals:[],gift,full,
        text:"A cidade preparou a contribuição do patamar "+luxuryLevels[state.rank]+". A entrega é única neste patamar."});
    }
    mail.sort((a,b)=>Number(!!a.saved)-Number(!!b.saved));
    return {city,hero,connected,mail};
  });
}

// The same validation runs against the settled solo layout and the authoritative Vale checkpoint.
export function replyToCouncil(state:Campaign,realm:Realm,input:Partial<CouncilReply>):Campaign{
  const {city,governor,rank,topic,answer}=input;
  if(!city||!governor||rank!==state.rank||!topic||!answer||!Object.hasOwn(governors,governor))return state;
  const seat=councilSeats(state,realm).find(s=>s.city.id===city&&s.hero===governor);
  const item=seat?.mail.find(m=>m.topic===councilSubject(topic));
  if(!item)return state;
  const log=(state.councilLog??[]).filter(m=>m.city!==city||councilSubject(m.topic)!==item.topic||
    ((topic==="delivery"||topic==="report")&&m.rank!==rank)||(topic==="report"&&m.governor!==governor));
  let stock=state.stock;
  if(item.gift){
    if(answer!=="collect"||item.full)return state;
    stock={food:stock.food+item.gift.food,materials:stock.materials+item.gift.materials,gold:stock.gold+item.gift.gold};
  }else if(topic==="report"){
    if(answer!=="ok")return state;
  }else{
    const offer=item.proposals.find(p=>p.kind===topic);
    if(!offer)return state;
    if(answer==="accept"){
      if(!canApproveMandate(state,offer))return state;
      const ready={...state,councilLog:log};
      const next=approveMandate(ready,realm,city,offer.kind);
      return next===ready?state:next;
    }
    if(answer!=="decline"&&(answer!=="later"||item.saved))return state;
  }
  const contact=answer==="decline"&&topic!=="report"&&topic!=="delivery"?requestContact(state,city,topic,governor):undefined;
  if(contact)state=changeBond(state,contact,-4);
  return {...(answer==="decline"?changeBond(state,governor,-10):state),stock,councilLog:[...log,{city,governor,rank,topic,answer,at:state.simulatedHours,...(contact?{contact}:{})}]};
}
