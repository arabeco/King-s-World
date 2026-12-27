import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const {outputFiles}=await build({
  stdin:{
    contents:['export * from "./native-app/prototype/valeEconomy";',
      'export {buildingCosts} from "./native-app/prototype/campaign";',
      'export {territoryError,cities} from "./native-app/prototype/cities";'].join("\n"),
    resolveDir:fileURLToPath(new URL("../",import.meta.url)),
  },
  bundle:true,write:false,platform:"node",format:"esm",
});
const game=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const time=Date.UTC(2026,11,1);
const original=game.openEconomy(time);
assert.equal(original.campaign.stock.gold,28);
const invalid=game.applyEconomyIntent(original,{type:"credit",stock:{gold:500000}},time);
assert.deepEqual(invalid.checkpoint.campaign.stock,original.campaign.stock);
assert.ok(invalid.error);
const locked=game.applyEconomyIntent(original,{type:"build",kind:"university",x:14,y:12,facing:0,rank:"imperial"},time);
assert.equal(locked.error,"locked_building");
const {min,max}=game.cities[0].bounds;
const lots=[];
for(let x=min.x;x<=max.x;x++)for(let y=min.y;y<=max.y;y++){
  const lot={x,y,kind:"house",facing:0};
  if(!game.territoryError(lot,original.pieces))lots.push(lot);
}
assert.ok(lots.length>0);
const tree={x:lots[0].x,y:lots[0].y,kind:"tree",facing:0};
const wild={...original,pieces:[...original.pieces,{...tree,natural:true}]};
const cleared=game.applyEconomyIntent(wild,{type:"build",...lots[0]},time);
assert.equal(cleared.error,undefined);
assert.equal(cleared.checkpoint.pieces.some(p=>p.kind==="tree"&&p.x===tree.x&&p.y===tree.y),false);
const planted=game.applyEconomyIntent(original,{type:"build",...tree,natural:true},time);
assert.equal(planted.error,undefined);
assert.equal(planted.checkpoint.pieces.at(-1).natural,undefined);
assert.ok(game.applyEconomyIntent(planted.checkpoint,{type:"build",...lots[0]},time).error);
const carried=game.applyEconomyIntent(original,{type:"build",...lots[0],luxury:"imperial",price:0,stock:{materials:10000}},time);
assert.equal(carried.error,undefined);
assert.equal(carried.checkpoint.pieces.length,original.pieces.length+1);
assert.equal(carried.checkpoint.campaign.stock.materials,90-game.buildingCosts.house.materials);
assert.equal(carried.checkpoint.pieces.at(-1).luxury,undefined);
assert.ok(game.applyEconomyIntent(carried.checkpoint,{type:"build",...lots[0]},time).error);
const poor={...original,campaign:{...original.campaign,stock:{food:0,materials:0,gold:0}}};
assert.equal(game.applyEconomyIntent(poor,{type:"build",...lots[0]},time).error,"insufficient_resources");
const advance=game.settleEconomy(original,time+8*3600000);
assert.equal(advance.campaign.simulatedHours,8);
assert.notDeepEqual(advance.campaign.stock,original.campaign.stock);
assert.deepEqual(game.settleEconomy(advance,time-100).campaign,advance.campaign);
assert.ok(game.applyEconomyIntent(original,{type:"ascend",rank:"imperial"},time).error);
console.log("PASS base de economia confiável, relógio, custo, lote, saldo e ascensão");

