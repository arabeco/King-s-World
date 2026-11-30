import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCozyFoundingDatabase} from './lib/cozy-founding-fixture.mjs';

const db = await createCozyFoundingDatabase({persistent:true});
const sql = file => readFile(new URL(`../${file}`,import.meta.url),'utf8');
try {
  await db.exec(await sql('83_SQL_COZY_CITY_BUILDINGS.sql'));
  const create = async (name, mode='normal') => {
    const {rows:[owner]}=await db.query('insert into users(username,email) values($1,$2) returning id',
      [name,`${name}@test.invalid`]);
    const {rows:[{world}]}=await db.query('select kw_cozy_create_persistent($1,$2,$3) as world',[owner.id,name,mode]);
    return world.id;
  };
  const existing = await create('existente');
  const migration = await sql('85_SQL_COZY_PUBLIC_WORLDS.sql');
  await db.exec(migration);
  await db.exec(migration);
  const next = await create('seguinte');
  const spare = await create('reserva');
  const fast = await create('expresso','express');
  const listed = async id => (await db.query('select listed from kw_cozy_lobby_settings where world_id=$1',[id])).rows[0].listed;
  const open = id => db.query('select kw_cozy_open_public_world($1)',[id]);

  assert.equal(await listed(existing),true);
  assert.equal(await listed(next),false);
  await assert.rejects(open(next),/COZY_PUBLIC_WORLD_HAS_VACANCIES/);
  await assert.rejects(open(fast),/COZY_PUBLIC_WORLD_INELIGIBLE/);
  await db.query('update worlds set player_cap=1 where id=$1',[existing]);
  const {rows:[returning]}=await db.query(
    "update world_players set joined_at=now()-interval '365 days' where world_id=$1 returning id,user_id",
    [existing]);
  const {rows:[{id: outsider}]}=await db.query(
    "insert into users(username,email) values('visitante','visitante@test.invalid') returning id");
  await assert.rejects(db.query('select kw_cozy_join(w.id,$2,w.join_code) from worlds w where w.id=$1',
    [existing,outsider]),/COZY_WORLD_FULL/);
  const {rows:[{id: originalSlot}]}=await db.query('select kw_cozy_join($1,$2,null) as id',[existing,returning.user_id]);
  assert.equal(originalSlot,returning.id);
  await db.exec('set role authenticated');
  try { await assert.rejects(open(next),/permission denied/); }
  finally { await db.exec('reset role'); }

  await db.exec('set role service_role');
  let winner;
  try {
    const outcomes = await Promise.allSettled([open(next),open(spare)]);
    assert.equal(outcomes.filter(result=>result.status==='fulfilled').length,1);
    assert.match(outcomes.find(result=>result.status==='rejected').reason.message,/COZY_PUBLIC_WORLD_HAS_VACANCIES/);
    winner = outcomes[0].status==='fulfilled' ? next : spare;
    await open(winner);
    assert.equal(await listed(winner),true);
  } finally { await db.exec('reset role'); }
  await db.query('update worlds set player_cap=1 where id=$1',[winner]);
  const afterRelease = await create('depois-da-ascensao');
  await db.query('update world_players set cozy_released=true,status=\'archived\' where world_id=$1',[existing]);
  await assert.rejects(open(afterRelease),/COZY_PUBLIC_WORLD_HAS_VACANCIES/);
  await db.exec("update kw_cozy_lobby_settings set listed=false");
  await open(afterRelease);
  assert.equal(await listed(afterRelease),true);
  console.log('PASS public Cozy opening: migration replay, retained listings, aged membership, vacancy limits, service-only opening and release.');
} finally {
  await db.close();
}
