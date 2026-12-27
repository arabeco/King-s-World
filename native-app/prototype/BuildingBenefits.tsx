import { Castle, Compass, Droplets, GraduationCap, HeartPulse, House, Landmark, Leaf,
  PartyPopper, Route, Shield, Ship, Store, Trees, Mountain, Users, Waves, type LucideIcon } from "lucide-react";
import { formatProduction, housingCapacity, resources, stageOrder, type Resource } from "./campaign";
import { isRoad, type Kind, type Stage } from "./valley";
import type { buildingRules } from "./buildingCatalog";
import { ResourceMark } from "./ResourceMark";
import { influenceSeal, InfluenceGain, type Projection } from "./RealmInfluence";

type Benefit=[LucideIcon|Resource,string];
const heritage:Benefit=[Landmark,"Legado"];
const care=(n:number):Benefit=>[HeartPulse,"+"+n+" cuidado"];
function benefits(kind:Kind,stage?:Stage):Benefit[]{
  const level=1+Math.max(0,stageOrder.indexOf(stage??"rustic"));
  const beds:Benefit=[House,"+"+housingCapacity({kind,stage})+" vagas"];
  const effects:Record<keyof typeof buildingRules,Benefit[]>={
    citadel:[[Castle,"Ascensão"]],hall:[["materials","+1/h"],care(level)],embassy:[heritage],
    house:[beds],townhouse:[beds],noblehouse:[beds],palace:[heritage],
    crop:[["food","+"+(3+level)+"/h"]],orchard:[["food","+"+(2+level)+"/h"]],mill:[["food","até +"+2*level+"/h"]],
    sawmill:[["materials","+"+(2+2*level)+"/h"],[Trees,"Floresta"]],
    quarry:[["materials","+"+(3+2*level)+"/h"],[Mountain,"Rochas"]],
    forge:[["materials","+"+(3+level)+"/h"]],guildhall:[["materials","+"+(2+level)+"/h"],["gold","+"+(1+level)+"/h"]],
    granary:[["food","+"+30*level+" estoque"]],market:[["gold","+3/h"]],stall:[["gold","+1/h"]],
    bank:[["gold","+"+35*level+" estoque"]],warehouse:[["materials","+"+45*level+" estoque"]],
    port:[[Ship,"Comércio"],[Waves,"Rio"]],temple:[care(2)],cathedral:[care(2),heritage],
    university:[[GraduationCap,"Governadores"],heritage],library:[care(2),heritage],
    hospital:[[Users,12*level+" pacientes"]],infirmary:[care(3+level)],tavern:[[PartyPopper,"Feiras"]],
    theater:[care(2),heritage],barracks:[[Shield,"Recrutamento"]],watchtower:[[Shield,"Rotas"],["gold","+1/h"]],
    plaza:[[Store,"Feira"],["gold","−2"]],fountain:[care(2),[Droplets,"Água"]],
    "marble-fountain":[care(2),heritage],garden:[care(2)],"formal-garden":[care(2),heritage],
    monument:[heritage],"bronze-statue":[heritage],well:[care(1),[Droplets,"Água"]],
    aqueduct:[[Droplets,"Água"],[Users,"Bônus com 12+"]],bridge:[[Route,"Travessia"]],"stone-bridge":[[Route,"Travessia"]],
  };
  return effects[kind as keyof typeof effects]??(isRoad(kind)?[[Route,"Estrada"]]:[[Leaf,"Paisagismo"]]);
}

export function NewCityBenefits(){
  return <span className="build-benefits">
    <span><House aria-hidden="true"/>Casa</span><span><Landmark aria-hidden="true"/>Prefeitura</span>
    <span><Route aria-hidden="true"/>Estrada</span>
  </span>;
}

export function BuildingBenefits({kind,stage,gain,production,onInfluence,preview}:{kind:Kind;preview?:Projection;stage?:Stage;gain?:number;production?:{resource:Resource;delta:number}[];onInfluence?:()=>void}){
  const items=production?.map<Benefit>(({resource,delta})=>[resource,"+"+formatProduction(delta)+"/h"])??benefits(kind,stage);
  const mark=preview?<InfluenceGain preview={preview}/>:<span className="workshop-gain" role="img" aria-label={"+"+gain+" de influência"} title="Influência">
    <img className="benefit-seal" src={influenceSeal} alt=""/>+{gain}
  </span>;
  return <span className="build-benefits">
    {items.map(([Icon,text],i)=><span key={i} role="img"
      aria-label={typeof Icon==="string"?resources[Icon]+" "+text:text}>
      {typeof Icon==="string"?<ResourceMark resource={Icon}/>:<Icon aria-hidden="true"/>}{text}
    </span>)}
    {(preview||!!gain)&&(onInfluence&&!!gain?<button type="button" className="benefit-link" aria-label="Ver influência da obra" onClick={onInfluence}>{mark}</button>:mark)}
  </span>;
}
