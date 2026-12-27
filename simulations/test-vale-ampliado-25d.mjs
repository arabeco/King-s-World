import assert from "node:assert/strict";
import {build} from "esbuild";

const {outputFiles:[bundle]}=await build({stdin:{contents:["valley","valleyGeography","cities","foundation","territorialRoads","realmVisit"].map(name=>
  `export * from "./native-app/prototype/${name}";`).join("\n"),resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm"});
const game=await import("data:text/javascript;base64,"+Buffer.from(bundle.text).toString("base64"));
const {activeLakes,campaignOpening,campaignPlaces,expandedCorridor,inPond,planFoundation,placementError,
  reservationGap,roadAnchors,roadError,territoryArea,valleySize,withValleyGeography}=game;

const candidates=[
  [[72,18],[76,18],[80,18],[68,19]],
  [[16,58],[17,62],[18,65],[20,68],[17,73]],
  [[76,84],[80,87],[86,92],[89,90],[78,94]],
  [[109,104],[108,108],[111,99],[108,108],[108,112]],
];
for(const seed of ["serra-clara","vale-dos-freixos","rios-do-outono","vale-verificacao-1",
  ...Array.from({length:20},(_,index)=>"vale-"+game.seedHash("reserva-"+index).toString(36))]){
  const geography={version:3,seed};
  const sites=withValleyGeography(geography,()=>{
    let {pieces,roads}=campaignOpening(geography);
    const initial=[];
    for(const piece of pieces){
      assert.equal(placementError(piece,initial),"",JSON.stringify(piece));
      initial.push(piece);
    }
    let cities=campaignPlaces([]);
    const records=[];
    for(const options of candidates){
      const attempts=options.map(([x,y])=>{
        const record={x,y,name:"Cidade "+(records.length+2),territory:"full"};
        return {record,plan:planFoundation(record,cities,pieces,roads)};
      });
      const selected=attempts.find(({plan})=>!("error" in plan));
      assert.ok(selected,JSON.stringify({seed,records,attempts:attempts.map(({record,plan})=>({record,error:plan.error}))}));
      records.push(selected.record);
      cities=[...cities,selected.plan.city];
      pieces=selected.plan.pieces;
      roads=[...roads,selected.plan.road];
    }
    assert.deepEqual(campaignPlaces(records).map(territoryArea),[440,440,440,440,440]);
    for(const [i,a] of cities.entries())for(const b of cities.slice(i+1))assert.ok(reservationGap(a.wall,b.wall)>=expandedCorridor);
    assert.equal(activeLakes().length,2);
    for(const lake of activeLakes())assert.ok(inPond(lake.x,lake.y));
    const lake=activeLakes()[1];
    assert.notEqual(placementError({x:Math.floor(lake.x),y:Math.floor(lake.y),kind:"house",facing:0},[]),"");
    const anchors=roadAnchors(pieces,cities);
    for(const road of roads)assert.equal(roadError(road,pieces,anchors,cities),"");
    const visit=game.shareRealm({places:cities,pieces,roads,valleySeed:geography,council:{}},
      {name:"Vale",sovereign:"",crest:"tower"},undefined,[]);
    assert.deepEqual(game.readRealmVisit(visit).places.map(territoryArea),[440,440,440,440,440]);
    assert.match(planFoundation({x:32,y:112,name:"Sexta",territory:"full"},cities,pieces,roads).error,/cinco cidades/);
    return records.map(({x,y})=>[x,y]);
  });
  console.log(JSON.stringify({seed,sites}));
}
assert.equal(valleySize({version:2,seed:"serra-clara"}),66);
assert.equal(withValleyGeography({version:2,seed:"serra-clara"},()=>activeLakes().length),1);
const legacy={version:2,seed:"vale-verificacao-0"};
const sample=()=>[game.SIZE,game.riverBank(55,-1),activeLakes().length];
const legacySample=withValleyGeography(legacy,sample);
withValleyGeography({...legacy,version:3},()=>{
  const expanded=sample();
  assert.equal(expanded[0],128);
  assert.notDeepEqual(expanded,legacySample);
  assert.deepEqual(withValleyGeography(legacy,sample),legacySample);
  assert.deepEqual(sample(),expanded);
});
