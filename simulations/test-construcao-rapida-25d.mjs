import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const {outputFiles}=await build({
  stdin:{contents:["quickConstruction","campaign","cities","foundation","architecture","valley","territorialRoads"].map(name=>
    'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:fileURLToPath(new URL("../",import.meta.url))},
  bundle:true,write:false,platform:"node",format:"esm",
});
const g=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const saved=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const seed=saved.valleySeed;
let fullCapital;
const summary=g.withValleyGeography(seed,()=>{
  const places=g.campaignPlaces(saved.campaign.foundations),city=places[0];
  const streets=[];
  for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
    const piece={kind:"road",x,y:city.center.y,facing:0};
    if(g.contains(city.bounds,piece)&&!g.territoryError(piece,streets,places))streets.push(piece);
  }
  assert.ok(streets.length>=8);
  const slots=[];
  for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++)for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
    const piece={kind:"house",x,y,facing:0};
    if(g.contains(city.bounds,piece)&&!g.territoryError(piece,streets,places))slots.push(piece);
  }
  const altar=slots.find(piece=>piece.y===city.center.y+2&&Math.abs(piece.x-city.center.x)<3);
  const cases=[];
  for(const rank of g.luxuryOrder){
    for(const [label,pieces] of [
      ["vazia",streets],
      ["parcial",[...streets,altar,...slots.filter(piece=>piece!==altar&&piece.y>=city.center.y+5).slice(0,40)]],
      ["densa",[...streets,...slots.filter(piece=>piece.x<city.center.x+5||Math.abs(piece.y-city.center.y)>5)]],
    ]){
      const kind=label==="parcial"?"mill":label==="densa"?"house":"forge";
      assert.ok(g.buildingUnlocked(kind,rank));
      const options={city,kind,pieces,places,roads:saved.roads,
        create:(x,y,turn)=>g.applyCityArchitecture({x,y,kind,turn,facing:turn%2},{preferences:{capital:rank}},places),
        validate:piece=>!g.territoryError(piece,pieces,places)};
      const selected=g.findQuickConstruction(options);
      assert.ok(selected,rank+" "+label);
      assert.deepEqual(g.findQuickConstruction(options),selected);
      assert.ok(g.cellsOf(selected).every(cell=>g.contains(city.bounds,cell)));
      assert.equal(g.territoryError(selected,pieces,places),"");
      const size=g.footprint(selected);
      const access=g.roadAnchors(pieces,places);
      for(const route of saved.roads){
        for(const point of g.sampleRoad(route.points,access)){
          assert.ok(point.x<selected.x||point.x>=selected.x+size.x||point.y<selected.y||point.y>=selected.y+size.y,
            "A implantação não pode fechar uma ligação territorial.");
        }
      }
      const nearest=Math.min(...streets.map(road=>Math.hypot(selected.x+size.x/2-road.x-.5,selected.y+size.y/2-road.y-.5)));
      assert.ok(nearest<=(label==="densa"?6:3),rank+" "+label+" distante da rua");
      if(label==="vazia")assert.equal(selected.turn,selected.y>city.center.y?2:0,"A fachada deve apontar para a rua.");
      cases.push({rank,label,kind,occupied:pieces.length,x:selected.x,y:selected.y,turn:selected.turn,nearest});
    }
  }
  assert.equal(g.findQuickConstruction({city,kind:"house",pieces:[...streets,...slots],places,roads:saved.roads,
    create:(x,y,turn)=>({x,y,kind:"house",facing:turn%2}),
    validate:piece=>!g.territoryError(piece,[...streets,...slots],places)}),undefined);
  // A repeated urban expansion must leave space around farms, even if the lots touch legally.
  const farms=[{x:city.center.x-2,y:city.center.y+2,kind:"crop",facing:0},
    {x:city.center.x+1,y:city.center.y+2,kind:"crop",facing:0}];
  const growing=[...streets,...farms];
  for(let i=0;i<12;i++){
    const home=g.findQuickConstruction({city,kind:"townhouse",pieces:growing,places,roads:[],
      create:(x,y,turn)=>({x,y,kind:"townhouse",facing:turn%2,turn}),
      validate:piece=>!g.territoryError(piece,growing,places)});
    assert.ok(home,"A cidade deve acomodar a expansão com espaço visual");
    const size=g.footprint(home);
    for(const farm of farms){
      const farmSize=g.footprint(farm);
      assert.ok(home.x+size.x+.749<=farm.x||home.x-.749>=farm.x+farmSize.x||
        home.y+size.y+.749<=farm.y||home.y-.749>=farm.y+farmSize.y,"Casa urbana precisa respeitar o respiro da fazenda");
    }
    growing.push(home);
  }
  cases.push({label:"12 casas urbanas perto de fazendas",farmClearance:.75});
  const fixed=saved.pieces.filter(piece=>!g.cellsOf(piece).some(cell=>g.contains(city.bounds,cell))||piece.kind==="citadel");
  fullCapital={...saved,pieces:[...fixed,...[...streets,...slots].filter(piece=>!g.territoryError(piece,fixed,places))]};
  assert.equal(g.territoryArea(city),440);
  const {x,y}=city.center;
  const strip={...city,bounds:{min:{x:x-1,y},max:{x:x+2,y}}};
  const tight=[{x:x-.625,y,kind:"house",facing:0},{x:x+1.375,y,kind:"house",facing:0}];
  const legal=piece=>!g.territoryError(piece,tight,[strip]);
  const create=(x,y,turn)=>({x,y,kind:"house",facing:turn%2,turn});
  assert.ok(legal(create(x+.375,y,0)));
  assert.ok([x-1,x,x+1,x+2].every(left=>!legal(create(left,y,0))));
  const infill=g.findQuickConstruction({city:strip,kind:"house",pieces:tight,places:[strip],roads:[],create,validate:legal});
  assert.equal(infill,undefined,"O automático deve preservar respiro visual, mesmo quando o encaixe manual é geometricamente válido.");
  cases.push({label:"vão fracionário preservado",manual:true,automatic:false});
  return cases;
});
const fixturePath=process.argv.find(arg=>arg.startsWith("--fixture="))?.slice("--fixture=".length);
if(fixturePath)await writeFile(fixturePath,JSON.stringify(fullCapital));
console.log(JSON.stringify(summary,null,2));
