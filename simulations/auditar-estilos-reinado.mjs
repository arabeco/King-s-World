import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const modules=["campaign","foundation","valley","expeditions","governance"];
const root=fileURLToPath(new URL("../",import.meta.url));
const {outputFiles}=await build({
  stdin:{contents:modules.map(name=>`export * from "./native-app/prototype/${name}";`).join("\n"),resolveDir:root},
  bundle:true,write:false,platform:"node",format:"esm",
});
const game=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
const save=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const state=save.campaign;
const places=game.withValleyGeography(save.valleySeed,()=>game.campaignPlaces(state.foundations));
const realm={places,pieces:save.pieces,roads:save.roads,council:save.council,valleySeed:save.valleySeed};
const noCouncil={...realm,council:{}};
const round=value=>Math.round(value*100)/100;

function compare(city,policy,measure){
  const next={...noCouncil,council:{[city.id]:policy}};
  const quote=world=>game.mandateProspect(state,game.realmEconomy(world).find(item=>item.city.id===city.id));
  return {city:city.name,before:round(quote(noCouncil)[measure]),after:round(quote(next)[measure])};
}

const tradingCity=places.find(city=>save.council[city.id]?.governor==="victor");
const artisanCity=places.find(city=>save.council[city.id]?.governor==="tomas");
const commercial=compare(tradingCity,{governor:"victor",priority:"trade"},"gold");
const productive=compare(artisanCity,{governor:"tomas",priority:"balanced"},"materials");
const welfare=places.map(city=>compare(city,{governor:"elara",priority:"welfare"},"fullSupplySatisfaction"))
  .sort((a,b)=>(b.after-b.before)-(a.after-a.before))[0];
for(const result of [commercial,productive,welfare])assert.ok(result.after>result.before,result.city);

const royal={...state,rank:"royal"};
const ascension=game.ascensionQuote(royal,game.realmEconomy(realm));
const cultural=ascension.paths.map(({name,detail,ready})=>({name,detail,ready}));
assert.ok(cultural.some(path=>path.name==="Patrimônio"&&path.ready));

const departure={...state,stock:{...state.stock,food:120},adventure:{...state.adventure,order:undefined,discoveries:{},crews:["scouts","guard"]}};
const origin=game.garrisons(noCouncil)[0].id;
const journeys=[];
for(const [hero,crew,objective,choice] of [
  ["talia","scouts","survey","cross"],["tomas","scouts","relic","cross"],["talia","scouts","relic","document"],
]){
  const launched=game.launchJourney(departure,noCouncil,"bridge",origin,hero,crew,objective);
  assert.ok(launched.adventure.order);
  const {arrives,departed}=launched.adventure.order;
  const field=game.chooseInField({...launched,simulatedHours:arrives},choice);
  const returned=game.journeyReturn({...field,simulatedHours:field.adventure.order.returned});
  journeys.push({hero,crew,objective,travelHours:arrives-departed,discovery:returned.adventure.discoveries.bridge.object});
}
assert.deepEqual(journeys.map(result=>result.discovery),["map","relic","inscription"]);
const output={commercial,productive,welfare,cultural,explorer:journeys};
await writeFile("reports/kw-25d-candidata/estilos-reinado.json",JSON.stringify(output,null,2)+"\n");
console.log(JSON.stringify(output,null,2));
