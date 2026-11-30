import {modernCityDecision,type CityDecisionContext} from './city-decisions';
import {cityLoyalty,citySocialStatus,SOCIAL_RUPTURE_DAYS} from "./city-crisis";
import type {CozyCity,CozyHeroRole,CozyResources} from './types';
import type {cityRoyalEvents,royalOrderQuotes} from './royal-orders';
export type CityOutcome={contentment:number;loyalty?:number;productionBonus:number;integrityRestore?:number;materialsReward?:number;rewards?:Partial<CozyResources>;communityCare?:true};
export type CityChoice=CityOutcome&{id:string;label:string;cost:Partial<CozyResources>;chance?:{successPercent:number;failure:CityOutcome}};
export type CityDecision={id:string;title:string;sector:'society'|'economy';options:CityChoice[];day?:number;author?:{name:string;role:CozyHeroRole}};
export type CityLifeView={contentment:number;loyalty?:number;status:string;unrestDays:number;daysToRupture:number|null;integrity:number;efficiency:number;production:{materials:number;supplies:number};administrationMaterials:number;recruitmentCapacity:number;fortification:number;effectEndsAt:number|null;decision:CityDecision|null;event?:string|null;attention?:string[];royalOrders?:ReturnType<typeof royalOrderQuotes>;royalEvents?:ReturnType<typeof cityRoyalEvents>};
export const loyaltyProtection = (city:CozyCity,role?:CozyHeroRole) =>
 city.sectors.defense * (city.cityBuildings && role==='sage' ? 0.15 : 0.1);
export function cityLoyaltyDelta(city:CozyCity,delta:number,role?:CozyHeroRole){
 if(!city.cityBuildings||!delta)return 0;
 const loyalty=cityLoyalty(city);
 const adjusted=delta<0?-Math.floor(-delta*(1-loyaltyProtection(city,role))):delta;
 return Math.max(-loyalty,Math.min(100-loyalty,adjusted));
}
export function cityEfficiency(city:CozyCity,at:number){
 const contentment=city.cityBuildings ? 1-Math.max(0,70-(city.life?.contentment??70))/100 : 1;
 return (100+(city.life?.productionEffect&&city.life.productionEffect.endsAt>at?city.life.productionEffect.bonus:0))*(city.integrity??100)/100*contentment;
}
export function cityDecision(city:CozyCity,day:number,context?:CityDecisionContext):CityLifeView['decision']{
 if(day<1||city.life?.lastDecisionDay===day)return null;
 if(context)return modernCityDecision(city,day,context);
 if((city.life?.contentment??70)<35)return {id:`${city.id}:${day}:crisis`,title:'A cidade exige uma resposta',sector:'society',options:[
 {id:'relief',label:'Enviar provisões e acolher as reivindicações',cost:{supplies:120},contentment:12,productionBonus:0},
 {id:'listen',label:'Ouvir os moradores e negociar uma resposta',cost:{},contentment:5,productionBonus:0},
 ]};
 if((city.integrity??100)<100)return {id:`${city.id}:${day}:repairs`,title:'Recuperar as estruturas',sector:'economy',options:[
 {id:'repair',label:'Contratar reparos com materiais',cost:{materials:120},contentment:0,productionBonus:0,integrityRestore:40},
 {id:'volunteers',label:'Organizar reparos com a equipe local',cost:{},contentment:0,productionBonus:0,integrityRestore:20},
 ]};
 if(day%3===0)return {id:`${city.id}:${day}:levy`,title:'Recursos ou confiança?',sector:'society',options:[
 {id:'support',label:'Ajudar as famílias com provisões',cost:{supplies:60},contentment:6,productionBonus:0},
 {id:'levy',label:'Cobrar uma contribuição extraordinária',cost:{},contentment:-8,productionBonus:0,materialsReward:120},
 ]};
 return day%2?{id:`${city.id}:${day}:society`,title:'Um encontro na praça',sector:'society',options:[
  {id:'meal',label:'Preparar uma refeição comunitária',cost:{supplies:60},contentment:6,productionBonus:0},
  {id:'square',label:'Melhorar o espaço de convivência',cost:{materials:80},contentment:4,productionBonus:0},
 ]}:{id:`${city.id}:${day}:economy`,title:'Cuidar das oficinas',sector:'economy',options:[
  {id:'maintenance',label:'Revisar ferramentas e equipamentos',cost:{materials:80},contentment:0,productionBonus:5},
  {id:'team',label:'Organizar e abastecer a equipe',cost:{supplies:60},contentment:0,productionBonus:3},
 ]};
}
