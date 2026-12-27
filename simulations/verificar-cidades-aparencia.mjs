import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdir,writeFile,readFile} from "node:fs/promises";
import {applySharedIntent} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
const dir="reports/kw-cidades-aparencia";
await mkdir(dir,{recursive:true});
await build({stdin:{contents:["campaign","valeEconomy","foundation","architecture","governance","cityType"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n")+'\nexport {territoryError} from "./native-app/prototype/cities";export {withValleyGeography} from "./native-app/prototype/valley";',resolveDir:process.cwd()},
  bundle:true,platform:"node",format:"esm",outfile:dir+"/game.mjs",define:{"import.meta.env":"{}"}});
const g=await import("../"+dir+"/game.mjs");
const time=Date.UTC(2026,11,26,8);
const opening=g.openEconomy(time);
const capital=g.campaignPlaces([])[0];
const [base]=g.realmEconomy({...opening,places:[capital]});
assert.equal(g.foundationCityLimit(true),5);
// A bounded rules witness, not a claim about city packing or time to reach these stats.
const cities=Array.from({length:5},(_,i)=>({...capital,id:i?"cidade-"+(40+i*15)+"-40":"capital",name:"Cidade "+i}));
const state={...opening.campaign,army:Object.fromEntries(cities.map(city=>[city.id,{soldiers:8,trained:8,reports:1,supplied:true}])),rank:"royal",stock:{food:300,materials:300,gold:300},
  residents:Object.fromEntries(cities.map(city=>[city.id,{population:20,satisfaction:85}])),
  history:{...opening.campaign.history,court:Object.fromEntries(["maelis","mira","victor","tomas","elara"].map(id=>[id,{hours:1,deeds:1}]))},
  adventure:{...opening.campaign.adventure,crews:["scouts","guard","riders"],
    discoveries:{trail:{object:"map"},bridge:{object:"inscription"},spring:{object:"watershed"}}}};
const towns=cities.map((city,i)=>({...base,city,connected:true,routeQuality:1,
  housing:24,food:10,care:10,governor:["maelis","mira","victor","tomas","elara"][i],
  plaza:true,market:true,craft:true,serviceTypes:3,landmarkTypes:3,tower:true,barracks:true}));
const influence=g.realmInfluence(state,towns);
assert.equal(influence.total,2500);
for(const area of Object.values(influence.areas))assert.equal(area.score,500);
assert.equal(g.realmInfluence({...state,history:{...state.history,court:{}}},towns).areas.government.score,375);
assert.equal(g.realmInfluence(state,towns.map(city=>({...city,serviceTypes:2}))).areas.society.score,450);
assert.equal(g.realmInfluence(state,towns.map(city=>({...city,connected:false}))).areas.infrastructure.score,0);
for(const [rank,target] of [["rustic","prosperous"],["prosperous","noble"],["noble","royal"],["royal","imperial"]]){
  const prior={...state,rank};
  const promoted=g.celebrateAscension(prior,towns,true);
  assert.equal(promoted.rank,target);
}
await writeFile(dir+"/influencia-cinco-cidades.json",JSON.stringify({scope:"Prova das regras com cinco cidades maduras; não simula ocupação de lotes nem duração da partida.",influence},null,2));
console.log("PASS cinco cidades, cinco áreas de 500, total 2500; Governo exige cinco feitos e Sociedade exige serviços e satisfação");
const original=opening.pieces.find(piece=>piece.kind==="house");
const house={...original,stage:"developed",luxury:"prosperous",turn:1,ornament:"teal"};
const checkpoint={...opening,pieces:opening.pieces.map(piece=>piece===original?house:piece),
  campaign:{...opening.campaign,rank:"noble",stock:{food:100,materials:100,gold:100}}};
const intent={type:"luxury",kind:house.kind,x:house.x,y:house.y,luxury:"noble"};
const solo=g.applyEconomyIntent(checkpoint,intent,time);
const shared=applySharedIntent(checkpoint,intent,time);
assert.equal(solo.error,undefined);
assert.equal(shared.error,undefined);
assert.deepEqual(solo.checkpoint,shared.checkpoint);
const upgraded=solo.checkpoint.pieces.find(p=>p.kind===house.kind&&p.x===house.x&&p.y===house.y);
assert.deepEqual(upgraded,{...house,luxury:"noble"});
assert.equal(solo.checkpoint.pieces.length,checkpoint.pieces.length);
assert.deepEqual(solo.checkpoint.campaign.stock,{food:100,materials:82,gold:86});
const local=g.refinishBuilding(checkpoint.pieces,house,"noble",checkpoint.campaign);
assert.deepEqual(local.pieces,solo.checkpoint.pieces);
assert.deepEqual(local.campaign.stock,solo.checkpoint.campaign.stock);
assert.equal(g.applyEconomyIntent(solo.checkpoint,intent,time).error,"invalid_luxury");
assert.equal(applySharedIntent(solo.checkpoint,intent,time).error,"invalid_luxury");
const locked={...checkpoint,campaign:{...checkpoint.campaign,rank:"prosperous"}};
assert.equal(g.applyEconomyIntent(locked,intent,time).error,"invalid_luxury");
assert.equal(applySharedIntent(locked,intent,time).error,"invalid_luxury");
const poor={...checkpoint,campaign:{...checkpoint.campaign,stock:{food:100,materials:0,gold:0}}};
assert.equal(g.applyEconomyIntent(poor,intent,time).error,"insufficient_resources");
assert.deepEqual(poor.pieces,checkpoint.pieces);
assert.deepEqual(g.refinishBuilding(poor.pieces,house,"noble",poor.campaign),undefined);
assert.deepEqual(g.refinishBuilding(locked.pieces,house,"noble",locked.campaign),undefined);
await writeFile(dir+"/reinado-nobre.json",JSON.stringify({...checkpoint,campaign:{...checkpoint.campaign,turnBased:true}}));
console.log("PASS upgrade manual no mesmo edifício: coordenadas, giro, estágio, ornamento e quantidade preservados; custo único, bloqueios e motor compartilhado idênticos");


// Derive the score from five connected towns with actual, validated new placements.
// Population, satisfaction, deeds and discoveries are end-state preconditions, not a simulated playthrough.
const physical=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
g.withValleyGeography(physical.valleySeed,()=>{
  const places=g.campaignPlaces(physical.campaign.foundations);
  assert.equal(places.length,5);
  // This QA witness comes from an older unlimited fixture. Trim excess only in
  // this isolated test scenario to prove 2500 without relying on grandfathered works.
  const counts=new Map();
  physical.pieces=physical.pieces.filter(piece=>{
    const city=places.find(city=>g.cityDistricts.some(d=>g.districtUsage(city,d,[piece])>0));
    const district=g.districtFor(piece.kind);if(!city||!district)return true;
    const key=city.id+":"+district.id,n=(counts.get(key)??0)+1;counts.set(key,n);return n<=g.districtLimit(city,district);
  });
  const add=(city,kind)=>{
    assert.equal(g.cityBuildingError(city,kind,physical.pieces),"","Respeitar limite de "+kind);
    for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++)for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
      const piece={kind,x,y,facing:0,stage:"prosperous",luxury:"imperial"};
      if(!g.territoryError(piece,physical.pieces,places)){
        physical.pieces.push(piece);return true;
      }
    }
    return false;
  };
  const stats=city=>g.realmEconomy({...physical,places}).find(town=>town.city.id===city.id);
  const ensure=(city,kind,test)=>{
    let attempts=0;
    while(!test(stats(city))){assert.ok(++attempts<20&&add(city,kind),"Sem espaço para "+kind+" em "+city.name)}
  };
  for(const [i,city] of places.entries()){
    physical.council[city.id]={governor:["maelis","mira","victor","tomas","elara"][i],priority:"balanced",budget:0};
    ensure(city,"plaza",s=>s.plaza);
    ensure(city,"monument",s=>s.memorial);
    ensure(city,"library",s=>s.library);
    ensure(city,"well",s=>s.waterService);
    ensure(city,"garden",s=>s.serviceTypes===3);
    ensure(city,"watchtower",s=>s.tower);
    ensure(city,"forge",s=>s.craft);
    ensure(city,"market",s=>s.market);
    ensure(city,"house",s=>s.housing>=24);
    ensure(city,"crop",s=>s.food>=10);
    ensure(city,"barracks",s=>s.barracks);
    physical.campaign.residents[city.id]={population:20,satisfaction:85};
  }
  ensure(places[0],"barracks",s=>s.barracks);
  physical.campaign={...physical.campaign,rank:"imperial",army:Object.fromEntries(places.map(city=>[city.id,{soldiers:8,trained:8,reports:1,supplied:true}])),history:state.history,adventure:state.adventure};
  for(const city of places)for(const district of g.cityDistricts)assert.ok(g.districtUsage(city,district,physical.pieces)<=g.districtLimit(city,district),city.name+" / "+district.name);
  const economy=g.realmEconomy({...physical,places});
  assert.ok(economy.every(city=>city.connected));
  const result=g.realmInfluence(physical.campaign,economy);
  assert.equal(result.total,2500,JSON.stringify(result));
});
const beforeAscension={...physical,architecture:{preferences:{capital:"prosperous"}},
  campaign:{...physical.campaign,rank:"royal",stock:{food:300,materials:300,gold:300}}};
const ascended=g.applyEconomyIntent(beforeAscension,{type:"ascend"},beforeAscension.campaign.settledAt);
const ascendedShared=applySharedIntent(beforeAscension,{type:"ascend"},beforeAscension.campaign.settledAt);
assert.equal(ascended.error,undefined);
assert.equal(ascendedShared.error,undefined);
assert.equal(ascended.checkpoint.campaign.rank,"imperial");
assert.deepEqual(ascended.checkpoint.pieces,beforeAscension.pieces);
assert.deepEqual(ascended.checkpoint.architecture,beforeAscension.architecture);
assert.deepEqual(ascendedShared.checkpoint.pieces,beforeAscension.pieces);
console.log("PASS ascensão aprovada no motor solo e compartilhado preserva peças e preferências de aparência");
await writeFile(dir+"/reinado-cinco-cidades-2500.json",JSON.stringify(physical));
console.log("PASS cinco cidades conectadas, obras posicionadas pela validação real e economia derivada chegam a 2500; população, feitos e descobertas são pré-condições fornecidas");
