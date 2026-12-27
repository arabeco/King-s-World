import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const accounts = {
  host: "c1111111-1111-4111-8111-111111111111",
  guest: "c2222222-2222-4222-8222-222222222222",
};
async function request(user, sql, params = []) {
  return db.transaction(async tx => {
    await tx.exec(user ? "set local role authenticated" : "set local role anon");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [user ?? ""]);
    return (await tx.query(sql, params)).rows[0]?.value;
  });
}
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
  `);
  await db.query("insert into auth.users values ($1),($2)", [accounts.host, accounts.guest]);
  await db.exec(await readFile(new URL("../87_SQL_VALE_ONLINE.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../92_SQL_VALE_SEMENTE_VISITA.sql", import.meta.url), "utf8"));

  const read = user => request(user, "select public.kw_vale_my_cloud() as value");
  const save = (user, layout, revision) => request(user,
    "select public.kw_vale_save($1::jsonb,$2) as value", [JSON.stringify(layout), revision]);
  const publish = (user, snapshot, listed) => request(user,
    "select public.kw_vale_publish($1::jsonb,$2) as value", [snapshot && JSON.stringify(snapshot), listed]);
  const directory = user => request(user, "select public.kw_vale_directory() as value");
  const visit = (user, code) => request(user, "select public.kw_vale_visit($1) as value", [code]);

  assert.equal((await read(accounts.host)).save, null);
  const valleySeed={version:1,seed:"bosque-teste"};
  const layout = { pieces: [], valleySeed, campaign: { stock: { food: 42 } } };
  const saved = await save(accounts.host, layout, 0);
  assert.equal(saved.revision, 1);
  assert.equal((await read(accounts.guest)).save, null);
  await assert.rejects(save(accounts.host, layout, 0), /VALE_SAVE_CONFLICT/);
  assert.equal((await save(accounts.host, layout, 1)).revision, 2);
  await assert.rejects(save(accounts.host, layout, 1), /VALE_SAVE_CONFLICT/);
  await assert.rejects(save(accounts.guest, layout, 1), /VALE_SAVE_CONFLICT/);
  await assert.rejects(save(null, layout, 0), /permission denied/);
  await assert.rejects(request(accounts.guest, "select layout as value from public.kw_vale_saves"), /permission denied/);
  assert.deepEqual((await read(accounts.host)).save.layout, layout);

  const snapshot = { version: 1, valleySeed, identity: { name: "Aurora", sovereign: "Mira", crest: "oak", sound: true },
    pieces: [], cities: [{id:"capital",name:"Capital"}], roads: [], title: "Fundador",
    highlights: ["Uma fundação"], stock: layout.campaign.stock, campaign: layout.campaign };
  const listed = await publish(accounts.host, snapshot, true);
  const [profile] = await directory(accounts.guest);
  assert.equal(profile.identity.name, "Aurora");
  assert.equal(profile.code, listed.code);
  assert.equal((await visit(accounts.guest, listed.code)).title, "Fundador");
  assert.deepEqual((await visit(accounts.guest, listed.code)).valleySeed,valleySeed);
  assert.ok(!("campaign" in await visit(accounts.guest, listed.code)));
  assert.ok(!("stock" in await visit(accounts.guest, listed.code)));
  await assert.rejects(visit(null, listed.code), /permission denied/);
  await assert.rejects(request(accounts.guest, "select snapshot as value from public.kw_vale_visits"), /permission denied/);

  await db.exec(await readFile(new URL("../93_SQL_VALE_GEOGRAFIA_VISITA.sql", import.meta.url), "utf8"));
  const nextSeed={version:2,seed:"vale-geografico"};
  const updated=await publish(accounts.host,{...snapshot,valleySeed:nextSeed},true);
  assert.deepEqual((await visit(accounts.guest,updated.code)).valleySeed,nextSeed);
  const byInvite = await publish(accounts.host, {...snapshot,valleySeed:{version:3,seed:"ignorar"}}, false);
  assert.notEqual(byInvite.code, listed.code);
  assert.deepEqual(await directory(accounts.guest), []);
  assert.equal(await visit(accounts.guest, listed.code), null);
  assert.equal((await visit(accounts.guest, byInvite.code)).identity.name, "Aurora");
  assert.equal((await visit(accounts.guest, byInvite.code)).valleySeed,null);
  await publish(accounts.guest, null, null);
  assert.ok(await visit(accounts.guest, byInvite.code));
  await publish(accounts.host, null, null);
  assert.equal(await visit(accounts.guest, byInvite.code), null);
  assert.equal((await read(accounts.host)).publication, null);
  console.log("PASS cópia privada, revisão concorrente, diretório, convite e revogação");

  await db.exec(await readFile(new URL("../88_SQL_VALE_ALIANCAS.sql", import.meta.url), "utf8"));
  const ally = user => request(user, "select public.kw_vale_alliance_status() as value");
  const act = (user, action, id = null, name = "Pacto do Vale", crest = "oak", member = "Soberano") =>
    request(user, "select public.kw_vale_alliance_act($1,$2,$3,$4,$5) as value", [action,id,name,crest,member]);
  const created = await act(accounts.host, "found");
  const groupId = created.alliance.id;
  assert.deepEqual(created.alliance.members, ["Soberano"]);
  assert.equal((await ally(accounts.guest)).alliance, null);
  await assert.rejects(act(accounts.guest, "accept", groupId), /VALE_ALLIANCE_INVITE/);
  const guestMap = await publish(accounts.guest, snapshot, false);
  await act(accounts.host, "invite", guestMap.code);
  assert.equal((await ally(accounts.guest)).invites[0].id, groupId);
  assert.deepEqual((await act(accounts.guest, "accept", groupId)).alliance.members, ["Soberano","Soberano"]);
  await assert.rejects(act(accounts.guest, "invite", guestMap.code), /VALE_ALLIANCE_LEADER/);
  for(let i=0;i<4;i++) {
    const memberId = "c3333333-3333-4333-8333-33333333333"+i;
    await db.query("insert into auth.users values ($1)", [memberId]);
    const map = await publish(memberId, snapshot, false);
    if(i===3) {
      await assert.rejects(act(accounts.host,"invite",map.code), /VALE_ALLIANCE_FULL/);
    } else {
      await act(accounts.host,"invite",map.code);
      await act(memberId,"accept",groupId);
    }
  }
  await assert.rejects(request(accounts.guest, "select member_id as value from public.kw_vale_alliance_members"), /permission denied/);
  await assert.rejects(ally(null), /permission denied/);
  await act(accounts.host, "leave");
  assert.equal((await ally(accounts.guest)).alliance.leader, true);
  assert.equal((await ally(accounts.host)).alliance, null);
  console.log("PASS alianças, convites, teto de cinco, isolamento e sucessão de liderança");

  await db.exec(await readFile(new URL("../89_SQL_VALE_COMERCIO_INTERNO.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../90_SQL_VALE_PROJETOS_INTERNOS.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../91_SQL_VALE_COOPERACAO.sql", import.meta.url), "utf8"));
  const check = async (sql, args=[]) => (await db.query(sql,args)).rows[0]?.value;
  const initial = JSON.stringify({campaign:{stock:{food:20,materials:30,gold:10}}});
  await db.query("insert into public.kw_vale_economy(owner,checkpoint) values($1,$3),($2,$3)", [accounts.host,accounts.guest,initial]);
  const offerId = "a1234567-1111-4111-8111-000000000001";
  const nextOfferId = "a1234567-1111-4111-8111-000000000002";
  for(const id of [offerId,nextOfferId])await db.query(
    "insert into public.kw_vale_trade_offers(id,sender,recipient,give_resource,give_amount,want_resource,want_amount) values($1,$2,$3,'food',7,'gold',4)",
    [id,accounts.host,accounts.guest]);
  const acceptSql = "select public.kw_vale_commit_trade($1,$2,1,1,$3::jsonb,$3::jsonb,$4,$4) as value";
  await assert.rejects(request(accounts.guest,acceptSql,[offerId,accounts.guest,initial,200]), /permission denied/);
  await assert.rejects(check(acceptSql,[offerId,accounts.host,initial,200]), /VALE_TRADE_NOT_FOUND/);
  await assert.rejects(check(acceptSql,[offerId,accounts.guest,initial,10]), /VALE_TRADE_STORAGE/);
  const storedWhich = owner => check("select checkpoint as value from public.kw_vale_economy where owner=$1", [owner]);
  assert.equal((await storedWhich(accounts.host)).campaign.stock.food,20);
  const ticket = await check(acceptSql,[offerId,accounts.guest,initial,200]);
  assert.deepEqual(await check(acceptSql,[offerId,accounts.guest,initial,200]),ticket);
  await assert.rejects(check(acceptSql,[nextOfferId,accounts.guest,initial,200]), /VALE_TRADE_RETRY/);
  assert.deepEqual((await storedWhich(accounts.host)).campaign.stock,{food:13,materials:30,gold:14});
  assert.deepEqual((await storedWhich(accounts.guest)).campaign.stock,{food:27,materials:30,gold:6});
  await assert.rejects(check("select public.kw_vale_close_offer($1,$2,'cancelled') as value",
    [accounts.guest,nextOfferId]),/VALE_TRADE_CLOSED/);
  await check("select public.kw_vale_close_offer($1,$2,'declined') as value",[accounts.guest,nextOfferId]);
  await assert.rejects(check(acceptSql,[nextOfferId,accounts.guest,initial,200]), /VALE_TRADE_CLOSED/);

  const batch = "d1234567-1111-4111-8111-000000000001";
  const batchSql = "select public.kw_vale_commit_batch($1,$2,2,$3::jsonb,$4::jsonb) as value";
  const currentHost = JSON.stringify(await storedWhich(accounts.host));
  await assert.rejects(request(accounts.host,batchSql,[accounts.host,batch,currentHost,"[null]"]), /permission denied/);
  assert.deepEqual(await check(batchSql,[accounts.host,batch,currentHost,"[null]"]),[null]);
  assert.deepEqual(await check(batchSql,[accounts.host,batch,initial,'["different"]']),[null]);
  assert.deepEqual((await storedWhich(accounts.host)).campaign.stock,{food:13,materials:30,gold:14});

  const projectId = await check("insert into public.kw_vale_projects(alliance,name,food,materials,gold) values($1,'Ponte do Vale',6,0,0) returning id as value",[groupId]);
  const invoice = "a2222222-1111-4111-8111-000000000001";
  const invoice2 = "a2222222-1111-4111-8111-000000000002";
  const contributeSql = "select public.kw_vale_commit_contribution($1,$2,$3,'food',$4,$5,$6::jsonb) as value";
  async function contribution(id, actor, amount, revision) {
    return check(contributeSql,[id,projectId,actor,amount,revision,JSON.stringify(await storedWhich(actor))]);
  }
  await assert.rejects(request(accounts.guest,contributeSql,[invoice,projectId,accounts.guest,3,2,initial]), /permission denied/);
  await assert.rejects(contribution(invoice,accounts.host,3,2), /VALE_PROJECT_MEMBERSHIP/);
  const firstContribution = await contribution(invoice,accounts.guest,3,2);
  assert.deepEqual(await contribution(invoice,accounts.guest,3,2),firstContribution);
  await assert.rejects(contribution(invoice2,accounts.guest,4,3), /VALE_PROJECT_TARGET/);
  assert.ok((await contribution(invoice2,accounts.guest,3,3)).completed);
  assert.equal((await storedWhich(accounts.guest)).campaign.stock.food,21);
  await act(accounts.guest,"leave");
  assert.equal(await check("select name as value from public.kw_vale_project_achievements where owner=$1",[accounts.guest]),"Ponte do Vale");
  console.log("PASS transações internas atômicas, repetição segura, saldo, teto de estoque e legado permanente de projeto");
} finally {
  await db.close();
}

