import assert from "node:assert/strict";
import { loadCozyEngine } from "./lib/load-cozy-engine.mjs";

const engine = loadCozyEngine();
const { resourceAreaId } = loadCozyEngine("areas");
const { hexDistance } = loadCozyEngine("exploration-route");
const { sanctuaryAt } = loadCozyEngine("landmarks");
const dayMs = 86_400_000;
const startsAt = 1_800_000_000_000;
const joinsAt = startsAt + 365 * dayMs;
const world = {
  id: "cozy-habitado-9", mode: "classic", status: "running", startsAt,
  economyVersion: 3, influenceVersion: 2, foundingOnboarding: true,
  persistent: true, cityBuildings: true,
};

let shared = engine.createCozyShared(world);
const coord = ({ q, r }) => ({ q, r });
const tileId = ({ q, r }) => `${q},${r}`;
const tiles = state => engine.getCozyTiles(state, shared, world);
const computed = (state, now) => engine.getCozyComputed(state, shared, world, now);
function act(state, action, now) {
  const next = engine.applyCozyAction(state, shared, world, action, now);
  shared = next.shared;
  return next.state;
}
function settle(state, now) {
  const next = engine.settleCozyState(state, shared, world, now);
  shared = next.shared;
  return next.state;
}
function prepare(state, now) {
  state = act(state, { type: "king_choose", profileId: "builder", nickname: state.playerName }, now);
  state = act(state, { type: "counselor", slot: 0, counselorId: "helena" }, now);
  return act(state, { type: "counselor", slot: 1, counselorId: "bento" }, now);
}
function found(state, site, now) {
  return act(state, { type: "found_capital", ...site, name: state.playerName }, now);
}
function occupyReserve(state, site) {
  state = act(state, { type: "explore", ...site }, startsAt);
  const surveyAt = state.orders.find(order => order.kind === "explore").arrivesAt;
  return act(settle(state, surveyAt), { type: "area_annex", ...site }, surveyAt);
}

const occupiedSite = { q: -31, r: 28 };
const residentSite = { q: -28, r: 28 };
const occupiedGold = { q: -36, r: 26 };
const occupiedMaterials = { q: -33, r: 23 };
const goldId = resourceAreaId(occupiedGold, "gold");
const materialsId = resourceAreaId(occupiedMaterials, "materials");
let aurora = found(prepare(engine.createCozyState(world, "Vizinho 26", "Aurora", startsAt), startsAt), occupiedSite, startsAt);
let boreal = found(prepare(engine.createCozyState(world, "Vizinho 15", "Boreal", startsAt), startsAt), residentSite, startsAt);

aurora = occupyReserve(aurora, occupiedGold);
boreal = occupyReserve(boreal, occupiedMaterials);
aurora = settle(aurora, joinsAt);
boreal = settle(boreal, joinsAt);
const occupiedReserves = [[goldId, aurora], [materialsId, boreal]];
const reservesBefore = new Map();
for (const [id, neighbor] of occupiedReserves) {
  const reserve = structuredClone(shared.areas[id]);
  assert.deepEqual(reserve.owners, [neighbor.playerId]);
  assert(reserve.reserve.remaining > 0);
  reservesBefore.set(id, reserve);
}

let now = joinsAt;
let state = engine.createCozyState(world, "Chegante", "Cedro", now);
const action = value => { state = act(state, value, now); };
const advance = time => { now = time; state = settle(state, now); };
assert.equal(computed(state, now).day, 366);
assert.equal(computed(state, now).influence.total, 0);
assert.deepEqual(state.resources, { gold: 350, materials: 1800, supplies: 500 });
assert.equal(state.cities.length, 0);
assert.equal(state.hordesWon, 0);
state = prepare(state, now);
assert(!tiles(state).some(tile => tile.id === tileId(occupiedSite)));
assert.throws(() => found(state, occupiedSite, now), /terreno mudou/);
const capitalSite = tiles(state).find(tile => tile.foundation?.canFound);
assert(capitalSite, "O mundo habitado ainda deve oferecer uma capital");
state = found(state, coord(capitalSite), now);
const capital = state.cities[0];
assert(capital.cityBuildings);
assert.deepEqual(state.resources, { gold: 350, materials: 1800, supplies: 500 });
assert.equal(state.heroes.length, 0);
assert([aurora, boreal].every(neighbor => hexDistance(capital, neighbor.cities[0]) <= 6));

// Only the audit copy sees every starting tile. The newcomer must still explore.
const nearby = tiles(state).filter(tile => tile.distance <= 4);
const audit = { ...state, explored: nearby.map(tile => tile.id) };
const auditedTiles = tiles(audit);
const resourceTiles = auditedTiles.filter(tile => tile.distance <= 4 && ["gold", "materials"].includes(tile.kind));
assert.deepEqual(new Set(resourceTiles.map(tile => tile.area?.id)), new Set(reservesBefore.keys()));
assert(resourceTiles.every(tile => tile.area.owners.length && !tile.area.canCollect));

const colonySite = auditedTiles.find(tile => tile.distance === 3 && tile.foundation?.canFound &&
  nearby.some(startingTile => startingTile.id === tile.id && !startingTile.revealed && startingTile.terrainVisible));
assert(colonySite);
action({ type: "research", research: "economy" });
assert.equal(state.resources.gold, 150);
assert.throws(() => action({ type: "hire", role: "administrator" }), /ouro/);
action({ type: "explore", ...occupiedGold });
advance(state.orders.find(order => order.kind === "explore").arrivesAt);
assert.throws(() => action({ type: "collect", ...occupiedGold }), /Anexe a área/);
assert.throws(() => action({ type: "area_annex", ...occupiedGold }), /já pertence a outro reino/);

const departure = now;
const suppliesBeforeTrade = state.resources.supplies;
action({ type: "trade_route" });
assert.equal(state.resources.supplies, suppliesBeforeTrade - 60);
const caravan = state.orders.find(order => order.tradeRoute);
assert.equal(caravan.arrivesAt - departure, 12 * 60 * 60 * 1000);
advance(caravan.arrivesAt - 1);
assert.equal(state.resources.gold, 150);
advance(caravan.arrivesAt);
assert.equal(state.resources.gold, 300);
advance(caravan.arrivesAt);
assert.equal(state.resources.gold, 300, "Reler o mesmo retorno não duplica o ouro");

action({ type: "hire", role: "administrator" });
const hero = state.heroes[0];
action({ type: "explore", ...coord(colonySite) });
advance(state.orders.find(order => order.kind === "explore").arrivesAt);
assert(tiles(state).find(tile => tile.id === colonySite.id)?.foundation?.canFound);
action({ type: "found_city", ...coord(colonySite), heroId: hero.id });
advance(state.orders.find(order => order.foundation).arrivesAt);
assert.equal(state.cities.length, 2);
assert.equal(state.cities[0].heroId, null);
assert.equal(state.cities[1].heroId, hero.id);
assert.equal(state.heroes[0].cityId, state.cities[1].id);
for (const [id, neighbor] of occupiedReserves) {
  const before = reservesBefore.get(id);
  const after = shared.areas[id];
  assert.equal(after.reserve.remaining, before.reserve.remaining);
  assert.deepEqual(after.owners, before.owners);
  assert.deepEqual(after.ownerCities, before.ownerCities);
  assert.equal(shared.claims[tileId(neighbor.cities[0])].playerId, neighbor.playerId);
}
console.log(`PASS Cozy habitado: entrada no dia 366, dois vizinhos, reservas próximas de ouro e materiais ocupadas e segunda cidade em ${((now - joinsAt) / 3_600_000).toFixed(1)} horas simuladas.`);

// Leave with paid orders and unread letters in a kingdom built through the normal actions.
advance(Math.max(now, state.nextTradeAt));
action({ type: "trade_route" });
advance(state.orders.find(order => order.tradeRoute).arrivesAt);
advance(Math.max(now + 7 * dayMs, state.nextTradeAt));
action({ type: "trade_route", trips: 2 });
action({ type: "plan_city_works", cityId: capital.id, works: [
  { sector: "economy", level: 0 }, { sector: "defense", level: 0 },
] });
action({ type: "research", research: "exploration" });
const scout = tiles(state).find(tile => !tile.revealed && tile.terrainVisible && !sanctuaryAt(tile));
assert(scout);
action({ type: "explore", ...coord(scout) });

const beforeLeave = structuredClone(state);
const startView = computed(state, now);
const pendingOrders = state.orders.length;
const expectedGold = state.resources.gold + state.orders
  .filter(order => order.tradeRoute).reduce((total, order) => total + order.cargo.gold, 0);
assert(startView.decree);
assert.equal(Object.keys(beforeLeave.decisionInbox.cities).length, 2);
assert.equal(pendingOrders, 6);
const comesBackAt = now + 365 * dayMs;
advance(comesBackAt);
const returnView = computed(state, now);
assert.equal(returnView.day - startView.day, 365);
assert.equal(returnView.readOnly, false);
assert.equal(state.playerId, beforeLeave.playerId);
assert.deepEqual(state.king, beforeLeave.king);
assert.deepEqual(state.army, beforeLeave.army);
assert.deepEqual(state.heroes, beforeLeave.heroes);
assert.deepEqual(state.cities.map(city => city.id), beforeLeave.cities.map(city => city.id));
for (const city of state.cities) {
  const original = beforeLeave.cities.find(previous => previous.id === city.id);
  assert.equal(city.life.contentment, original.life.contentment);
  assert.equal(returnView.cityLife[city.id].daysToRupture, null);
  assert.equal(shared.claims[tileId(city)].playerId, state.playerId);
}
assert.equal(state.cities[0].sectors.economy, 1);
assert.equal(state.cities[0].sectors.defense, 1);
assert.equal(state.research.exploration, 1);
assert(state.explored.includes(scout.id));
assert.equal(state.resources.gold, expectedGold);
assert(state.resources.materials > beforeLeave.resources.materials);
assert(state.resources.supplies > beforeLeave.resources.supplies);
assert.equal(state.orders.length, 0);
assert.equal(state.pendingDefenseDay, undefined);
assert.deepEqual(returnView.decree, startView.decree);
assert.deepEqual(state.decisionInbox.cities, beforeLeave.decisionInbox.cities);
assert.deepEqual(engine.settleCozyState(state, shared, world, comesBackAt), {state, shared});
action({ type: "upgrade", cityId: state.cities[1].id, sector: "economy" });
console.log("PASS volta após 365 dias: duas cidades, tropas, soberano e cartas preservados, seis ordens concluídas, produção acumulada e nova obra disponível.");
