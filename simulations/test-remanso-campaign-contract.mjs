import assert from "node:assert/strict";
import { build } from "esbuild";

const {outputFiles} = await build({
  stdin: {
    contents: [
      'export * from "./native-app/prototype/sharedValleyReign";',
      'export {sharedValleyGeography} from "./native-app/prototype/sharedValleyGeography";',
      'export {contains, minimumCorridor} from "./native-app/prototype/cities";',
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: "node", format: "esm",
});
const game = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const time = Date.UTC(2026, 11, 4);
const geography = game.sharedValleyGeography("capital-remanso-3d-contract");
const map = game.sharedEconomyMap(geography, 0);
const initial = game.openSharedReign(geography, 0, time);
const [capital] = map.places(initial);
const { min, max } = capital.bounds;
const lots = [];
for (let x = min.x; x <= max.x; x++) {
  for (let y = min.y; y <= max.y; y++) {
    const cell = {x,y};
    if (game.contains(capital.bounds, cell)) lots.push(cell);
  }
}
assert.equal(lots.length, 440);
assert.equal(game.minimumCorridor, 7);
const pose = lots.find(cell => !map.placement({...cell,kind:"house",facing:0}, initial.pieces, [capital]));
assert.ok(pose);
const buildId = "10000000-2000-3000-4000-000000000001";
const result = game.applySharedIntent(initial,{...pose,type:"build",kind:"house",facing:0,editId:buildId}, time,map);
assert.equal(result.error, undefined);
assert.equal(result.checkpoint.pieces.length, initial.pieces.length+1);
const previewOnly = game.applySharedIntent(result.checkpoint,
  {type:"architecture",city:"capital",preference:"imperial"},time,map);
assert.ok(previewOnly.error);
const snapshot = game.publicReign(result.checkpoint,map);
assert.ok(Object.values(snapshot.chunks).flat().some(p => p.x === pose.x && p.y === pose.y && p.kind === "house"));
assert.ok(!/campaign|council|stock|checkpoint/.test(JSON.stringify(snapshot)));
const rollback = game.applySharedIntent(result.checkpoint,{type:"undo-map",id:buildId}, time,map);
assert.equal(rollback.error, undefined);
assert.deepEqual(rollback.checkpoint.pieces, initial.pieces);
assert.deepEqual(rollback.checkpoint.campaign.stock, initial.campaign.stock);
console.log("PASS · projeção pública, 440 lotes, corredor mínimo de 7, permissão de luxo, construção e reembolso pelo comando existente");
