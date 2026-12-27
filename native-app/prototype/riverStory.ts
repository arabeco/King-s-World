import {localText} from "./encounters";
import {initialMorale,clampMorale,bondOf,reliable} from "./morale";
import {villagers} from "./villagers";
import type {Campaign,Stock,realmEconomy} from "./campaign";
import {governors,type Governor} from "./governance";

export type Advisor="helena"|"bento";
export type RiverChoice={path:string;advisor:Advisor};
type Option={action:string;cost:keyof Stock;amount:number;yield:keyof Stock;rate:number;result:string};
type Chapter={title:string;scene:"caravan"|"arrival"|"works"|"market"|"discovery";text:string;helena:Option;bento:Option};

function chapter(path:string):Chapter|undefined{
  switch(path.length){
    case 0:return {
      title:"A carroça do rio",scene:"caravan",
      text:"O eixo quebrou. Lina espera com as famílias e Dália guarda as ferramentas. Só temos uma junta de bois. Quem vem primeiro?",
      helena:{action:"Acolher as famílias",cost:"food",amount:12,yield:"food",rate:0.5,
        result:"Os viajantes dividiram sementes com os vizinhos. Uma horta nasceu junto ao rio."},
      bento:{action:"Resgatar a oficina",cost:"materials",amount:10,yield:"materials",rate:0.5,
        result:"Bento trouxe as ferramentas antes da cheia. Os carpinteiros voltaram ao trabalho."},
    };
    case 1:return {
      title:path[0]==="H"?"Uma mesa maior":"A roda voltou a girar",scene:path[0]==="H"?"arrival":"works",
      text:path[0]==="H"?"As famílias já têm onde morar. Lina trouxe o primeiro cesto da horta. Onde vamos usar a colheita?":
        "Com água para esfriar os aros, Lina reparou a carroça. A primeira viagem é por nossa conta.",
      helena:{action:path[0]==="H"?"Abrir a cozinha comum":"Levar sementes às hortas",cost:"materials",amount:14,yield:"food",rate:0.5,
        result:"A sopa de Lina virou tradição. Cada família leva uma muda para casa."},
      bento:{action:path[0]==="H"?"Vender cestos na estrada":"Abrir uma rota de entregas",cost:"food",amount:16,yield:"gold",rate:0.3,
        result:"A carroça voltou com moedas e uma encomenda para a próxima feira."},
    };
    case 2:return {
      title:"A marca de Lina",scene:"market",
      text:path[1]==="H"?"A cozinha está cheia de aprendizes. Lina quer ensinar seu ofício. Quem vai receber a primeira turma?":
        "Mercadores de fora querem usar a marca da carroça. Lina pede uma decisão à Mesa da Coroa.",
      helena:{action:"Apoiar as oficinas locais",cost:"gold",amount:7,yield:"materials",rate:0.6,
        result:"Os aprendizes marcaram as primeiras peças com uma pequena roda de madeira."},
      bento:{action:"Formar uma guilda mercante",cost:"materials",amount:18,yield:"gold",rate:0.4,
        result:"Cada carroça que parte agora leva a roda dourada da guilda."},
    };
    case 3:return {
      title:"As duas margens",scene:"discovery",
      text:path[2]==="H"?"A primeira ponte dos aprendizes uniu as margens. Lina guardou a última tábua para gravar o nome do lugar.":
        "A guilda abriu passagem para outra cidade. Lina voltou à margem onde a carroça quebrou. Que nome merece a travessia?",
      helena:{action:"Ponte da Acolhida",cost:"materials",amount:24,yield:"food",rate:1,
        result:"Na Ponte da Acolhida, toda carroça que chega recebe pão. Lina cuida da primeira horta da outra margem."},
      bento:{action:"Passagem dos Ofícios",cost:"gold",amount:12,yield:"materials",rate:1,
        result:"Na Passagem dos Ofícios, cada mestre ensina um aprendiz. A roda da velha carroça virou a placa da escola."},
    };
  }
}

export function readBonds(input:Campaign["bonds"],bondScale?:100){
  const bonds:NonNullable<Campaign["bonds"]>={};
  for(const id of Object.keys(governors) as Governor[]){
    const score=bondOf({bonds:input,bondScale},id,NaN);
    if(Number.isFinite(score))bonds[id]=score;
  }
  return bonds;
}
export function setBond(state:Campaign,hero:Governor,value:number):Campaign{
  const bonds=state.bondScale===100?state.bonds:readBonds(state.bonds);
  return {...state,bondScale:100,bonds:{...bonds,[hero]:clampMorale(value)}};
}
export function changeBond(state:Campaign,hero:Governor,delta:number):Campaign{
  return setBond(state,hero,bondOf(state,hero)+delta);
}
export function opinion(path:string,advisor:Advisor){
  const code=advisor==="helena"?"H":"B";
  return [...path].reduce((n,v)=>clampMorale(n+(v===code?20:-10)),initialMorale);
}
export function riverReaction(path:string,advisor:Advisor){
  const agreed=path.endsWith(advisor==="helena"?"H":"B");
  const lines={
    helena:[
      ["Vou pôr mais um prato na mesa.","Quem vai buscar as famílias?"],
      ["Lina me guardou um lugar no fogão.","Queria ter dividido a colheita aqui."],
      ["Cada aprendiz já tem um mestre.","Espero que a guilda ouça os pequenos."],
      ["A primeira fornada é por minha conta.","Que a escola receba quem não pode pagar."],
    ],
    bento:[
      ["Salvamos até o último martelo.","Vou ver o que a cheia deixou."],
      ["Já combinei a próxima entrega.","A estrada vai ter de esperar."],
      ["Agora viajamos sob a mesma bandeira.","Perdemos um bom contrato."],
      ["Guardei a roda para os aprendizes.","Ao menos ninguém cruza a ponte com fome."],
    ],
  };
  return lines[advisor][path.length-1][agreed?0:1];
}

export function riverMemory(path:string){
  if(!path.length)return;
  const previous=chapter(path.slice(0,-1));
  return previous?.[path.endsWith("H")?"helena":"bento"];
}

export function riverBenefits(path:string){
  const bonus:Stock={food:0,materials:0,gold:0};
  for(let i=0;i<path.length;i++){
    const option=riverMemory(path.slice(0,i+1))!;
    bonus[option.yield]+=option.rate;
  }
  return bonus;
}

export function riverStory(state:Campaign,economy:ReturnType<typeof realmEconomy>){
  const path=state.riverPath??"";
  const current=chapter(path);
  const tell=(text:string)=>localText(state,text);
  if(current){current.title=tell(current.title);current.text=tell(current.text);}
  const capital=economy.find(t=>t.city.id==="capital");
  const last=riverMemory(path);
  let goal:"house"|"well"|"governor"|"city"|undefined;
  if(path==="H"&&(capital?.housing??0)<16)goal="house";
  if(path==="B"&&!capital?.waterService)goal="well";
  if(path.length===2&&!capital?.governor)goal="governor";
  if(path.length===3&&!economy.some(t=>t.city.id!=="capital"&&t.connected))goal="city";
  const quote=(advisor:Advisor)=>{
    const option=current![advisor];
    const relationship=opinion(path,advisor);
    const adjustment=relationship>=reliable?-2:relationship<=30?2:0;
    const amount=option.amount+adjustment;
    const available=state.stock[option.cost]-state.reserve[option.cost];
    const remaining=Math.floor(state.stock[option.cost]-amount+1e-7);
    return {...option,amount,adjustment,remaining,reserve:state.reserve[option.cost],short:Math.max(0,Math.ceil(amount-available-1e-7))};
  };
  return {path,current,goal,last,quote,tell};
}

export function decideRiver(state:Campaign,economy:ReturnType<typeof realmEconomy>,path:unknown,advisor:unknown):Campaign{
  const story=riverStory(state,economy);
  if(!story.current||story.goal||path!==story.path||(advisor!=="helena"&&advisor!=="bento"))return state;
  const option=story.quote(advisor);
  if(option.short)return state;
  const stock={...state.stock,[option.cost]:Math.max(0,state.stock[option.cost]-option.amount)};
  const choice=advisor==="helena"?"H":"B";
  let next:Campaign={...state,stock,riverPath:story.path+choice};
  for(const id of ["lina","dalia"] as const){
    if(state.people?.[id]?.level===2)next=changeBond(next,id,villagers[id].likes[story.path.length]===choice?10:-10);
  }
  return next;
}
