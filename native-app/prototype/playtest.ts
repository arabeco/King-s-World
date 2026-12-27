import { capacities, newCampaign, realmEconomy, type Campaign, type Realm } from "./campaign";
import { clearNaturalGrowth, territoryError } from "./cities";
import type { ValleySeed } from "./valleyGeography";
import { campaignOpening, campaignPlaces, planFoundation } from "./foundation";
import { governorAvailable, updatePolicy, type Governor, type Priority } from "./governance";
import { chronicleFact, inviteHero, registerAppointment, registerCity, registerWork } from "./reignHistory";
import { roadAnchors, roadError } from "./territorialRoads";
import { hasDevelopment, supportsLuxury, withValleyGeography, type Kind, type Luxury, type Piece } from "./valley";
import type { RealmIdentity } from "./ReignHud";
import { curveLots, type UrbanStroke } from "./urbanCurves";
import { planUrbanEdit, urbanCells } from "./urbanEditor";

export type Playtest = "novo" | "nobre" | "imperial";

const districts: Kind[][] = [
  ["townhouse","house","market","fountain","formal-garden","plaza","tavern","townhouse","library","monument"],
  ["crop","crop","mill","granary","orchard","house","house","garden","well","house","crop"],
  ["forge","guildhall","market","townhouse","warehouse","infirmary","fountain","house","garden","plaza"],
  ["palace","monument","formal-garden","fountain","library","townhouse","theater"],
];

const streetFronts:Kind[][]=[
  ["townhouse","townhouse","house","tavern","garden","library","townhouse","house","formal-garden","house"],
  ["stall","stall","tavern","market","warehouse","townhouse","stall","garden","townhouse","guildhall","house","stall"],
  ["crop","crop","orchard","orchard","crop","garden","house","granary","house","well","garden","crop"],
  ["garden","townhouse","library","townhouse","house","formal-garden","fountain","townhouse","house","well"],
  ["house","garden","house","townhouse","well","garden","house","townhouse","house","garden","orchard","house"],
];

export function playtestOpening(scenario:Playtest, now=Date.now(), expanded=false) {
  const seed:ValleySeed={version:expanded?3:2,seed:scenario==="novo"?crypto.randomUUID().slice(0,18):expanded?"vale-dos-freixos":"playtest-"+scenario};
  return withValleyGeography(seed,()=>preparePlaytest(scenario,now,seed));
}

function preparePlaytest(scenario:Playtest,now:number,seed:ValleySeed) {
  const opening=campaignOpening(seed);
  const campaign=newCampaign(now);
  const architecture={preferences:{}};
  if(scenario==="novo")return {...opening,campaign,council:{},architecture};
  const imperial=scenario==="imperial";
  const rank:Luxury=imperial?"imperial":"noble";
  const realm:Realm={...opening,places:campaignPlaces([]),council:{}};
  let state:Campaign={...campaign,rank,simulatedHours:imperial?2160:336};
  const expanded=seed.version===3;
  const names=expanded?["Ponte dos Freixos","Campos do Oeste","Figueira","Vila dos Lagos"]:["Aurora","Ponte Nova","Jardins da Coroa"];
  const sites=expanded?[[72,18],[16,58],[76,84],[109,104]]:[[17,42],[43,16],[58,30],[47,19],[40,37],[15,55]];
  for(const [x,y] of sites){
    if(realm.places.length===(imperial?(expanded?5:4):3))break;
    const record={x,y,name:names[state.foundations.length],...(expanded?{territory:"full" as const}:{})};
    const plan=planFoundation(record,realm.places,realm.pieces,realm.roads);
    if("error" in plan)continue;
    realm.places.push(plan.city);
    realm.pieces=plan.pieces;
    realm.roads.push({...plan.road,material:imperial?"imperial":"gravel"});
    state=registerCity({...state,foundations:[...state.foundations,record]},plan.city.id,imperial?14:8);
  }
  const heroes:Governor[]=expanded?["mira","victor","maelis","elara","talia"]:["mira","maelis","victor","elara"];
  const priorities:Priority[]=expanded?["welfare","trade","supply","welfare","trade"]:["welfare","supply","trade","welfare"];
  const urbanStreets:UrbanStroke[]=[];
  realm.places.forEach((city,index)=>{
    const plot=city.bounds;
    const lots=[];
    for(let y=plot.min.y;y<=plot.max.y;y++)for(let x=plot.min.x;x<=plot.max.x;x++)lots.push({x,y});
    lots.sort((a,b)=>Math.hypot(a.x-city.center.x,a.y-city.center.y)-Math.hypot(b.x-city.center.x,b.y-city.center.y));
    const district=expanded?[districts[0],districts[2],districts[1],districts[3],
      ["orchard","townhouse","garden","tavern","plaza","fountain","house","market","formal-garden"] as Kind[]][index]:districts[index];
    const additional:Kind[]=imperial ? ["townhouse","townhouse","formal-garden","monument","fountain",
      ...(index===0?["palace","cathedral","barracks","university","townhouse"] as const:[])] : [];
    if(expanded){
      const {x,y}=city.center;
      const material=index===2?"road":imperial&&index===0?"marble":"stone";
      const layStreet=(points:UrbanStroke["points"])=>{
        const coverage=curveLots(points);
        const street=planUrbanEdit("street","paint",material,coverage,realm.pieces,realm.roads,realm.places);
        if(street.error)return false;
        realm.pieces=street.pieces;
        urbanStreets.push({points,material,lots:coverage});
        return true;
      };
      for(const side of [1,-1]){
        layStreet([{x:x+side*4.5,y:y-7.5},{x:x+side*4.25,y:y-3.5},{x:x+side*5.25,y:y+.5},{x:x+side*5.5,y:y+5.5}]);
      }
      if(index>0){
        for(const row of [3.5,-4.5,4.5,-5.5]){
          const reach=row>0?5.375:4.375;
          if(layStreet([{x:x-reach,y:y+row},{x:x-.5,y:y+row-.375},{x:x+reach,y:y+row}]))break;
        }
      }
      const square=urbanCells("surface",[{x:x-3,y:y-5},{x:x+3,y:y-3}]);
      const court=planUrbanEdit("surface","paint",imperial&&index===0?"marble":"stone",square,realm.pieces,realm.roads,realm.places);
      if(index!==2&&!court.error)realm.pieces=court.pieces;
    }
    const frontage=expanded?streetFronts[index]:[];
    for(const [i,kind] of [...district,...additional,...frontage].entries()){
      // Opening layouts use the same lot, site and road checks as normal placement.
      const facing=i%2===0?0:1;
      const civic=["plaza","fountain","monument","palace","market","cathedral","formal-garden","stall","guildhall"].includes(kind);
      const farms=["crop","orchard","mill","granary"].includes(kind);
      const {x,y}=city.center;
      const target=farms?{x:x-5-(i%2)*2,y:y+3+(i%3)*2}:civic?{x:x+(index===1?0:2),y:y-3-i%2}:
        {x:x+(i%2?4:-4),y:y+Math.floor(i/2)%9-4};
      const ordered=expanded?[...lots].sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y)):lots;
      for(const cell of ordered){
        const luxury:Luxury=expanded&&index===2?(farms?"prosperous":"rustic"):
          imperial?(i%3===0?"imperial":"royal"):(i%3===0?"noble":"prosperous");
        const piece:Piece={...cell,kind,facing,stage:hasDevelopment(kind)?"developed":undefined,luxury:supportsLuxury(kind)?luxury:undefined};
        const land=clearNaturalGrowth(piece,realm.pieces,realm.places);
        if(territoryError(piece,land,realm.places))continue;
        const next=[...land,piece];
        const anchors=roadAnchors(next,realm.places);
        if(realm.roads.some(road=>roadError(road,next,anchors,realm.places)))continue;
        realm.pieces=next;
        state=registerWork(state,city.id,kind);
        break;
      }
    }
    const hero=heroes[index];
    if(governorAvailable(hero,rank,realm.council)){
      realm.council=updatePolicy(realm.council,city.id,{governor:hero,priority:priorities[index],budget:8},realm.places);
      state=registerAppointment(inviteHero(state,hero),city.id,hero);
    }
  });
  realm.pieces=realm.pieces.map(piece=>piece.kind==="citadel"?{...piece,luxury:rank}:piece);
  const economy=realmEconomy(realm);
  const stock=capacities(economy);
  for(const stats of economy)state.residents[stats.city.id]={population:Math.min(stats.housing,imperial?16:9),satisfaction:imperial?87:78};
  state.stock=imperial?{food:Math.floor(stock.food*.76),materials:Math.floor(stock.materials*.8),gold:Math.floor(stock.gold*.8)}:
    {food:74,materials:96,gold:48};
  state=chronicleFact(state,{kind:"ascension",rank});
  if(imperial){
    state.legacyCities=["capital"];
    state=chronicleFact(state,{kind:"legacy",city:"capital"});
  }
  const identity:RealmIdentity={name:imperial?"Coroa do Vale":"Vale de Aurora",sovereign:"",crest:imperial?"crown":"oak",sound:true,cityNames:{}};
  return {pieces:realm.pieces,roads:realm.roads,valleySeed:realm.valleySeed,campaign:state,council:realm.council,architecture,identity,urbanStreets};
}

