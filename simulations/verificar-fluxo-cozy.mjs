import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdir,writeFile} from "node:fs/promises";
import {applySharedIntent} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
const dir="reports/kw-fluxo-cozy";
await mkdir(dir,{recursive:true});
await build({stdin:{contents:["campaign","valeEconomy","expeditions","requestPeople","councilDesk","cityAffinity","morale","foundation"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:process.cwd()},
  bundle:true,platform:"node",format:"esm",outfile:dir+"/game.mjs",define:{"import.meta.env":"{}"}});
const g=await import("../"+dir+"/game.mjs");
const time=1790000000000;
let state=g.openEconomy(time);
const turn=(intent,at=time)=>{
  const solo=g.applyEconomyIntent(state,intent,at);
  const shared=applySharedIntent(state,intent,at);
  assert.equal(solo.error,undefined,JSON.stringify({intent,error:solo.error}));
  assert.deepEqual(solo.checkpoint.campaign,shared.checkpoint.campaign);
  state=solo.checkpoint;
  return state;
};
turn({type:"river-choice",path:"",advisor:"helena"});
turn({type:"hire",hero:"mira"});
turn({type:"crew",crew:"scouts"});
assert.equal(g.garrisons({...state,places:g.campaignPlaces([])}).length,0);
turn({type:"launch",mission:"trail",city:"capital",hero:"mira",crew:"scouts",objective:"survey"});
await writeFile(dir+"/em-viagem.json",JSON.stringify(state));
assert.equal(state.campaign.adventure.order.arrives,5/60);
assert.ok(g.applyEconomyIntent(state,{type:"field",choice:"cross"},time+60000).error);
turn({type:"field",choice:"cross"},time+5*60000);
const order=state.campaign.adventure.order;
assert.ok(Math.abs(order.returned-8/60)<1e-8);
state=g.settleEconomy(state,time+8*60000);
assert.equal(state.campaign.adventure.order,undefined);
assert.equal(state.campaign.adventure.discoveries.trail.object,"map");
assert.equal(g.readCampaign(JSON.parse(JSON.stringify(state.campaign)),time).adventure.discoveries.trail.object,"map");
assert.ok(g.applyEconomyIntent(state,{type:"launch",mission:"trail",city:"capital",hero:"mira",crew:"scouts",objective:"survey"},time+8*60000).error);
console.log("PASS decisão inicial, convite, batedores sem Quartel, trilha de 5+3 min, validação de chegada e recarga, motor solo igual ao compartilhado");

const fresh=g.openEconomy(time),capital=g.campaignPlaces([])[0];
const city={...capital,id:"capital",name:"Campos de Luar",specialty:"celeiro"};
const campaign={...fresh.campaign,stock:{food:55,materials:70,gold:40},
  foundations:[],
  residents:{[city.id]:{population:8,satisfaction:72}},
  cast:{...fresh.campaign.cast,meetings:{pastora:{city:city.id,at:0,reason:"native"}}}};
const realm={...fresh,places:[city],council:{[city.id]:{governor:"maelis",priority:"supply",budget:0}}};
const offers=g.mandateProposals(campaign,realm).filter(p=>g.taleFor(p.kind));
assert.ok(offers.length);
const offer=offers[0];
assert.equal(offer.contact,"pastora");
assert.equal(g.isCityRequest(offer.kind),true);
const before=g.bondOf(campaign,"pastora");
const accepted=g.approveMandate(campaign,realm,city.id,offer.kind);
assert.equal(g.bondOf(accepted,"pastora"),before+8);
assert.equal(accepted.decisions.at(-1).contact,"pastora");
assert.equal(g.readCampaign(accepted,time).decisions.at(-1).contact,"pastora");
const declined=g.replyToCouncil(campaign,realm,{city:city.id,governor:"maelis",rank:campaign.rank,topic:offer.kind,answer:"decline"});
assert.equal(g.bondOf(declined,"pastora"),before-4);
assert.equal(declined.councilLog.at(-1).contact,"pastora");
assert.deepEqual(declined.stock,campaign.stock);
console.log("PASS pessoa identificada, moral persistente, histórico, recusa sem custo e classificação de pedido local");
