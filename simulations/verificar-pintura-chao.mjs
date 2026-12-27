import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdir,writeFile} from "node:fs/promises";
import {applySharedIntent} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
const dir="reports/kw-pintura-chao";await mkdir(dir,{recursive:true});
await build({stdin:{contents:["valeEconomy","urbanEditor","campaign","foundation","cities","valley"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:process.cwd()},
  bundle:true,platform:"node",format:"esm",outfile:dir+"/game.mjs",define:{"import.meta.env":"{}"}});
const g=await import("../"+dir+"/game.mjs"),time=Date.UTC(2026,11,26,8);
const initial=g.openEconomy(time),places=g.campaignPlaces([]);
const capital=places[0];let a,b,c;
for(let y=capital.bounds.min.y;y<capital.bounds.max.y&&!a;y++)for(let x=capital.bounds.min.x;x<capital.bounds.max.x-2&&!a;x++){
 const cells=[{x,y},{x:x+1,y},{x:x+2,y}];
 if(cells.every(cell=>!g.territoryError({...cell,kind:"house",facing:0},initial.pieces,places)))[a,b,c]=cells;
}
assert.ok(a&&b&&c);
const natural={...a,kind:"tree",facing:0,natural:true};
const planted={...b,kind:"tree",facing:0};
let current={...initial,pieces:[...initial.pieces,natural,planted],campaign:{...initial.campaign,stock:{food:100,materials:100,gold:100}}};
const apply=(intent)=>{
 const local=g.applyEconomyIntent(current,intent,time),remote=applySharedIntent(current,intent,time);
 assert.equal(local.error,undefined,JSON.stringify({intent,error:local.error}));
 assert.deepEqual(remote,local);
 current=local.checkpoint;return current;
};
const grass={type:"urban-edit",mode:"surface",operation:"paint",material:"grass",points:[a,b]};
const poor={...current,campaign:{...current.campaign,stock:{food:0,materials:0,gold:0}}};
assert.equal(g.applyEconomyIntent(poor,grass,time).error,"insufficient_resources");
assert.ok(poor.pieces.includes(natural));
apply(grass);
assert.equal(current.campaign.stock.gold,98);
assert.ok(!current.pieces.includes(natural));
assert.ok(current.pieces.includes(planted));
assert.equal(current.pieces.filter(p=>p.kind==="grass").length,2);
const repeated=g.applyEconomyIntent(current,grass,time);
assert.ok(repeated.error);assert.equal(repeated.checkpoint.campaign.stock.gold,98);
const stone={...grass,material:"stone",points:[a]};
assert.equal(g.applyEconomyIntent(current,stone,time).error,"locked_pavement");
assert.equal(applySharedIntent(current,stone,time).error,"locked_pavement");
assert.equal(g.applyEconomyIntent(current,{type:"build",kind:"marble",...c,facing:0},time).error,"locked_building");
for(const [rank,material,total] of [["prosperous","stone",99],["noble","marble",98],["imperial","inlaid-stone",97]]){
 current={...current,campaign:{...current.campaign,rank}};
 apply({...stone,material});
 assert.equal(current.campaign.stock.materials,total);
}
assert.equal(current.pieces.filter(p=>p.x===a.x&&p.y===a.y&&g.isSurface(p)).length,1);
apply({...grass,points:[a]});
assert.equal(current.campaign.stock.gold,97);
assert.ok(current.pieces.some(p=>p.x===a.x&&p.y===a.y&&p.kind==="grass"));
apply({type:"urban-edit",mode:"street",operation:"paint",material:"road",points:[a]});
assert.ok(!current.pieces.some(p=>p.x===a.x&&p.y===a.y&&p.kind==="grass"));
assert.ok(current.pieces.some(p=>p.x===a.x&&p.y===a.y&&p.kind==="road"));
const blocked=g.applyEconomyIntent(current,{type:"urban-edit",mode:"street",operation:"paint",material:"road",points:[b]},time);
assert.ok(blocked.error);assert.ok(blocked.checkpoint.pieces.includes(planted));
const naturalBuild={...c,kind:"conifers",facing:0,natural:true};
current={...current,pieces:[...current.pieces,naturalBuild]};
apply({type:"build",kind:"house",...c,facing:0});
assert.ok(!current.pieces.includes(naturalBuild));
assert.ok(current.pieces.some(p=>p.kind==="house"&&p.x===c.x&&p.y===c.y));
await writeFile(dir+"/resultado.json",JSON.stringify({pass:true,grassGoldPerLot:1,upgradesOnlyChargeDifference:true,naturalCleared:true,plantedPreserved:true,sharedMatchesLocal:true},null,2));
console.log("PASS grama 1 ouro/lote, árvores naturais liberam obra, árvores plantadas preservadas, sobrepintura cobra diferença, bloqueios de nobreza, repetição e saldo protegido; motor local igual ao compartilhado");
