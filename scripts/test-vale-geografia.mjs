import {prepareExpansion} from "../simulations/lib/expansion-fixture.mjs";
import assert from "node:assert/strict";
import { build } from "esbuild";
const {outputFiles:[source]}=await build({stdin:{contents:["valley","valleyGeography","cities","foundation","valeEconomy","territorialRoads"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:process.cwd()},bundle:true,write:false,platform:"node",format:"esm"});
const game=await import("data:text/javascript;base64,"+Buffer.from(source.text).toString("base64"));
const {withValleyGeography,riverBank,placementError,campaignOpening,planFoundation,campaignPlaces,planGateRoute,roadAnchors}=game;
const signature=seed=>withValleyGeography(seed,()=>JSON.stringify({pond:game.pond,river:[3,16,27,42,55].flatMap(y=>[-1,1].map(side=>riverBank(y,side)))}));
const old=signature(undefined);
assert.equal(signature({version:1,seed:"iguais"}),old);
const signatures=new Set();
const widths=new Set(),directions=new Set();
const now=Date.UTC(2026,11,2);
const tokens=["91ca3e90-08d6-432e-ab62-719353e11a3d","b2bc3047-4561-4912-a2be-98598271fa17"];
for(let i=0;i<16;i++){
  const seed={version:2,seed:"vale-verificacao-"+i};
  signatures.add(signature(seed));
  let checkpoint=game.openEconomy(now,seed);
  assert.deepEqual(checkpoint,game.openEconomy(now,seed));
  withValleyGeography(seed,()=>{
    const realm=campaignOpening(seed),places=campaignPlaces([]);
    assert.ok(!realm.pieces.some((piece,j)=>placementError(piece,realm.pieces.slice(0,j),false)),seed.seed);
    const sites=[[17,42],[43,16],[58,30],[46,23],[42,37],[17,53]];
    const legal=sites.find(([x,y])=>!("error" in planFoundation({x,y,name:"Aurora"},places,realm.pieces,realm.roads)));
    assert.ok(legal,"fundação disponível para "+seed.seed);

    assert.equal(game.applyEconomyIntent(checkpoint,{type:"found",x:legal[0],y:legal[1],name:"Aurora"},now).error,"foundation_unprepared");
    checkpoint=prepareExpansion(checkpoint);
    const open=game.applyEconomyIntent(checkpoint,{type:"found",x:legal[0],y:legal[1],name:"Aurora"},now);
    assert.equal(open.error,undefined);
    if(i===0){
      checkpoint=open.checkpoint;
      const [cell]=Array.from({length:25},(_,n)=>({x:9+n%5,y:18+Math.floor(n/5)}))
        .filter(cell=>!placementError({...cell,kind:"stone",facing:0,surface:true},checkpoint.pieces)&&game.cityAt(cell));
      assert.ok(cell);
      assert.equal(game.applyEconomyIntent(checkpoint,{type:"urban-edit",mode:"surface",operation:"paint",material:"stone",points:[cell]},now).error,"locked_pavement");
      checkpoint={...checkpoint,campaign:{...checkpoint.campaign,rank:"prosperous"}};
      const edited=game.applyEconomyIntent(checkpoint,{type:"urban-edit",mode:"surface",operation:"paint",material:"stone",points:[cell],editId:tokens[0]},now);
      assert.equal(edited.error,undefined);
      assert.equal(edited.checkpoint.campaign.stock.materials,checkpoint.campaign.stock.materials-1);
      const wrong=game.applyEconomyIntent(edited.checkpoint,{type:"undo-map",id:tokens[1]},now);
      assert.ok(wrong.error);
      const rolled=game.applyEconomyIntent(edited.checkpoint,{type:"undo-map",id:tokens[0]},now);
      assert.deepEqual(rolled.checkpoint.pieces,checkpoint.pieces);
      assert.deepEqual(rolled.checkpoint.campaign.stock,checkpoint.campaign.stock);
      assert.ok(game.applyEconomyIntent(rolled.checkpoint,{type:"undo-map",id:tokens[0]},now).error);
    }
    for(let y=2;y<game.SIZE-2;y++)for(let x=22;x<39;x++)for(const facing of [0,1]){
      const bridge={x,y,kind:"bridge",facing,adaptive:true};
      const span=game.crossingSpan(bridge,facing);
      if(span===undefined||placementError(bridge,realm.pieces))continue;
      const ends=roadAnchors([bridge],[]);
      const route={id:"bridge-test",material:"earth",points:ends};
      if(game.roadError(route,[bridge],ends,[]))continue;
      widths.add(span);directions.add(facing);
    }
  });
}
assert.equal(signatures.size,16);
assert.equal(signature(undefined),old);
assert.ok(widths.size>=2);
assert.deepEqual([...directions].sort(),[0,1]);
console.log("PASS 16 geografias determinísticas, salvamento legado, fundações, pontes nos dois eixos e desfazer uma vez");
