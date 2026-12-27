import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdir} from "node:fs/promises";
await mkdir("reports/kw-turnos",{recursive:true});
await build({stdin:{contents:['export * from "./native-app/prototype/campaign";','export * from "./native-app/prototype/valeEconomy";','export * from "./native-app/prototype/realmTime";','export * from "./native-app/prototype/foundation";'].join("\n"),resolveDir:process.cwd()},bundle:true,platform:"node",format:"esm",outfile:"reports/kw-turnos/game.mjs",define:{"import.meta.env":"{}"}});
const g=await import("../reports/kw-turnos/game.mjs");
const time=new Date(2026,11,26,23,30).getTime();
const game=g.openEconomy(time);
const realm={...game,places:g.campaignPlaces([])};
const offline={...game.campaign,turnBased:true};
const paused=g.settleCampaign(offline,realm,time+72*3600000,true);
assert.deepEqual(paused.stock,offline.stock);
assert.equal(paused.simulatedHours,0);
let next=offline;
for(let i=1;i<=3;i++){
 next=g.simulateVisit(next,realm);
 assert.equal(next.simulatedHours,i*8);
 assert.deepEqual(g.realmTime(next),{day:i===3?2:1,time:i===3?"00:00":i===2?"16:00":"08:00"});
}
const continuous=g.settleCampaign(game.campaign,realm,time+24*3600000);
for(const key of ["food","materials","gold"])assert.ok(Math.abs(next.stock[key]-continuous.stock[key])<1e-6);
assert.equal(g.readCampaign(JSON.parse(JSON.stringify(next)),time).turnBased,true);
assert.deepEqual(g.realmTime(game.campaign,time+3600000),{day:2,time:"00:30"});
console.log("PASS tempo offline pausado, turnos de 8h, virada de dia, produção equivalente e save persistente; online em horário real");

const long=g.settleCampaign(game.campaign,realm,time+72*3600000);
assert.equal(g.realmTime(long,time+72*3600000).day,4);
console.log("PASS calendário mantém a origem após ausência longa");

const shared=g.settleEconomy({...game,campaign:offline},time+3600000,{places:()=>realm.places});
assert.equal(shared.campaign.turnBased,false);
assert.equal(shared.campaign.simulatedHours,1);
console.log("PASS mundo compartilhado sempre mantém relógio real");
