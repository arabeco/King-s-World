import assert from "node:assert/strict";
import { build } from "esbuild";

const {outputFiles}=await build({
  stdin:{contents:[
    'export * from "./native-app/prototype/urbanCurves";',
    'export {planUrbanEdit,urbanCells} from "./native-app/prototype/urbanEditor";',
    'export {key} from "./native-app/prototype/valley";',
    'export {campaignPlaces} from "./native-app/prototype/foundation";',
  ].join("\n"),resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm",
});
const game=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const places=game.campaignPlaces([]);
const first=[{x:10.5,y:18.5},{x:12.4,y:17.55},{x:14.5,y:18.5}];
const second=[{x:12.5,y:16.5},{x:12.35,y:18},{x:12.5,y:20.5}];
const a=game.curveLots(first),b=game.curveLots(second);
const strokeKeys=new Set(a.map(game.key));
const crossing=b.filter(cell=>strokeKeys.has(game.key(cell)));
assert.ok(crossing.length>0&&crossing.length<b.length);
const paint=(cells,pieces,material="stone")=>game.planUrbanEdit("street","paint",material,cells,pieces,[],places);
const firstPlan=paint(a,[]);
assert.equal(firstPlan.error,"");
assert.equal(firstPlan.cost.materials,a.length);
const secondPlan=paint(b,firstPlan.pieces);
assert.equal(secondPlan.error,"");
assert.equal(secondPlan.cost.materials,b.length-crossing.length);
assert.ok(paint(a,firstPlan.pieces).error);

const existing={x:10,y:18,kind:"stone",facing:0};
const original=game.urbanStroke(first,"stone",a,[existing],[]);
assert.ok(!original.lots.some(lot=>game.key(lot)===game.key(existing)));
const joined=game.joinUrbanStroke([{x:10.52,y:18.63},{x:10.42,y:19.6}],[original],[existing]);
assert.ok(Math.hypot(joined[0].x-first[0].x,joined[0].y-first[0].y)<.05);
assert.deepEqual(game.readUrbanStrokes([original]),
  [{...original,points:original.points.map(point=>({x:Math.round(point.x*128)/128,y:Math.round(point.y*128)/128}))}]);
const erased=game.planUrbanEdit("street","erase","stone",[original.lots[0]],firstPlan.pieces,[],places);
assert.equal(erased.error,"");
assert.equal(game.reconcileUrbanStrokes([original],erased.pieces)[0].lots.length,original.lots.length-1);

const house={...a.at(-1),kind:"house",facing:0};
const blocked=paint(a,[house]);
assert.ok(blocked.error);
assert.deepEqual(blocked.pieces,[house]);
assert.equal(blocked.cost.materials,0);
const patio=game.planUrbanEdit("surface","paint","stone",game.urbanCells("surface",[house,house]),[house],[],places);
assert.equal(patio.error,"");
assert.ok(patio.pieces.some(piece=>piece.surface&&piece.x===house.x&&piece.y===house.y));
console.log(JSON.stringify({firstTiles:a.length,crossingTiles:crossing.length,chargedOnSecond:secondPlan.cost.materials,blockedCost:blocked.cost.materials}));
