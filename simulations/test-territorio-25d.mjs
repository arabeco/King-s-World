import assert from "node:assert/strict";
import { build } from "esbuild";

const {outputFiles:[source]}=await build({stdin:{contents:["valley","cities","foundation","campaign","realmVisit","territorialRoads"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm"});
const game=await import("data:text/javascript;base64,"+Buffer.from(source.text).toString("base64"));
const {campaignPlaces,upgradeFoundations,territoryArea,campaignOpening,planFoundation,foundedCity,withValleyGeography}=game;
const seed={version:2,seed:"vale-verificacao-0"};
withValleyGeography(seed,()=>{
  const bare={x:46,y:49,name:"Aurora"};
  const original=[bare];
  const full=upgradeFoundations(original,[],[]);
  assert.deepEqual(original,[bare]);
  assert.deepEqual(full,[{...bare,territory:"full"}]);
  assert.deepEqual(campaignPlaces(full).map(territoryArea),[440,440]);
  assert.equal(upgradeFoundations(full,[],[]),full);
  assert.equal(game.readCampaign({...game.newCampaign(0),foundations:full},0).foundations[0].territory,"full");

  const building={x:bare.x+7,y:bare.y,kind:"house",facing:0};
  assert.equal(upgradeFoundations(original,[building],[]),original,"A expansão não deve absorver uma obra já existente.");
  const second={x:51,y:27,name:"Ponte Nova"};
  const neighbors=[bare,second];
  assert.equal(upgradeFoundations(neighbors,[],[]),neighbors,"Corredores naturais impedem a expansão automática.");

  const opening=campaignOpening(seed);
  const places=campaignPlaces([]);
  const existing={x:17,y:42,name:"Aurora"};
  const legacy=planFoundation(existing,places,opening.pieces,opening.roads);
  assert.ok(!("error" in legacy),JSON.stringify(legacy));
  const records=[existing];
  const piecesBefore=structuredClone(legacy.pieces),routeBefore=structuredClone(legacy.road);
  assert.equal(upgradeFoundations(records,legacy.pieces,[legacy.road]),records,"A cidade ligada continua com reserva legada.");
  assert.equal(territoryArea(foundedCity(existing)),81);
  assert.deepEqual(legacy.pieces,piecesBefore);
  assert.deepEqual(legacy.road,routeBefore);

  const made=planFoundation(full[0],places,opening.pieces,opening.roads);
  assert.ok(!("error" in made),JSON.stringify(made));
  assert.ok(game.reservationGap(made.city.wall,places[0].wall)>=game.minimumCorridor);
  const result=game.shareRealm({places:[...places,made.city],pieces:made.pieces,roads:[made.road],council:{},valleySeed:seed},
    {name:"Vale",sovereign:"",crest:"tower"},undefined,[]);
  assert.equal(result.version,2);
  const visit=game.readRealmVisit(result);
  assert.deepEqual(visit.places.map(territoryArea),[440,440]);
  assert.deepEqual(visit.roads,[made.road]);
});
console.log("PASS · reservas de 440, corredor, migração segura, bloqueios e visita local");
