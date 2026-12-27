import { buildingUnlocked, canPay, foundationQuote, mandateProspect, resources,
  type ascensionQuote, type Campaign, type cityNetwork } from "./campaign";
import type { City } from "./cities";
import { luxuryLevels } from "./valley";

type Network = ReturnType<typeof cityNetwork>;
type Town = Network["cities"][number];
type Cost = Campaign["stock"];
export type GuidedBuilding = "house" | "garden" | "crop" | "barracks" | "well" | "infirmary" | "market" | "plaza" | "watchtower" | "monument" | "library" | "forge";
export type NextStep = {city?:City;purpose?:"production"|"influence"|"ascension";title:string; detail:string; label:string; run:()=>void; cost?:Cost; building?:GuidedBuilding|"foundation"};
type Options = {
  state:Campaign; network:Network; ascent:ReturnType<typeof ascensionQuote>;
  build:(city:City,kind:GuidedBuilding)=>void; found:()=>void; economy:()=>void;
  quickPrice:(city:City,kind:GuidedBuilding)=>Cost;
  objectives:()=>void; influence:()=>void; manage:(city:City)=>void; routes:()=>void;
};

export function withBudget(step:NextStep,cost:Cost,stock:Cost,economy:()=>void):NextStep {
  if(canPay(stock,cost))return {...step,cost};
  const missing=(Object.keys(resources) as (keyof Cost)[]).filter(key=>cost[key]>stock[key]+1e-7)
    .map(key=>Math.ceil(cost[key]-stock[key])+" "+resources[key].toLowerCase()).join(" e ");
  return {title:step.title,detail:"Ainda faltam "+missing+". Confira a produção e as reservas.",purpose:"production",label:"Ver produção",run:economy};
}

export function housingStep(town:Town,options:Options):NextStep {
  const {stats:{city},status}=town;
  return withBudget({
    city,title:city.name+" precisa de casas",
    detail:Math.floor(status.population)+" moradores para "+status.capacity+" vagas",building:"house",
    label:"Construir casa",run:()=>options.build(city,"house"),
  },options.quickPrice(city,"house"),options.state.stock,options.economy);
}

export function supplyStep(options:Options):NextStep|undefined {
  const {network,quickPrice,state,build,economy}=options;
  if(network.supply+1e-7>=network.demand)return;
  const candidates=network.cities.filter(t=>t.status.connected).map(t=>({
    city:t.stats.city,balance:t.balance,cost:quickPrice(t.stats.city,"crop"),
  }));
  candidates.sort((a,b)=>Number(canPay(state.stock,b.cost))-Number(canPay(state.stock,a.cost))||
    a.cost.materials-b.cost.materials||a.balance-b.balance);
  const town=candidates[0];
  if(!town)return;
  return withBudget({city:town.city,title:"Produza mais alimentos",detail:town.city.name,building:"crop",
    label:"Construir fazenda",run:()=>build(town.city,"crop")},town.cost,state.stock,economy);
}

export function careStep(town:Town,options:Options):NextStep{
  const {stats,stats:{city}}=town;
  const choices=[
    {kind:"garden",label:"Construir jardim",missing:!stats.gardenService},
    {kind:"well",label:"Construir poço",missing:!stats.waterService},
    {kind:"infirmary",label:"Abrir enfermaria",missing:!stats.institutionService},
  ] as const;
  const works=choices.filter(item=>buildingUnlocked(item.kind,options.state.rank)&&
    (item.kind!=="well"||!stats.waterService)).map(item=>({...item,cost:options.quickPrice(city,item.kind)}));
  works.sort((a,b)=>Number(canPay(options.state.stock,b.cost))-Number(canPay(options.state.stock,a.cost))||
    Number(b.missing)-Number(a.missing));
  const best=works[0];
  return withBudget({city,title:"Melhore o bem-estar em "+city.name,building:best.kind,
    detail:"O cuidado permanente melhora a satisfação aos poucos.",label:best.label,
    run:()=>options.build(city,best.kind)},best.cost,options.state.stock,options.economy);
}

export function nextObjective(options:Options):NextStep|undefined {
  const {state,network,ascent,found,manage,economy,objectives,routes}=options;
  const supply=supplyStep(options);
  if(supply)return supply;
  const isolated=network.cities.find(entry=>!entry.status.connected);
  if(isolated){
    const city=isolated.stats.city;
    return {city,title:"Reconecte "+city.name,detail:"A cidade precisa de uma estrada até a Capital.",label:"Ver ligação",run:routes};
  }
  if(!ascent)return;
  const target=luxuryLevels[ascent.target];
  if(ascent.influenceReady&&ascent.selfSufficient)return withBudget({
    title:"Seu reino pode chegar a "+target,detail:"Confira o custo e confirme a ascensão.",
    purpose:"ascension",label:"Revisar ascensão",run:objectives,
  },ascent.cost,state.stock,economy);
  if(network.cities.length<ascent.cities){
    const expansion=foundationQuote(state,network.cities.map(t=>t.stats));
    if(!expansion.prepared)return {title:"Prepare a expansão",detail:expansion.checks.find(c=>!c.ready)?.why??"",
      building:"foundation",label:"Ver preparativos",run:found};
    return withBudget({title:network.cities.length===1?"Funde a segunda cidade":"Funde outra cidade",
      detail:"Três moradores partirão da Capital.",building:"foundation",
      label:"Procurar terrenos",run:found},expansion.budget,state.stock,economy);
  }
  const progress=ascent.qualified<ascent.cities?ascent.cityProgress.find(item=>!item.ready):undefined;
  const town=network.cities.find(entry=>entry.stats.city.id===progress?.city.id);
  if(progress&&town){
    const {city}=progress;
    if(progress.population<6&&town.status.capacity<6)return housingStep(town,options);
    if(progress.satisfaction<ascent.satisfaction-.001&&mandateProspect(state,town.stats).fullSupplySatisfaction<ascent.satisfaction-.001){
      return careStep(town,options);
    }
    return {title:"Acompanhe "+city.name,
      detail:progress.population<6?progress.population+" de 6 moradores. Com comida, vagas e satisfação, novos moradores chegam com o tempo.":
        "A satisfação precisa chegar a "+ascent.satisfaction+"%. Os serviços levam tempo para fazer efeito.",
      label:"Ver cidade",run:()=>manage(city)};
  }
  const missing=(ascent.influence?.points??0)-(ascent.influence?.total??0);
  return {title:(missing===1?"Falta 1 ponto":"Faltam "+missing+" pontos")+" para "+target,
    detail:"Some influência nas áreas que preferir.",purpose:"influence",label:"Escolher área",run:options.influence};
}
