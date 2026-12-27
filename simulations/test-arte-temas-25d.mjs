import assert from "node:assert/strict";
import { build } from "esbuild";

const {outputFiles}=await build({
  stdin:{contents:[
    'export * from "./native-app/prototype/architecturalSprites";',
    'export {buildingRules} from "./native-app/prototype/buildingCatalog";',
    'export {footprint,cellsOf} from "./native-app/prototype/valley";',
  ].join("\n"),resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm",
});
const art=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const piece=Object.freeze({kind:"townhouse",luxury:"prosperous",stage:"developed",x:11.125,y:12.25,facing:1,turn:3});
const base={
  kind:piece.kind,luxury:piece.luxury,theme:art.medievalTheme,perspective:art.spritePerspective,lighting:art.spriteLighting,
  footprint:art.footprint({...piece,facing:0}),widthInLots:2.15,
  views:[0,1,2,3].map(index=>({asset:"base-"+index+".webp",anchor:{x:.5,y:.62}})),
};
const alternate={...base,theme:"teste-tema",views:base.views.map(view=>({...view,asset:"teste-"+view.asset}))};
const before={...piece};
const stats=structuredClone(art.buildingRules[piece.kind]);
const lots=art.cellsOf(piece);
assert.equal(art.resolveArchitecturalSprites([base,alternate],piece,"teste-tema").views[piece.turn].asset,"teste-base-3.webp");
assert.equal(art.resolveArchitecturalSprites([base,alternate],piece,"desconhecido"),base);
assert.equal(art.resolveArchitecturalSprites([base,alternate],{...piece,luxury:"imperial"}),undefined);
const paired={...alternate,reuse:"paired",views:[
  alternate.views[0],alternate.views[1],{...alternate.views[1],mirror:true},{...alternate.views[0],mirror:true},
]};
const symmetric={...alternate,reuse:"symmetric",views:Array(4).fill(alternate.views[0])};
assert.ok(art.compatibleSpriteSet(paired));
const calibrated={...paired,views:paired.views.map((view,index)=>index===1||index===2?{...view,widthScale:.73}:view)};
assert.ok(art.compatibleSpriteSet(calibrated));
assert.equal(art.compatibleSpriteSet({...calibrated,views:calibrated.views.map((view,index)=>
  index===2?{...view,widthScale:.9}:view)}),false);
assert.equal(art.compatibleSpriteSet({...calibrated,views:calibrated.views.map(view=>({...view,widthScale:0}))}),false);
assert.ok(art.compatibleSpriteSet(symmetric));
const field={...symmetric,kind:"crop",footprint:{x:2,y:2},views:symmetric.views.map((view,turn)=>
  turn%2===1?{...view,mirror:true}:view)};
assert.ok(art.compatibleSpriteSet(field));
assert.equal(art.compatibleSpriteSet({...field,views:[field.views[0],field.views[0],...field.views.slice(2)]}),false);
assert.equal(art.resolveArchitecturalSprites([base,paired],piece,alternate.theme),paired);
assert.equal(art.compatibleSpriteSet({...paired,kind:"citadel",footprint:{x:5,y:5}}),false);
assert.equal(art.compatibleSpriteSet({...symmetric,kind:"forge",footprint:{x:2,y:1}}),false);
assert.equal(art.compatibleSpriteSet({...paired,views:[paired.views[0],paired.views[1],paired.views[1],paired.views[0]]}),false);
for(const malformed of [
  {...alternate,footprint:{...alternate.footprint,x:2}},
  {...alternate,views:alternate.views.slice(0,3)},
  {...alternate,views:alternate.views.map((view,index)=>index===3?{...view,anchor:{x:.5,y:.72}}:view)},
  {...alternate,views:alternate.views.map(view=>({...view,asset:"repetido.webp"}))},
]){
  assert.equal(art.compatibleSpriteSet(malformed),false);
  assert.equal(art.resolveArchitecturalSprites([malformed,base],piece,alternate.theme),base);
}
assert.deepEqual(piece,before);
assert.deepEqual(art.buildingRules[piece.kind],stats);
assert.deepEqual(art.cellsOf(piece),lots);
console.log("PASS · troca de tema independente, quatro arquivos, pivô, área e fallback medieval");
