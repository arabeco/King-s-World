import type {CozyCity,CozyHeroRole,CozyResources} from './types';
import type {CityChoice,CityLifeView} from './city-life';
import {cityHeroStrength,cityMaterialsBase} from './catalog';
import type {CozyRoyalOrder} from './royal-orders';
import {cityLoyalty} from './city-crisis';
export type CityDecisionContext={resources:CozyResources;now:number;hordeSoon:boolean;heroRole?:CozyHeroRole;royalEvents?:CozyRoyalOrder[]};

const cityProblems = {
 crisis: {event:'Greve na cidade',reason:'Greve na cidade'},
 watch: {event:'Voluntários nos portões',reason:'Ameaça à cidade'},
 repairs: {event:'Moradores pedem reparos',reason:'Prédios danificados'},
 families: {event:'Protesto na praça',reason:'Protesto na praça'},
 'loyalty-petition': {event:'Petição dos moradores',reason:'Lealdade baixa'},
} as const;

function cityProblemsNow(city: CozyCity, threatened: boolean): (keyof typeof cityProblems)[] {
 const satisfaction = city.life?.contentment ?? 70;
 const problems: (keyof typeof cityProblems)[] = [];
 if (satisfaction < 35) problems.push('crisis');
 if (threatened) problems.push('watch');
 if ((city.integrity ?? 100) < 100) problems.push('repairs');
 if (satisfaction >= 35 && satisfaction < 60) problems.push('families');
 if (cityLoyalty(city) < 45) problems.push('loyalty-petition');
 return problems;
}

const cityEvents: Record<string, string> = {
 market: 'Feira dos mercadores',
 barter: 'Chegada de mercadores',
 'harvest-feast': 'Festa na praça',
};

export function cityEventView(city: CozyCity, threatened: boolean, decision: CityLifeView['decision']) {
 const problems = cityProblemsNow(city, threatened);
 const current = problems[0];
 const key = decision?.id.split(':').at(-1);
 return {
  event: current ? cityProblems[current].event : key ? cityEvents[key] ?? null : null,
  attention: problems.map(problem => cityProblems[problem].reason),
 };
}

/** City-scale situations. No random draw while displaying a card, no direct influence grants. */
export function modernCityDecision(city:CozyCity,day:number,context:CityDecisionContext):CityLifeView['decision']{
 const trust=city.life?.contentment??70,integrity=city.integrity??100;
 const choice=(id:string,label:string,cost:Partial<CozyResources>,effects:Partial<CityChoice>={}):CityChoice=>({id,label,cost,contentment:0,productionBonus:0,...effects});
 const card=(key:string,title:string,sector:'society'|'economy',options:CityChoice[])=>({id:`${city.id}:${day}:${key}`,title,sector,options});
 const problem = city.cityBuildings ? cityProblemsNow(city, context.hordeSoon)[0] : undefined;
 if(problem==='watch')return card('volunteer-watch','Voluntários se reúnem nos portões','society',[
  choice('supply-watch','Abastecer os voluntários',{supplies:60},{contentment:3,loyalty:3}),
  choice('organize-watch','Organizar os turnos da vigia',{},{loyalty:1}),
 ]);
 if(problem==='crisis'||(!city.cityBuildings&&trust<35))return card('crisis','A praça pede ajuda','society',[
  choice('relief','Abrir a despensa',{supplies:100},{contentment:12}),
  choice('listen','Negociar com os moradores',{},{contentment:4}),
 ]);
 if(problem==='repairs'||(!city.cityBuildings&&integrity<100)){
  const missing=100-integrity;
  return card('repairs','Depois dos estragos','economy',[
   ...(missing>8?[choice('repair','Contratar pedreiros',{materials:Math.ceil(90*Math.min(35,missing)/35)},{integrityRestore:Math.min(35,missing)})]:[]),
   choice('volunteers','Organizar um mutirão',{supplies:Math.ceil(35*Math.min(20,missing)/20)},{integrityRestore:Math.min(20,missing),contentment:2}),
   choice('salvage','Recuperar o que restou',{},{integrityRestore:Math.min(8,missing)}),
  ]);
 }
 if(problem==='families'||(!city.cityBuildings&&trust<60))return card('families','A cidade está inquieta','society',[
  choice('support','Distribuir provisões',{supplies:60},{contentment:8}),
  choice('work','Pagar pequenos serviços',{gold:15},{contentment:6}),
  choice('listen','Receber os representantes',{},{contentment:2}),
 ]);
 if(context.hordeSoon)return card('watch','Os vigias precisam de apoio','economy',[
  choice('supplies','Trocar excedentes por mantimentos',{materials:80},{rewards:{supplies:60}}),
  choice('tools','Reunir materiais para a defesa',{supplies:90},{rewards:{materials:50}}),
 ]);
 if(problem==='loyalty-petition')return card('loyalty-petition','Uma petição para a Coroa','society',[
  choice('welcome','Receber os representantes',{supplies:45},{contentment:2,loyalty:7}),
  choice('hear','Ouvir as reivindicações',{},{loyalty:3}),
 ]);
 if(context.royalEvents?.includes('tournament'))return card('royal-tournament','O torneio começa','society',[
  choice('welcome-guests','Receber os visitantes',{supplies:50},{contentment:8,loyalty:2}),
  choice('share-prizes','Repartir os prêmios com a praça',{materials:60},{contentment:6,loyalty:4}),
 ]);
 // Rotation includes city identity so all cities do not offer the same card on a given day.
 const offset=[...city.id].reduce((sum,c)=>sum+c.charCodeAt(0),0);
 const cycle=(day+offset)%5;
 const festival = city.cityBuildings && context.royalEvents?.includes('festival');
 if(context.royalEvents?.includes('fair')||(!festival&&(cycle===0||context.resources.gold<20)))return card('market','A feira chegou','economy',[
  choice('sell-stone','Vender parte dos materiais',{materials:100},{rewards:{gold:16}}),
  choice('sell-grain','Vender provisões excedentes',{supplies:100},{rewards:{gold:10}}),
 ]);
 if(festival||(city.cityBuildings&&cycle===2&&trust>=85))return card('harvest-feast','A praça quer celebrar','society',[
  choice('share','Partilhar a colheita',{supplies:60},{contentment:5,loyalty:4,communityCare:true}),
  choice('sell','Vender o excedente',{supplies:80},{rewards:{gold:10}}),
 ]);
 if(cycle===1)return card('barter','Uma carroça de mercadores','economy',[
  choice('buy-tools','Comprar materiais',{gold:20},{rewards:{materials:80}}),
  choice('buy-food','Comprar mantimentos',{gold:15},{rewards:{supplies:90}}),
  choice('trade','Trocar mantimentos por materiais',{supplies:90},{rewards:{materials:50}}),
 ]);
 if(cycle===4&&city.cityBuildings){
  switch(context.heroRole){
   case 'general':
    return card('garrison','A guarda pede reforço','society',[
     choice('train','Treinar voluntários',{supplies:60},{contentment:2,loyalty:4}),
     choice('patrol','Reorganizar as patrulhas',{},{loyalty:1}),
    ]);
   case 'administrator':
    return card('factory-order','Uma encomenda para a Fábrica','economy',[
     choice('fulfill','Separar materiais para a encomenda',{materials:100},{rewards:{gold:18}}),
     choice('local','Reservar o estoque para a cidade',{},{contentment:2}),
    ]);
   case 'sage':
    return card('temple-meeting','O Templo acolhe os moradores','society',[
     choice('host','Organizar uma refeição no Templo',{supplies:60},{contentment:3,loyalty:5}),
     choice('hear','Ouvir os moradores',{},{loyalty:2}),
    ]);
  }
 }
 if((cycle===2||(cycle===4&&context.heroRole==='engineer'))&&!(city.life?.productionEffect&&city.life.productionEffect.endsAt>context.now)){
  const investment=Math.max(20,Math.round(cityMaterialsBase(city)*.12));
  return card('workshops','Um pedido das oficinas','economy',[
   choice('maintenance','Renovar ferramentas',{materials:investment},{productionBonus:Math.round(8*(context.heroRole==='engineer'?cityHeroStrength(city,'engineer'):1))}),
   choice('team','Abastecer os artesãos',{supplies:60},{productionBonus:5}),
  ]);
 }
 if(cycle===3||(cycle===4&&context.heroRole==='explorer'))return card('caravan','Uma rota pouco conhecida','economy',[
  choice('escort','Fazer uma entrega curta',{supplies:60},{rewards:{gold:6}}),
  choice('venture','Arriscar a rota longa',{supplies:60},{rewards:{gold:20},chance:{successPercent:65,failure:{contentment:-3,productionBonus:0}}}),
 ]);
 return card('square','O destino da colheita','society',[
  choice('meal','Preparar uma refeição comunitária',{supplies:50},{contentment:5,...(city.cityBuildings?{loyalty:2,communityCare:true}:{})}),
  choice('sale','Vender a colheita',{supplies:80},{rewards:{gold:8}}),
  choice('levy','Cobrar uma contribuição',{},city.cityBuildings
    ? {contentment:-6,rewards:{gold:12},loyalty:-4}
    : {contentment:-6,materialsReward:70}),
 ]);
}
