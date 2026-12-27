import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdir,readFile,access} from "node:fs/promises";
import {sharedValleyGeography,sharedEconomyMap,applySharedIntent,openSharedReign} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
const dir="reports/kw-rio";
await mkdir(dir,{recursive:true});
await build({stdin:{contents:["campaign","encounters","riverStory","reignHistory","residentLife","governance","villagers"].map(name=>
  'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:process.cwd()},
  bundle:true,platform:"node",format:"esm",outfile:dir+"/encontros.mjs",define:{"import.meta.env":"{}"}});
const g=await import("../"+dir+"/encontros.mjs");
const capital={id:"capital"},town={id:"cidade-12-32"};
const cities=[capital,town];
const time=1790000000000;
const pairs=new Set(),delays=new Set(),names=new Set();
const found=(s,specialty)=>g.registerCity({...s,foundations:[{x:12,y:32,specialty,name:"Luar"}],
  residents:{...s.residents,[town.id]:{population:3,satisfaction:70}}},town.id,3);
const read=s=>g.readCampaign(JSON.parse(JSON.stringify(s)),time+12345);
for(let i=0;i<200;i++){
  const s=g.newCampaign(time+i);
  const cast=s.cast;
  const first=Object.keys(cast.meetings);
  assert.equal(first.length,2);
  pairs.add(first.sort().join("/"));
  assert.equal(new Set(Object.values(cast.names)).size,100);
  names.add(JSON.stringify(cast.names));
  assert.deepEqual(read(s).cast,cast);
  assert.ok(g.riverStory(s,[]).current.text.includes(cast.names.lina));
  assert.equal(g.homeOf(s,"lina",cities),undefined);
  assert.equal(g.homeOf({...s,riverPath:"H"},"lina",cities),"capital");
  assert.equal(g.governorsFor(s).lina.name,cast.names.lina);
  const next=found(s,"celeiro");
  const [id,m]=Object.entries(next.cast.meetings).find(([,m])=>m.city===town.id);
  assert.ok(g.villagers[id].focus==="supply"||id==="nuno");
  delays.add(m.at);
  assert.deepEqual(read(next).cast,next.cast);
  assert.equal(g.homeOf(next,id,cities),m.at===0?town.id:undefined);
  assert.equal(g.homeOf({...next,simulatedHours:m.at},id,cities),town.id);
  if(m.at>0){
    const order={action:"study",level:0,city:town.id,person:id};
    const economy=[{city:town}];
    assert.equal(g.applyResidentOrder(next,economy,order),next);
    const met=g.registerWork(next,town.id,["rosa","nuno"].includes(id)?"mill":"crop");
    assert.equal(g.homeOf(met,id,cities),town.id);
    assert.equal(g.meetingOf(read(met),id).reason,"work");
    const graduate=g.applyResidentOrder(g.applyResidentOrder(met,economy,order),economy,{...order,level:1});
    assert.equal(graduate.people[id].level,2);
    assert.equal(g.governorsFor(read(graduate))[id].name,cast.names[id]);
    const archive=g.chronicleFact(graduate,{kind:"discovery",city:town.id,hero:id,object:"map"});
    assert.ok(g.bookEntries(archive,()=>"Luar").some(entry=>entry.label.includes(cast.names[id])));
    assert.equal(g.homeOf(g.meetEarly(next,town.id,"expedition"),id,cities),town.id);
    assert.equal(g.homeOf(g.meetEarly(next,town.id,"proposal"),id,cities),town.id);
  }
}
assert.ok(pairs.size>40);
assert.equal(delays.size,5);
assert.equal(names.size,200);
const previous=g.newCampaign(time);
for(const id of g.personIds.slice(20,92))delete previous.cast.names[id];
const upgraded=read(previous);
assert.equal(Object.keys(upgraded.cast.names).length,100);
for(const [id,name] of Object.entries(previous.cast.names))assert.equal(upgraded.cast.names[id],name);
const legacy=g.newCampaign(time);
delete legacy.cast;
assert.equal(g.residentName(read(legacy),"rosa"),"Rosa");
assert.equal(g.homeOf(read(legacy),"dario",cities),"capital");
const geo=sharedValleyGeography("test-encontros");
const map=sharedEconomyMap(geo,1),start=openSharedReign(geo,1,time);
assert.notDeepEqual(start.campaign.cast,openSharedReign(geo,2,time).campaign.cast);
const result=geo.seatsFor(1,map.places(start)).map(point=>applySharedIntent(start,{type:"found",...point,name:"Vila",specialty:"celeiro"},time,map)).find(r=>!r.error);
assert.ok(result);
const shared=result.checkpoint.campaign;
const city=map.places(result.checkpoint).at(-1);
assert.ok(city.id!=="capital");
const expected=g.registerCity({...shared,cast:start.campaign.cast},city.id,3);
assert.deepEqual(shared.cast,expected.cast);
assert.deepEqual(read(shared).cast,expected.cast);
console.log("PASS 200 elencos únicos, mais de 40 duplas, 5 prazos, formação, encontros, save antigo e fundação compartilhada");

const catalog=JSON.parse(await readFile("public/images/pessoas/catalogo.json","utf8"));
assert.equal(catalog.length,92);
for(const profile of catalog){
  await access("public/images/pessoas/"+profile.id+".webp");
  const run=g.newCampaign(time);
  const hero=g.governorsFor(run)[profile.id];
  assert.equal(hero.portrait,"/images/pessoas/"+profile.id+".webp");
  assert.equal(hero.focus,profile.focus);
}
console.log("PASS 92 novos perfis com retratos locais e competências integradas");

for(let i=0;i<60;i++){
  const s=found(g.newCampaign(time+i),"metropole");
  const [id,m]=Object.entries(s.cast.meetings).find(([,m])=>m.city===town.id);
  if(m.at>0&&g.villagers[id].focus==="trade")
    assert.equal(g.homeOf(g.meetEarly(s,town.id,"road"),id,cities),town.id);
}
console.log("PASS encontro de viajantes novos por melhoria de estrada");

const crowded=g.newCampaign(time);
crowded.simulatedHours=240;
const all=g.personIds;
for(const id of all.filter(id=>id!=="lina"&&id!=="dalia"))
  crowded.cast.meetings[id]={city:"capital",at:24,reason:"work"};
crowded.riverPath="H";
crowded.people={parteira:{home:"capital",level:1}};
const highlights=g.notableResidents(crowded,all,"vigia_noturno");
assert.equal(highlights.length,6);
assert.ok(highlights.includes("parteira"));
assert.ok(highlights.includes("vigia_noturno"));
assert.ok(highlights.includes("lina"));
const fresh=g.newCampaign(time);
fresh.simulatedHours=24;
fresh.residents.capital.population=300;
const expanded=g.meetEarly(fresh,"capital","proposal");
assert.equal(Object.keys(expanded.cast.meetings).length,3);
assert.equal(g.meetEarly(expanded,"capital","proposal"),expanded);
assert.equal(expanded.residents.capital.population,300);
assert.deepEqual(read(expanded).cast,expanded.cast);
console.log("PASS 100 perfis, seis destaques com prioridade, encontro contextual sem aumentar população e intervalo de 24 h");
