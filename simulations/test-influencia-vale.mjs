import assert from "node:assert/strict";
import {build} from "esbuild";
import {fileURLToPath} from "node:url";

const {outputFiles}=await build({
  stdin:{contents:'export * from "./native-app/prototype/campaign";export {cities} from "./native-app/prototype/cities";',
    resolveDir:fileURLToPath(new URL("../",import.meta.url))},
  bundle:true,write:false,platform:"node",format:"esm",
});
const g=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const state=g.newCampaign(0);
state.stock={food:300,materials:300,gold:300};
const city=g.cities[0];
const realm={places:[city],pieces:[],roads:[],council:{}};
const [base]=g.realmEconomy(realm);
assert.deepEqual(g.foundationInfluence(state,[base]).changes,[{id:"infrastructure",gain:43},{id:"society",gain:6}]);
assert.equal(g.foundationInfluence(state,[{...base,connected:false}]),undefined);
const house={kind:"house",...city.center,facing:0};
const score=stats=>g.realmInfluence(state,stats).total;
const {gain,changes}=g.buildingInfluence(state,realm,[base],city,house);
assert.deepEqual(changes,[{id:"infrastructure",gain:8}]);
const plaza=g.buildingInfluence(state,realm,[base],city,{...house,kind:"plaza"});
assert.deepEqual(plaza.changes,[{id:"legacy",gain:35},{id:"government",gain:15}]);
assert.equal(gain,8);
assert.equal(score(g.realmEconomy({...realm,pieces:[house]}))-score([base]),gain);
assert.equal(score([{...base,connected:false}]),0);
assert.equal(score([{...base,housing:100}]),score([{...base,housing:24}]));
const areas=g.realmInfluence(state,Array(20).fill({...base,housing:24})).areas;
assert.equal(areas.infrastructure.score,500);
assert.equal(areas.military.score,0);
const towns=g.cities.map((place,index)=>{
  state.residents[place.id]={population:20,satisfaction:85};
  return {...base,city:place,connected:true,routeQuality:3,housing:24,food:12,care:10,
    governor:["maelis","tomas","elara"][index],plaza:true,market:true,craft:true,
    serviceTypes:3,landmarkTypes:3,tower:true,barracks:true};
});
state.army=Object.fromEntries(g.cities.map(city=>[city.id,{soldiers:8,trained:8,reports:2,supplied:true}]));
state.adventure.crews=["scouts","guard"];
for(const [rank,target,count,goal] of [["rustic","prosperous",1,270],["prosperous","noble",2,650],
  ["noble","royal",3,1050],["royal","imperial",3,1500]]){
  const campaign={...state,rank};
  const economy=towns.slice(0,count);
  const quote=g.ascensionQuote(campaign,economy,true);
  assert.equal(quote.target,target);
  assert.equal(quote.influence.points,goal);
  assert.equal(quote.influence.cities,count);
  assert.ok(quote.available&&quote.influenceReady);
  assert.equal(g.ascensionQuote(campaign,economy).influenceReady,false);
  const next=g.celebrateAscension(campaign,economy,true);
  assert.equal(next.rank,target);
  assert.equal(next.stock.gold,state.stock.gold-quote.cost.gold);
  assert.equal(next.stock.materials,state.stock.materials-quote.cost.materials);
  const poor={...campaign,stock:{food:100,gold:0,materials:0}};
  assert.equal(g.celebrateAscension(poor,economy,true),poor);
  const festival={...campaign,residents:{...campaign.residents,capital:{population:20,satisfaction:65,festival:30}}};
  assert.equal(g.ascensionQuote(festival,economy,true).influenceReady,false);
  assert.equal(g.ascensionQuote(campaign,economy.map(town=>({...town,connected:false})),true).available,false);
  if(rank!=="rustic")assert.equal(g.ascensionQuote(campaign,economy.map(town=>({...town,food:0})),true).available,false);
  // Meet the old city or specialization rules while staying below the new minimum.
  const size=rank==="rustic"?2:rank==="prosperous"?2:5;
  const previous=Array.from({length:size},(_,i)=>({
    ...base,city:{...city,id:i?"cidade-"+i+"-1":"capital"},connected:true,routeQuality:1,housing:12,
    food:12,care:12,serviceTypes:rank==="rustic"?0:3,materials:8,gold:5,
  }));
  const low={...campaign,army:{},adventure:{...campaign.adventure,crews:[]},
    residents:Object.fromEntries(previous.map(t=>[t.city.id,{population:12,satisfaction:95}]))};
  const classic=g.ascensionQuote(low,previous);
  assert.ok(classic.available&&classic.standardReady);
  if(rank==="royal")assert.ok(classic.specializedReady);
  for(const sample of classic.compact?[previous,previous.slice(0,3)]:[previous]){
    if(classic.compact)assert.ok(g.ascensionQuote(low,sample).compact.qualified>=3);
    const locked=g.ascensionQuote(low,sample,true);
    assert.ok(locked.influence.total<goal&&locked.qualified>=count&&locked.selfSufficient);
    assert.equal(locked.available,false);
    assert.equal(g.celebrateAscension(low,sample,true),low);
  }
  console.log(target,quote.influence.total,goal,"OK");
}
assert.equal(g.ascensionQuote({...state,rank:"imperial"},towns,true),null);
const peaceful={...state,army:{},adventure:{...state.adventure,crews:[]}};
const capital={...base,connected:true,serviceTypes:3,housing:20,craft:true,market:true,governor:"maelis"};
const exact=g.ascensionQuote(peaceful,[capital],true);
assert.equal(exact.influence.total,270);
assert.equal(exact.influence.areas.military.score+exact.influence.areas.legacy.score,0);
assert.equal(exact.available,true);
assert.equal(g.celebrateAscension(peaceful,[{...capital,housing:19}],true),peaceful);
const promoted=g.celebrateAscension(peaceful,[capital],true);
assert.equal(promoted.rank,"prosperous");
assert.equal(g.realmInfluence(promoted,[capital]).total,270);
