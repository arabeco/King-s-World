import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createCozyDatabase } from "./lib/cozy-fixture.mjs";
import { loadCozyEngine } from "./lib/load-cozy-engine.mjs";

const db = await createCozyDatabase();
try {
  await db.exec("create schema auth; create function auth.uid() returns uuid language sql as $$select null::uuid$$;");
  for (const file of [
    "11_SQL_PREMIUM_ENTITLEMENTS_PLAYSTORE.sql", "63_SQL_COZY_EXPRESS_ECONOMY.sql",
    "64_SQL_COZY_LATE_JOIN.sql", "65_SQL_COZY_LOBBY.sql", "71_SQL_COZY_PREMIUM_BENEFITS.sql",
    "86_SQL_COZY_REALM_ADVICE.sql", "86_SQL_COZY_REALM_ADVICE.sql",
  ]) {
    await db.exec(await readFile(new URL(`../${file}`, import.meta.url), "utf8"));
  }

  const one = async (sql, args = []) => (await db.query(sql, args)).rows[0];
  const user = async (name) => (await one(
    "insert into users(username, email) values($1, $2) returning id", [name, `${name}@test.invalid`],
  )).id;
  const world = async (name) => (await one(
    "insert into worlds(slug, name) values($1, $1) returning id", [name],
  )).id;
  const join = (account, realm) => db.query(
    "insert into world_players(user_id, world_id) values($1, $2)", [account, realm],
  );
  const free = await user("free");
  const premium = await user("premium");
  const outsider = await user("outsider");
  const first = await world("first");
  const second = await world("second");
  await join(free, first);
  await join(free, second);
  await join(premium, first);
  await db.query(
    "insert into user_entitlements(user_id, provider, product_id, purchase_token, status, expires_at) values($1, 'google_play', 'premium_monthly', 'verified', 'canceled', now()+interval '1 day')",
    [premium],
  );

  const { realmAdviceTopics } = loadCozyEngine("realm-advice");
  const city = {
    id: "capital", capital: true, name: "Cedro", cityBuildings: true, life: { contentment: 30 },
    sectors: { economy: 0, recruitment: 0, administration: 0, society: 0, defense: 0 },
  };
  const state = {
    cities: [city],
    resources: { gold: 30, materials: 15, supplies: 10 },
    orders: [], allianceId: null,
  };
  const topics = realmAdviceTopics(state);
  assert.equal(new Set(topics).size, 10);
  assert.match(topics[0], /Fábrica nível 1 em Cedro custa 150 materiais.*faltam 135/);
  assert.match(topics[1], /Cedro está com 30% de satisfação/);
  assert.match(realmAdviceTopics({ ...state, resources: { ...state.resources, materials: 200 } })[0], /sobram 50 materiais/);
  assert.match(realmAdviceTopics({ ...state, orders: [{ kind: "upgrade", cityId: city.id }] })[0], /já estão na fila/);
  const advice = async (account, realm, id = null) => (await one(
    "select kw_cozy_realm_advice_today($1, $2, $3, $4) value",
    [account, realm, id, id ? JSON.stringify(topics) : null],
  )).value;

  assert.equal(await advice(outsider, first), null);
  const initial = await advice(free, first);
  assert.equal(initial.remaining, 3);
  assert(initial.resetsAt && Date.parse(initial.resetsAt) > Date.now());
  const firstId = randomUUID();
  const firstTip = await advice(free, first, firstId);
  assert.equal(firstTip.sponsorAfter, firstId);
  assert.equal(firstTip.entries[0].tips.length, 2);
  const retry = await advice(free, first, firstId);
  assert.equal(retry.sponsorAfter, null);
  assert.equal(retry.remaining, 2);
  assert.deepEqual(retry.entries, firstTip.entries);
  const additional = await Promise.all(Array.from({ length: 4 }, () => advice(free, second, randomUUID())));
  assert(additional.every(receipt => receipt.sponsorAfter === null));
  assert.equal((await advice(free, second)).entries.length, 2);
  assert.equal((await advice(free, first)).remaining, 0);
  assert.equal((await advice(free, first)).entries.length, 1);

  const paid = await Promise.all(Array.from({ length: 7 }, () => advice(premium, first, randomUUID())));
  assert(paid.every(receipt => receipt.limit === 5 && receipt.sponsorAfter === null));
  const paidFinal = await advice(premium, first);
  assert.equal(paidFinal.entries.length, 5);
  assert.equal(new Set(paidFinal.entries.flatMap(entry => entry.tips)).size, 10);
  await db.query("update user_entitlements set expires_at = now()-interval '1 second' where user_id=$1", [premium]);
  assert.equal((await advice(premium, first)).remaining, 0);
  await db.query("update kw_cozy_realm_advice set advice_day = advice_day - 1 where user_id = $1", [free]);
  assert.equal((await advice(free, first)).remaining, 3);
  assert.equal((await advice(free, first, firstId)).remaining, 3);
  assert.equal((await advice(free, first)).entries.length, 0);
  await db.exec("set role authenticated");
  await assert.rejects(() => advice(free, first), /permission denied/);
  console.log("PASS Conselho: limites grátis e Premium, conta compartilhada entre mundos, nova cota diária, reenvio, patrocínio único e permissões");
} finally {
  await db.close();
}
