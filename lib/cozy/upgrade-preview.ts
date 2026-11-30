import type {CozyPayload,CozySector} from './types';
import {assignedCityHero,cityHeroStrength,cityMaterialsBase,cityStructureLimit,getCityInfrastructure} from './catalog';
import {satisfactionProtection,zeroInfluence} from './progression';
import {armyPower,wallPower} from './military-power';
import {empireArmy} from './expedition-army';
import {loyaltyProtection} from './city-life';

/** A present-state preview, without advancing time, spending or completing an order. */
export function cityUpgradePreview(data:CozyPayload,cityId:string,sector:CozySector,projectedLevel?:number){
 return describeCityUpgrade(data,cityId,sector,projectedLevel);
}

export function cityUpgradeReadout(data:CozyPayload,cityId:string,sector:CozySector,projectedLevel:number){
 const actual=describeCityUpgrade(data,cityId,sector,undefined,true);
 if(!actual)return null;
 const future=projectedLevel===actual.level&&actual.nextLevel>actual.level?actual
  :cityUpgradePreview(data,cityId,sector,projectedLevel);
 return {
  metrics:actual.metrics.map((metric,index)=>({...metric,after:future?.metrics[index]?.after})),
  influenceBefore:data.computed.influence.total,
  influenceAfter:future?.influenceAfter,
 };
}

function describeCityUpgrade(data:CozyPayload,cityId:string,sector:CozySector,projectedLevel?:number,includeMax=false){
 const {state,computed}=data,original=state.cities.find(c=>c.id===cityId),life=computed.cityLife[cityId];
 if(!original||!life||state.defeat)return null;
 const level=projectedLevel??original.sectors[sector];
 const increment=level<cityStructureLimit(original)?1:0;
 if(!includeMax&&!increment)return null;
 const city={...original,sectors:{...original.sectors,[sector]:level}};
 const nextCity={...city,sectors:{...city.sectors,[sector]:city.sectors[sector]+increment}};
 const nextState={...state,cities:state.cities.map(c=>c.id===cityId?nextCity:c)};
 const priorState={...state,cities:state.cities.map(c=>c.id===cityId?city:c)};
 const walls=wallPower(nextState);
 const priorWalls=wallPower(priorState);
 const army=computed.influenceDetails.military.capacity-computed.fortificationPower;
 const influenceAt = (projected: typeof state, defenses: number) => state.progression
  ? zeroInfluence(projected, original.cityBuildings ? armyPower({...projected,army:empireArmy(projected)}) : army, defenses).total
  : computed.influence.government + computed.influence.legacy
    + Math.min(500, projected.cities.reduce((sum, entry) => sum + getCityInfrastructure(entry), 0))
    + Math.min(500, Math.floor((army + defenses) / 6) + state.research.military * 15)
    + Math.min(500, Math.round(state.satisfaction * 2 +
      projected.cities.reduce((sum, entry) => sum + entry.sectors.society, 0) / projected.cities.length * 30));
 const nextScore = influenceAt(nextState, walls);
 const role=assignedCityHero(state,original)?.role;
 const materialsBase=cityMaterialsBase(city,role);
 const nextMaterialsBase=cityMaterialsBase(nextCity,role);
 const materialsRate=life.production.materials/cityMaterialsBase(original,role);
 const suppliesRate=life.production.supplies/(70+original.sectors.economy*50);
 const suppliesBase=70+city.sectors.economy*50;
 const capacity=computed.armyCapacity+(city.sectors.recruitment-original.sectors.recruitment)*30;
 const previousScore = level === original.sectors[sector] ? computed.influence.total : influenceAt(priorState, priorWalls);
 const metrics=city.cityBuildings && sector==='administration'?
 [{key:'hero',label:'Bônus da especialidade do herói',icon:'/icons/influence-government.png',before:(cityHeroStrength(city,role)-1)*100,after:(cityHeroStrength(nextCity,role)-1)*100,percent:true}]:
 sector==='administration'?[{key:'materials',label:'Materiais/dia',icon:'/icons/resource-materials.png',before:materialsRate*materialsBase,after:materialsRate*nextMaterialsBase}]:
 sector==='economy'?[
  {key:'materials',label:'Materiais/dia',icon:'/icons/resource-materials.png',before:materialsRate*materialsBase,after:materialsRate*nextMaterialsBase},
  ...(!city.cityBuildings?[{key:'supplies',label:'Suprimentos/dia',icon:'/icons/resource-supplies.png',before:suppliesRate*suppliesBase,after:suppliesRate*(suppliesBase+50*increment)}]:[]),
 ]:sector==='recruitment'?[{key:'capacity',label:'Vagas no exército',icon:'/icons/building-barracks.png',before:capacity,after:capacity+30*increment},
  ...(city.cityBuildings?[{key:'walls',label:'Defesa dos quartéis',icon:'/icons/building-barracks.png',before:priorWalls,after:walls}]:[])]:
 city.cityBuildings && sector==='defense'?[{key:'loyalty',label:'Proteção contra perda de lealdade',icon:'/icons/influence-legacy.png',before:loyaltyProtection(city,role)*100,after:loyaltyProtection(nextCity,role)*100,percent:true}]:
 sector==='defense'?[{key:'walls',label:'Fortificações do reino',icon:'/icons/building-wall.png',before:priorWalls,after:walls}]:
 [{key:'trust',label:city.cityBuildings?'Proteção contra perda de satisfação':'Proteção contra perda de confiança',icon:'/icons/influence-society.png',before:satisfactionProtection(state,city)*100,after:satisfactionProtection(state,nextCity)*100,percent:true}];
 return {level:city.sectors[sector],nextLevel:nextCity.sectors[sector],influenceBefore:previousScore,influenceAfter:nextScore,metrics};
}
