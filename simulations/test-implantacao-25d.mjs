import assert from "node:assert/strict";
import { build } from "esbuild";

const {outputFiles}=await build({
  stdin:{contents:[
    'export * from "./native-app/prototype/placementGeometry";',
    'export {cellsOf,placementError,footprint,riverBank} from "./native-app/prototype/valley";',
    'export {clearNaturalGrowth,territoryError} from "./native-app/prototype/cities";',
    'export {campaignPlaces} from "./native-app/prototype/foundation";',
    'export {applyEconomyIntent,openEconomy} from "./native-app/prototype/valeEconomy";',
    'export {shareRealm,readRealmVisit} from "./native-app/prototype/realmVisit";',
    'export {roadError} from "./native-app/prototype/territorialRoads";',
  ].join("\n"),resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm",
});
const game=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const home=(x,y)=>({x,y,kind:"house",facing:0});
assert.deepEqual(game.canonicalPlacement({x:15.128,y:15.5}),{x:15.125,y:15.5});
assert.deepEqual(game.canonicalPlacement({x:15.17,y:15.58},true),{x:15.125,y:15.625});
assert.equal(game.isPlacementCoordinate(15.125),true);
assert.equal(game.isPlacementCoordinate(15.124),false);
const size={x:1,y:1};
const a=game.footprintBounds({x:15.25,y:15.5},size);
const adjoining=game.footprintBounds({x:16.25,y:15.5},size);
assert.equal(game.footprintsOverlap(a,adjoining),false);
assert.equal(game.footprintsOverlap(a,game.footprintBounds({x:16.24,y:15.5},size)),true);
assert.deepEqual(game.lotsTouched(a),[{x:15,y:15},{x:15,y:16},{x:16,y:15},{x:16,y:16}]);
assert.deepEqual(game.cellsOf(home(15,15)),[{x:15,y:15}]);
assert.deepEqual(game.footprint({...home(15,15),kind:"forge",facing:1}),{x:1,y:2});
assert.deepEqual(game.recenterFootprint({x:15.25,y:15.5},{x:1,y:2},{x:2,y:1}),{x:14.75,y:16});
assert.equal(game.placementError(home(16.25,15.5),[home(15.25,15.5)]),"");
assert.equal(game.placementError(home(16.2,15.5),[home(15.25,15.5)]),"Este espaço já está ocupado.");
assert.match(game.placementError(home(-.25,15),[]),/dentro do vale/);
const nearRiver=game.canonicalPlacement({x:game.riverBank(16.5,-1)-.96,y:16.5});
assert.match(game.placementError(home(nearRiver.x,nearRiver.y),[]),/em terra/);
assert.equal(game.placementError(home(15,15),[{x:15,y:15,kind:"stone",facing:0,surface:true}]),"");
const route={id:"linha",material:"earth",points:[{x:12.1,y:22.1},{x:14.1,y:22.1}]};
assert.equal(game.roadError(route,[home(13.25,22.25)],[],[]),"");
assert.match(game.roadError({...route,points:route.points.map(p=>({...p,y:22.5}))},[home(13.25,22.25)],[],[]),/Contorne/);
const places=game.campaignPlaces([]);
assert.equal(game.territoryError(home(15.25,15.5),[],places),"");
assert.match(game.territoryError(home(60.25,15.5),[],places),/dentro da muralha/);
const tree={x:16,y:15,kind:"tree",facing:0,natural:true};
assert.deepEqual(game.clearNaturalGrowth(home(15,15),[tree],places),[tree]);
assert.deepEqual(game.clearNaturalGrowth(home(15.25,15),[tree],places),[]);
const now=Date.UTC(2026,11,5);
const reign=game.openEconomy(now);
const rejected=game.applyEconomyIntent(reign,{...home(15.25,15),type:"build"},now);
assert.equal(rejected.error,"invalid_cell");
assert.deepEqual(rejected.checkpoint.campaign.stock,reign.campaign.stock);
const visitor={name:"Vale",sovereign:"",crest:"oak"};
const localPieces=[home(15.25,15.5),home(16.25,15.5)];
const portrait=game.shareRealm({places,pieces:localPieces,roads:[],council:{}},visitor,undefined,[]);
assert.equal(portrait.version,2);
assert.deepEqual(game.readRealmVisit(portrait).pieces.map(({x,y})=>({x,y})),localPieces.map(({x,y})=>({x,y})));
assert.throws(()=>game.readRealmVisit({...portrait,version:1}),/Construção inválida/);
const oldPortrait=game.shareRealm({places,pieces:[home(15,15)],roads:[],council:{}},visitor,undefined,[]);
assert.equal(oldPortrait.version,1);
assert.equal(game.readRealmVisit(oldPortrait).pieces[0].x,15);
console.log("PASS · contato nas bordas, sobreposição fracionária, pavimento, limite, vegetação e rejeição econômica do comando ainda legado");
