import {newResidents} from "./residentCatalog";
import {governors,type Governor} from "./governance";
import {specialties} from "./villagers";
import type {Specialty} from "./cityType";
import type {Stock} from "./campaign";

export const skills={...specialties,command:"Comando"};
type Skill=keyof typeof skills;
  const secondary:Record<Governor,Skill>={
    ...Object.fromEntries(Object.keys(newResidents).map(id=>[id,"welfare"])) as Record<keyof typeof newResidents,Skill>,
    maelis:"balanced",mira:"supply",victor:"welfare",tomas:"trade",elara:"balanced",talia:"supply",
    rosa:"welfare",dario:"supply",lina:"balanced",dalia:"welfare",iris:"trade",raul:"balanced",clara:"trade",nuno:"supply",
  };

const command:Record<Governor,number>={
  ...Object.fromEntries(Object.entries(newResidents).map(([id,p])=>[id,p.command])) as Record<keyof typeof newResidents,number>,
  maelis:1,mira:1,victor:1,tomas:2,elara:2,talia:3,
  rosa:1,dario:2,lina:1,dalia:2,iris:1,raul:3,clara:2,nuno:1,
};
export function competency(id:Governor,skill:Skill,level=2){
  const base=skill==="command"?command[id]:skill===governors[id].focus?3:secondary[id]===skill?2:1;
  return Math.min(5,base+level);
}

export const affinities={
  celeiro:{skill:"supply",step:5,unit:"% alimentos"},
  bastiao:{skill:"balanced",step:5,unit:"% materiais"},
  metropole:{skill:"trade",step:5,unit:"% ouro"},
  posto_avancado:{skill:"command",step:-2,unit:" rações"},
} as const satisfies Record<Specialty,{skill:Skill;step:number;unit:string}>;
export function affinity(type:Specialty,hero?:Governor|null){
  const {skill,step,unit}=affinities[type];
  const score=hero?competency(hero,skill):0;
  const amount=Math.max(0,score-3)*step||0;
  return {skill,score,amount,label:amount?(amount>0?"+":"−")+Math.abs(amount)+unit:"Sem bônus"};
}

type Context={population:number;surplus:number;stock:Stock;onMission:boolean};
type Tale={type:Specialty;skill:Skill;minimum:4|5;title:string;reason:string;
  when:(context:Context)=>boolean;cost:Partial<Stock>;reward:Partial<Stock>};
export const cityStories={
  firstSacks:{type:"celeiro",skill:"supply",minimum:4,title:"A primeira fornada",
    reason:"Sobrou trigo. Os padeiros querem levar pão quente à feira antes do amanhecer. Reservo os sacos?",
    when:c=>c.surplus>0&&c.stock.food>=44,cost:{food:18},reward:{gold:7}},
  seedBank:{type:"celeiro",skill:"supply",minimum:5,title:"Sementes de inverno",
    reason:"Guardei sementes resistentes à geada. Se cedermos madeira para os canteiros, as famílias repartem a colheita conosco.",
    when:c=>c.stock.food<44&&c.stock.materials>=14,cost:{materials:14},reward:{food:28}},
  lanterns:{type:"metropole",skill:"trade",minimum:4,title:"Feira das lanternas",
    reason:"Os artesãos querem abrir as bancas ao luar. Podemos fornecer óleo e madeira em troca de parte das vendas.",
    when:c=>c.population>=6&&c.stock.materials>=18,cost:{materials:18},reward:{gold:8}},
  hinges:{type:"bastiao",skill:"balanced",minimum:4,title:"As dobradiças do portão",
    reason:"Dá para recuperar o ferro do portão antigo. Pago aos ferreiros para separar o metal antes que a chuva chegue?",
    when:c=>c.stock.gold>=7,cost:{gold:7},reward:{materials:24}},
  waystones:{type:"posto_avancado",skill:"command",minimum:4,title:"Marcos na neblina",
    reason:"A patrulha achou um atalho. Se alimentarmos os batedores, eles guiam a caravana de madeira pelo vale.",
    when:c=>!c.onMission&&c.stock.food>=36,cost:{food:16},reward:{materials:18}},
  nightWatch:{type:"posto_avancado",skill:"command",minimum:5,title:"Fogueiras na serra",
    reason:"Com a tropa fora, os mercadores pagam por uma vigia extra. Acendemos as fogueiras até a volta deles?",
    when:c=>c.onMission&&c.stock.materials>=12,cost:{materials:12},reward:{gold:6}},
  orchardGraft:{type:"celeiro",skill:"supply",minimum:4,title:"Ramos de outra primavera",reason:"A pomicultora trouxe enxertos resistentes ao frio. Cedemos madeira para os canteiros?",when:c=>c.surplus>0,cost:{"materials": 16},reward:{"food": 24}},
  beeMeadow:{type:"celeiro",skill:"supply",minimum:4,title:"O campo das abelhas",reason:"O apicultor quer cercar um canto florido. A próxima colheita de mel será dividida.",when:c=>c.stock.food>=44,cost:{"materials": 12},reward:{"food": 18}},
  riverNets:{type:"celeiro",skill:"supply",minimum:4,title:"Redes antes da chuva",reason:"Os pescadores viram um cardume subir o rio. Compramos fios para as redes?",when:c=>c.stock.gold>=8,cost:{"gold": 6},reward:{"food": 22}},
  winterFeed:{type:"celeiro",skill:"supply",minimum:4,title:"O último fardo",reason:"A pastora encontrou feno na colina. Trocamos madeira pela reserva das famílias?",when:c=>c.stock.food<60,cost:{"materials": 18},reward:{"food": 26}},
  clayKiln:{type:"bastiao",skill:"balanced",minimum:4,title:"Um forno para todos",reason:"A oleira oferece peças resistentes se alimentarmos os ajudantes durante a queima.",when:c=>c.stock.food>=30,cost:{"food": 16},reward:{"materials": 20}},
  stoneReuse:{type:"bastiao",skill:"balanced",minimum:4,title:"Pedras da torre antiga",reason:"O pedreiro encontrou pedras firmes num terreno abandonado. Pagamos pelo transporte?",when:c=>c.stock.gold>=10,cost:{"gold": 8},reward:{"materials": 26}},
  loomRepair:{type:"bastiao",skill:"balanced",minimum:4,title:"O tear da avó",reason:"A tecelã pode vender seus tecidos. Precisamos reparar primeiro a armação do tear.",when:c=>c.stock.materials>=24,cost:{"materials": 18},reward:{"gold": 8}},
  quartermaster:{type:"bastiao",skill:"command",minimum:4,title:"Inventário ao amanhecer",reason:"O intendente encontrou peças esquecidas. Preparamos uma refeição para os voluntários separarem tudo?",when:c=>!c.onMission,cost:{"food": 20},reward:{"materials": 25}},
  tavernTables:{type:"metropole",skill:"trade",minimum:4,title:"A mesa comprida",reason:"A estalajadeira quer reunir os mercadores. Fornecemos a ceia e dividimos as vendas?",when:c=>c.population>=6,cost:{"food": 20},reward:{"gold": 8}},
  brewDay:{type:"metropole",skill:"trade",minimum:4,title:"Dia de abrir os barris",reason:"O cervejeiro recebeu visitantes. Cedemos madeira para montar as bancas na praça?",when:c=>c.stock.materials>=24,cost:{"materials": 20},reward:{"gold": 9}},
  songSheets:{type:"metropole",skill:"welfare",minimum:4,title:"Uma canção entre vizinhos",reason:"A musicista reuniu cantigas de famílias rivais. Os visitantes querem comprar cópias para levar para casa.",when:c=>c.population>=8,cost:{"materials": 12},reward:{"gold": 6}},
  readingMarket:{type:"metropole",skill:"welfare",minimum:4,title:"Livros na feira",reason:"A bibliotecária quer vender cópias dos mapas para comprar livros. Ajudamos com papel e tinta?",when:c=>c.population>=6,cost:{"materials": 14},reward:{"gold": 7}},
  scoutShelter:{type:"posto_avancado",skill:"command",minimum:4,title:"Abrigo entre os pinheiros",reason:"A batedora encontrou lenhadores na neblina. Alimentamos o grupo enquanto abre um caminho?",when:c=>!c.onMission,cost:{"food": 18},reward:{"materials": 22}},
  courierPost:{type:"posto_avancado",skill:"trade",minimum:4,title:"Notícias antes do inverno",reason:"O mensageiro oferece levar encomendas. Precisa de caixas secas para proteger tudo da chuva.",when:c=>c.stock.materials>=20,cost:{"materials": 16},reward:{"gold": 7}},
  mapExchange:{type:"posto_avancado",skill:"command",minimum:4,title:"A margem que faltava",reason:"O cartógrafo desenhou um atalho. Os caravaneiros querem cópias antes da próxima viagem.",when:c=>!c.onMission,cost:{"materials": 14},reward:{"gold": 8}},
  watchRations:{type:"posto_avancado",skill:"command",minimum:4,title:"A vigia da ponte",reason:"O vigia pode acompanhar os mercadores enquanto a tropa está longe. Pagam por uma travessia tranquila.",when:c=>c.onMission,cost:{"food": 16},reward:{"gold": 7}},
} as const satisfies Record<string,Tale>;
export type CityStory=keyof typeof cityStories;
export const storyIds=Object.keys(cityStories) as CityStory[];
export const storyText=Object.fromEntries(storyIds.map(id=>[id,[cityStories[id].title,cityStories[id].reason] as readonly [string,string]])) as Record<CityStory,readonly [string,string]>;
export function taleFor(id:string):Tale|undefined{
  return Object.hasOwn(cityStories,id)?cityStories[id as CityStory]:undefined;
}
