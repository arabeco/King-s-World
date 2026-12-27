import assert from "node:assert/strict";
import {build} from "esbuild";
const {outputFiles:[out]}=await build({stdin:{contents:["campaign","cities","foundation","valley","quickConstruction"].map(n=>'export * from "./native-app/prototype/'+n+'";').join("\n"),resolveDir:process.cwd()},bundle:true,write:false,platform:"node",format:"esm"});
const game=await import("data:text/javascript;base64,"+Buffer.from(out.text).toString("base64"));
function prepareWithHelpers(checkpoint,g,map){
 let cp=structuredClone(checkpoint);const places=map?.places(cp)??g.campaignPlaces(cp.campaign.foundations),capital=places[0];
 cp.campaign.residents.capital.population=12;cp.campaign.stock={food:130,materials:180,gold:100};cp.campaign.riverPath='H';cp.council.capital={governor:'maelis',priority:'balanced'};
 const stats=()=>g.realmEconomy({...cp,places,mapRules:map?.rules})[0];
 const add=kind=>{const piece=g.findQuickConstruction({city:capital,kind,pieces:cp.pieces,places,roads:cp.roads,create:(x,y,turn)=>({x,y,kind,facing:turn%2,stage:'rustic'}),validate:p=>!(map?.placement??g.territoryError)(p,cp.pieces,places)});assert.ok(piece,'QA lot for '+kind);cp.pieces.push(piece)};
 while(stats().housing<16)add('house');if(!stats().waterService)add('well');while(g.foundationQuote(cp.campaign,g.realmEconomy({...cp,places,mapRules:map?.rules})).surplus<2)add('crop');
 return cp;
}
export const prepareExpansion=(checkpoint,map)=>prepareWithHelpers(checkpoint,game,map);
