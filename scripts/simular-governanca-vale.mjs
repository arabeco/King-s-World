import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const contents = ["campaign", "foundation", "cities", "buildingCatalog", "territorialRoads", "governance", "valley"]
  .map(module => 'export * from "./native-app/prototype/' + module + '";').join("\n");
const { outputFiles } = await build({
  stdin: { contents, resolveDir: fileURLToPath(new URL("../", import.meta.url)) },
  bundle: true, write: false, platform: "node", format: "esm",
});
globalThis.window = { location: { search: "?jogar=1" } };
const game = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
delete globalThis.window;

const hour = 3_600_000;
const start = Date.UTC(2026, 0, 1);
const base = game.campaignOpening();
const places = game.campaignPlaces([]);
base.pieces.splice(base.pieces.findLastIndex(piece => piece.kind === "crop"), 1);
const roads = [...base.roads];
const policies = [
  { governor: "maelis", priority: "supply" },
  { governor: "mira", priority: "welfare" },
  { governor: "victor", priority: "trade" },
];

function placeBuilding(kind, city, pieces) {
  const { min, max } = city.bounds;
  for (let y = min.y; y <= max.y; y++) {
    for (let x = min.x; x <= max.x; x++) {
      const piece = { kind, x, y, facing: 0 };
      if (!game.territoryError(piece, pieces, places)) {
        pieces.push(piece);
        return piece;
      }
    }
  }
  throw new Error("Sem lote para " + kind + " em " + city.name);
}

for (const record of [{ x: 17, y: 42, name: "Aurora" }, { x: 43, y: 16, name: "Ponte Nova" }]) {
  const foundation = game.planFoundation(record, places, base.pieces, roads);
  assert.ok(!("error" in foundation), record.name + ": " + foundation.error);
  places.push(foundation.city);
  roads.push(foundation.road);
  base.pieces = foundation.pieces;
}

for (const city of places.slice(1)) {
  for (const kind of ["house", "house", "crop", "forge", "market", "garden", "granary"]) {
    placeBuilding(kind, city, base.pieces);
  }
}

const realm = { places, pieces: base.pieces, roads, council: {} };
const neutral = game.realmEconomy(realm).map(({ city, routeQuality, ...stats }) => stats);
assert.ok(neutral[0].connected);
assert.deepEqual(neutral[1], neutral[0]);
assert.deepEqual(neutral[2], neutral[0]);
realm.council = Object.fromEntries(places.map(({ id }, index) => [id, policies[index]]));

function initial(population, stock = game.newCampaign(start).stock) {
  const residents = Object.fromEntries(places.map(({ id }) => [id, { population, satisfaction: 72 }]));
  return { ...game.newCampaign(start), stock, residents };
}

const round = value => Number(value.toFixed(3));

function snapshot(state, world) {
  const economy = game.realmEconomy(world);
  const cities = economy.map(stats => {
    const status = game.cityStatus(state, stats);
    return {
      name: stats.city.name, population: round(status.population), satisfaction: round(status.satisfaction),
      foodPerHour: round(status.food), foodDemand: round(status.demand), goldPerHour: round(status.gold),
    };
  });
  const ascension = game.ascensionQuote(state, economy);
  return {
    hours: state.simulatedHours,
    stock: Object.fromEntries(Object.entries(state.stock).map(([key, value]) => [key, round(value)])),
    cities,
    netFoodPerHour: round(cities.reduce((sum, city) => sum + city.foodPerHour - city.foodDemand, 0)),
    ascension: ascension && { qualified: ascension.qualified, required: ascension.cities, ready: ascension.available },
  };
}

function run(state, world, policyAfterDayOne) {
  const samples = [snapshot(state, world)];
  for (let day = 1; day <= 3; day++) {
    state = game.settleCampaign(state, world, start + day * 24 * hour, true);
    samples.push(snapshot(state, world));
    if (day === 1 && policyAfterDayOne) {
      const id = places[2].id;
      world = { ...world, council: { ...world.council, [id]: policyAfterDayOne } };
    }
  }
  assert.equal(state.simulatedHours, 72);
  return samples;
}

const ordinary = run(initial(6), realm);
const crowdedPieces = [...realm.pieces];
for (const city of places) placeBuilding("house", city, crowdedPieces);
const crowdedRealm = { ...realm, pieces: crowdedPieces };
assert.ok(game.realmEconomy(crowdedRealm).every(city => city.connected && city.housing === 16));

const shortage = initial(16, { ...game.newCampaign(start).stock, food: 12 });
const keep = run(shortage, crowdedRealm);
const switchFocus = run(shortage, crowdedRealm, { governor: "victor", priority: "supply" });
assert.deepEqual(keep[1], switchFocus[1]);
const singleAbsence = game.settleCampaign(initial(6), realm, start + 72 * hour, true);
assert.equal(singleAbsence.simulatedHours, 72);
assert.deepEqual(snapshot(singleAbsence, realm), ordinary[3]);

const control = policies.map((policy, index) => {
  const { id } = places[index];
  const matched = game.realmEconomy(realm)[index];
  const noGovernor = { ...realm, council: { ...realm.council, [id]: { ...policy, governor: null } } };
  const unmatched = game.realmEconomy(noGovernor)[index];
  const read = ({ food, gold, care }) => ({ food: round(food), gold: round(gold), care: round(care) });
  return { name: places[index].name, withGovernor: read(matched), withoutGovernor: read(unmatched) };
});

const withBudget = world => ({ ...world, council: Object.fromEntries(Object.entries(world.council)
  .map(([id, policy]) => [id, { ...policy, budget: 8 }])) });
const supplyWorld = withBudget(crowdedRealm);
const unattended = game.settleCampaign(shortage, supplyWorld, start + 72 * hour, true);
const provisions = unattended.decisions.filter(event => event.kind === "provisions");
assert.ok(provisions.length > 0);
assert.ok(provisions.every(event => event.reward.food === 40 && event.cost.gold === 8 && event.delegated));
assert.ok(provisions.every((event, index) => !index || event.at - provisions[index - 1].at >= 24));
assert.equal(game.settleCampaign(unattended, supplyWorld, start + 72 * hour, true), unattended);
const split = [24, 48, 72].reduce((state, hours) => game.settleCampaign(state, supplyWorld, start + hours * hour, true), shortage);
assert.deepEqual(split.decisions, unattended.decisions);
assert.deepEqual(split.stock, unattended.stock);
const noPermission = game.simulateVisit(shortage, crowdedRealm);
assert.equal(noPermission.decisions.length, 0);
const pending = game.mandateProposals(noPermission, crowdedRealm).find(event => event.kind === "provisions");
assert.ok(pending);
const accepted = game.approveMandate(noPermission, crowdedRealm, pending.cityId, pending.kind);
assert.equal(accepted.decisions[0].delegated, false);
assert.equal(game.approveMandate(accepted, crowdedRealm, pending.cityId, pending.kind), accepted);
const protectedState = { ...shortage, reserve: { ...shortage.reserve, gold: 999 } };
assert.equal(game.simulateVisit(protectedState, supplyWorld).decisions.length, 0);
assert.equal(game.approveMandate(protectedState, supplyWorld, pending.cityId, pending.kind), protectedState);
const oldSave = { ...shortage };
delete oldSave.reserve;
delete oldSave.decisions;
assert.deepEqual(game.readCampaign(oldSave, start).reserve, game.defaultReserve);
assert.equal(game.readCampaign(oldSave, start).decisions.length, 0);
assert.deepEqual(game.readCampaign(JSON.parse(JSON.stringify(unattended)), start).decisions, unattended.decisions);
const tenDays = game.settleCampaign(shortage, supplyWorld, start + 240 * hour, true);
assert.equal(tenDays.simulatedHours, 240);
assert.equal(game.settleCampaign(shortage, supplyWorld, start + 40 * 24 * hour, true).simulatedHours, 720);

const aurora = places[1];
const p = aurora.bounds;
const fewerServices = { ...realm, pieces: realm.pieces.filter(piece=>piece.kind!=="garden"||
  piece.x<p.min.x||piece.x>p.max.x||piece.y<p.min.y||piece.y>p.max.y) };
const fair = game.simulateVisit(initial(6), withBudget(fewerServices));
const proposalByMira = fair.decisions.find(event=>event.kind==="fair");
assert.equal(proposalByMira?.satisfaction, 8);
assert.equal(game.simulateVisit(initial(6), withBudget(realm)).decisions.filter(event=>event.kind==="fair").length, 0);
const switchedGovernors = withBudget({ ...fewerServices, council:{...fewerServices.council,
  [places[0].id]:{...fewerServices.council[places[0].id],governor:"mira"},
  [aurora.id]:{...fewerServices.council[aurora.id],governor:"maelis"},
} });
const generalist = game.simulateVisit(initial(6), switchedGovernors).decisions.find(event=>event.kind==="fair");
assert.equal(generalist?.satisfaction, 5);

const surplus = initial(6, { ...game.newCampaign(start).stock, food: 150 });
const barterResult = game.simulateVisit(surplus,withBudget(realm));
const barter = barterResult.decisions.find(event=>event.kind==="barter");
assert.equal(barter?.reward.gold, 6);
assert.equal(barter?.cost.food, 24);
assert.equal(game.simulateVisit(surplus,withBudget({...realm,council:{}})).decisions.length, 0);
assert.equal(game.simulateVisit({...surplus,reserve:{...surplus.reserve,food:190}},withBudget(realm))
  .decisions.some(event=>event.kind==="barter"), false);
assert.equal(game.simulateVisit({...surplus,stock:{...surplus.stock,gold:185}},withBudget(realm))
  .decisions.some(event=>event.kind==="barter"), false);

const auroraStatus = game.cityStatus(fair,game.realmEconomy(fewerServices)[1]);
assert.equal(round(auroraStatus.temporarySatisfaction),8);
assert.ok(auroraStatus.structuralSatisfaction<83&&auroraStatus.satisfaction>83);
const migratedFair = { ...fair, residents:{...fair.residents,[aurora.id]:{
  population:auroraStatus.population,satisfaction:auroraStatus.satisfaction,
}} };
const migratedStatus = game.cityStatus(game.readCampaign(migratedFair,start),game.realmEconomy(fewerServices)[1]);
assert.equal(round(migratedStatus.structuralSatisfaction),round(auroraStatus.structuralSatisfaction));
const monthWithMira = game.settleCampaign(initial(6),withBudget(fewerServices),start+720*hour,true);
const fairsInMonth=monthWithMira.decisions.filter(event=>event.kind==="fair").length;
assert.equal(fairsInMonth,1);
assert.ok(game.welfareWorks(monthWithMira,fewerServices,game.realmEconomy(fewerServices)).some(work=>work.city.id===aurora.id));
assert.equal(game.cityStatus(monthWithMira,game.realmEconomy(fewerServices)[1]).temporarySatisfaction,0);

const noIndustry=realm.pieces.filter(piece=>piece.kind!=="forge"&&piece.kind!=="market");
const routes = {
  repeat:{places,roads,pieces:[...noIndustry],council:{}},
  society:{places:places.slice(0,2),roads:roads.slice(0,1),pieces:[...noIndustry],council:{}},
  economy:{places:places.slice(0,2),roads:roads.slice(0,1),pieces:[...realm.pieces],council:{}},
  expansion:{places,roads,pieces:[...noIndustry],council:{}},
};
for(const world of Object.values(routes)) {
  for(const city of world.places) placeBuilding("garden",city,world.pieces);
}
placeBuilding("fountain",aurora,routes.society.pieces);
placeBuilding("infirmary",aurora,routes.society.pieces);
placeBuilding("forge",aurora,routes.economy.pieces);
placeBuilding("market",aurora,routes.economy.pieces);
for(const city of places) placeBuilding("crop",city,routes.expansion.pieces);

const noble = Object.fromEntries(Object.entries(routes).map(([path,world])=>{
  const state=game.settleCampaign({...initial(6,{food:48,materials:90,gold:50}),rank:"prosperous"},world,start+48*hour,true);
  const economy=game.realmEconomy(world);
  const quote=game.ascensionQuote(state,economy);
  assert.deepEqual(quote.paths.filter(path=>path.ready).map(path=>path.id),path==="repeat"?[]:[path]);
  assert.equal(quote.available,path!=="repeat");
  const ascended=game.celebrateAscension(state,economy);
  assert.equal(ascended.rank,path==="repeat"?"prosperous":"noble");
  if(path!=="repeat") {
    assert.equal(ascended.stock.gold,state.stock.gold-30);
    assert.equal(ascended.stock.materials,state.stock.materials-36);
    assert.equal(world.pieces.find(piece=>piece.kind==="citadel").luxury,"rustic");
  }
  if(path==="society") {
    const briefFestival={...state,residents:{...state.residents,[aurora.id]:{population:12,satisfaction:80,festival:8,heldFair:true}}};
    assert.equal(game.ascensionQuote(briefFestival,economy).available,false);
    assert.deepEqual(game.celebrateAscension(briefFestival,economy),briefFestival);
    const noFood=game.realmEconomy({...world,pieces:world.pieces.filter(piece=>piece.kind!=="crop")});
    assert.equal(game.ascensionQuote(state,noFood).available,false);
  }
  return [path,quote];
}));

assert.equal(game.buildingFamilies.length,30);
assert.equal(new Set(game.buildingFamilies.map(family=>family.variants[0])).size,30);
for(const family of game.buildingFamilies) for(const kind of family.variants) {
  assert.ok(game.buildingCosts[kind]);
  const rule=game.buildingRule(kind);
  assert.ok(rule?.effect && game.supportsLuxury(kind));
  assert.ok(game.buildingUnlocked(kind,rule.unlock));
  assert.ok(game.footprint({kind,facing:0}).x>0);
}
assert.equal(game.buildingUnlocked("barracks","prosperous"),false);
assert.equal(game.governorAvailable("tomas","prosperous",{}),true);
assert.equal(game.governorAvailable("elara","prosperous",{}),false);

const infrastructure = {...realm,pieces:[...realm.pieces]};
placeBuilding("warehouse",aurora,infrastructure.pieces);
placeBuilding("bank",aurora,infrastructure.pieces);
placeBuilding("plaza",aurora,infrastructure.pieces);
placeBuilding("tavern",aurora,infrastructure.pieces);
const originalCapacity=game.capacities(game.realmEconomy(realm));
const expandedCapacity=game.capacities(game.realmEconomy(infrastructure));
assert.equal(expandedCapacity.materials-originalCapacity.materials,45);
assert.equal(expandedCapacity.gold-originalCapacity.gold,35);
const ruralFair=game.mandateProposals(initial(6),infrastructure).find(event=>event.kind==="fair");
assert.equal(ruralFair?.cost.gold,6);
assert.equal(ruralFair?.satisfaction,10);
const celebrationStart={...initial(12,{food:90,materials:90,gold:50}),rank:"prosperous",
  residents:Object.fromEntries(places.map(({id})=>[id,{population:12,satisfaction:82,heldFair:true}]))};
const celebration=game.mandateProposals(celebrationStart,infrastructure).find(event=>event.kind==="celebration");
assert.equal(celebration?.cityId,aurora.id);
const afterCelebration=game.approveMandate(celebrationStart,infrastructure,aurora.id,"celebration");
assert.equal(afterCelebration.stock.gold,44);
assert.equal(afterCelebration.residents[aurora.id].satisfaction,82);
assert.equal(afterCelebration.residents[aurora.id].festival,6);
assert.equal(afterCelebration.history.court.mira.deeds,1);
assert.equal(game.approveMandate(afterCelebration,infrastructure,aurora.id,"celebration"),afterCelebration);
assert.equal(game.simulateVisit(celebrationStart,withBudget(infrastructure)).decisions.some(event=>event.kind==="celebration"),false);
assert.equal(game.readCampaign(JSON.parse(JSON.stringify(afterCelebration)),start).history.cities[aurora.id].celebrated,true);
const disconnectedCapacity=game.capacities(game.realmEconomy({...infrastructure,roads:[]}));
assert.equal(disconnectedCapacity.materials,originalCapacity.materials);
assert.equal(disconnectedCapacity.gold,originalCapacity.gold);

const crafts = {...realm,council:{...realm.council,[aurora.id]:{governor:"tomas",priority:"balanced",budget:8}}};
assert.equal(game.realmEconomy(crafts)[1].materials,6);
const craftProposal=game.mandateProposals(initial(6,{food:48,materials:15,gold:28}),crafts).find(event=>event.kind==="works");
assert.equal(craftProposal?.reward.materials,24);
assert.equal(craftProposal?.cost.gold,8);

const baseRoad=realm.roads.find(road=>road.id===aurora.id);
const paved = {...realm,roads:realm.roads.map(road=>road===baseRoad?{...road,material:"gravel"}:road)};
assert.equal(round(game.realmEconomy(paved)[1].commercialBonus),.6);
assert.deepEqual(game.pavementCost("earth","gravel"),{food:0,materials:14,gold:3});
const talia={...paved,council:{...paved.council,[aurora.id]:{governor:"talia",priority:"trade"}}};
assert.ok(game.realmEconomy(talia)[1].commercialBonus>2);
const anchors=game.roadAnchors(realm.pieces,places);
const join=baseRoad.points.findIndex((_,index)=>{
  if(index===0||index===baseRoad.points.length-1)return false;
  return [baseRoad.points.slice(0,index+1),baseRoad.points.slice(index)]
    .every(points=>!game.roadError({...baseRoad,points},realm.pieces,anchors,places));
});
assert.ok(join>0);
const junction={...paved,roads:[...paved.roads.filter(road=>road.id!==baseRoad.id),
  {...baseRoad,id:"junction-A",material:"stone",points:baseRoad.points.slice(0,join+1)},
  {...baseRoad,id:"junction-B",material:"gravel",points:baseRoad.points.slice(join)},
]};
assert.equal(game.realmEconomy(junction)[1].routeQuality,2);

const marketPieces=paved.pieces.filter(piece=>piece.kind!=="crop"||!game.contains(aurora.bounds,piece));
placeBuilding("crop",places[0],marketPieces);
const marketWorld={...paved,pieces:marketPieces};
const marketStart={...initial(8,{food:90,materials:90,gold:44}),rank:"prosperous"};
const flow=game.cityNetwork(marketStart,game.realmEconomy(marketWorld));
assert.ok(flow.ties.some(tie=>tie.from.id==="capital"&&tie.to.id===aurora.id));
assert.equal(round(flow.cities[1].incoming),2.56);
assert.equal(flow.cities[1].reserve,0);
const cutWorld={...marketWorld,roads:marketWorld.roads.filter(road=>road.id!==aurora.id)};
assert.equal(game.cityNetwork(marketStart,game.realmEconomy(cutWorld)).cities[1].incoming,0);
assert.ok(game.developmentAdvice(marketStart,cutWorld,game.realmEconomy(cutWorld)).some(advice=>
  advice.city.id===aurora.id&&advice.kind==="route"));
assert.ok(game.developmentAdvice(marketStart,realm,game.realmEconomy(realm)).some(advice=>
  advice.title==="Pavimentar a ligação comercial"));
const quote=game.mandateProposals(marketStart,marketWorld).find(event=>event.kind==="market");
assert.equal(quote?.cityId,aurora.id);
const sold=game.approveMandate(marketStart,marketWorld,aurora.id,"market");
assert.equal(sold.stock.food,72);
assert.equal(sold.stock.gold,54);
assert.equal(game.approveMandate(sold,marketWorld,aurora.id,"market"),sold);
assert.equal(game.approveMandate({...marketStart,reserve:{...marketStart.reserve,food:80}},marketWorld,aurora.id,"market").stock.food,90);
assert.ok(!game.simulateVisit(marketStart,withBudget(marketWorld)).decisions.some(event=>event.kind==="market"));
let reunion=game.settleCampaign(marketStart,marketWorld,start+hour,true);
reunion=game.settleCampaign(reunion,cutWorld,start+hour*2,true);
reunion=game.settleCampaign(reunion,marketWorld,start+hour*3,true);
assert.deepEqual(reunion.history.events.filter(event=>event.kind==="network"&&event.city===aurora.id)
  .map(event=>event.value),[0,1]);

const riverside=game.campaignOpening();
const riverCities=game.campaignPlaces([]);
const portFoundation=game.planFoundation({x:37,y:47,name:"Porto do Sol"},riverCities,riverside.pieces,riverside.roads);
assert.ok(!("error" in portFoundation));
riverCities.push(portFoundation.city);
const port={kind:"port",x:33,y:43,facing:0};
assert.equal(game.territoryError(port,portFoundation.pieces,riverCities),"");
const shipping={places:riverCities,pieces:[...portFoundation.pieces,port],roads:[portFoundation.road],council:{}};
assert.equal(game.realmEconomy(shipping)[1].commercialBonus,0);
shipping.roads=[{...portFoundation.road,material:"gravel"}];
assert.equal(game.realmEconomy(shipping)[1].commercialBonus,2);

const isolatedSawmill={kind:"sawmill",x:16,y:38,facing:0};
assert.ok(game.constructionSiteError(isolatedSawmill,[]));
assert.equal(game.constructionSiteError(isolatedSawmill,[{kind:"tree",x:18,y:38,facing:0}]),"");

console.log(JSON.stringify({ neutral: neutral[0], ordinary, keep, switchFocus, singleAbsence: snapshot(singleAbsence, realm), control,
  noble, fairsInMonth, mandates:{ provisions, shortageWithoutMandate:keep[3], shortageWithMandate:snapshot(unattended,supplyWorld),
    specialistFair:proposalByMira, generalistFair:generalist, barter, tenDays:snapshot(tenDays,supplyWorld) } }, null, 2));
