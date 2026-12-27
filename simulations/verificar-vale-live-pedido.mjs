import {sharedValleyGeography,sharedEconomyMap,applySharedIntent} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createClient} from "@supabase/supabase-js";
import {chromium} from "playwright";
const run=promisify(execFile),dir="reports/kw-fluxo-cozy";
await mkdir(dir,{recursive:true});
const env=Object.fromEntries((await readFile(".env.local","utf8")).split(/\r?\n/).filter(l=>/^[A-Z_0-9]+=/.test(l)).map(l=>{
  const i=l.indexOf("=");return [l.slice(0,i),l.slice(i+1).trim().replace(/^["']|["']$/g,"")];
}));
const url=env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(new URL(url).hostname,"wdmrdovkkrgzalnpqdxe.supabase.co");
const options={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(url,env.SUPABASE_SECRET_KEY,options);
const origin=process.argv[2]??"http://127.0.0.1:6332";
assert.equal(new URL(origin).hostname,"127.0.0.1");
const users=[],clients=[],steps=[],tag=randomUUID().slice(0,8);
let world,browser,success=false;
const record=step=>{steps.push({step,at:new Date().toISOString()});console.log("PASS "+step)};
async function call(i,body){
  const {data,error}=await clients[i].functions.invoke("vale-pilot",{body});
  assert.equal(error,null,error?.message);assert.ok(!data?.error,data?.error);return data;
}
const command=(i,intent,id=randomUUID())=>call(i,{action:"command",world,id,intent});
try{
  for(let i=0;i<2;i++){
    const email="qa-reinado32-"+tag+"-"+i+"@example.com",password=randomUUID()+randomUUID();
    const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{qa_run:tag}});
    assert.equal(error,null,error?.message);users.push({id:data.user.id,email,password});
    const client=createClient(url,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_ANON_KEY,options);
    const signed=await client.auth.signInWithPassword({email,password});
    assert.equal(signed.error,null,signed.error?.message);clients.push(client);
  }
  record("duas contas temporárias autenticadas sem envio de e-mail");
  world=(await call(0,{action:"create",title:"QA Reinado 32 "+tag,mode:"private",seats:2,name:"QA Aurora"})).id;
  const invite=await call(0,{action:"invite",world});
  const code=invite.code??invite.id??invite.invite?.code;assert.ok(code);
  await call(1,{action:"join",code,name:"QA Bosque"});
  const initial=await call(0,{action:"state",world});
  assert.equal(initial.realms.length,2);assert.equal(Object.keys(initial.checkpoint.campaign.cast.names).length,100);
  record("mundo privado real com dois reinos e elenco de 100 perfis");
  const state=await call(0,{action:"state",world});
  const geo=sharedValleyGeography(state.seed,state.version),map=sharedEconomyMap(geo,state.slot);
  const site=geo.seatsFor(state.slot,map.places(state.checkpoint)).find(point=>
    !applySharedIntent(state.checkpoint,{type:"found",...point,name:"QA Campos",specialty:"celeiro"},Date.now(),map).error);
  assert.ok(site);
  await command(0,{type:"found",...site,name:"QA Campos",specialty:"celeiro"});
  let checkpoint=(await call(0,{action:"state",world})).checkpoint;
  const city=map.places(checkpoint).at(-1);
  const person=Object.keys(checkpoint.campaign.cast.meetings).find(id=>checkpoint.campaign.cast.meetings[id].city===city.id);
  assert.ok(person);
  const kind=person==="nuno"?"mill":"crop";
  let plot;
  for(let x=city.center.x-7;x<=city.center.x+7&&!plot;x++)for(let y=city.center.y-7;y<=city.center.y+7;y++)
    if(!applySharedIntent(checkpoint,{type:"build",x,y,kind,facing:0},Date.now(),map).error){plot={x,y};break;}
  assert.ok(plot);await command(0,{type:"build",...plot,kind,facing:0});
  await command(0,{type:"policy",city:city.id,policy:{governor:"maelis",priority:"supply"}});
  checkpoint=(await call(0,{action:"state",world})).checkpoint;
  assert.ok(checkpoint.campaign.cast.meetings[person].at<=checkpoint.campaign.simulatedHours);
  const before=checkpoint.campaign.bonds?.[person]??50;
  browser=await chromium.launch({channel:"chromium"});
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,reducedMotion:"reduce"}),page=await ctx.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(25000);
  await page.goto(origin+"/vale-piloto.html");
  await page.getByRole("button",{name:"Entrar no Vale",exact:true}).click();
  await page.getByLabel("E-mail").fill(users[0].email);await page.getByLabel("Senha").fill(users[0].password);
  await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByText("Seus mundos",{exact:true}).waitFor();
  await page.goto(origin+"/vale-piloto.html?origem=entrada&mundo="+world);
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});await home.waitFor();
  assert.equal(await home.getByRole("button",{name:"Avançar 8 horas"}).count(),0);
  assert.match(await home.getByLabel("Relógio do reino").innerText(),/Dia 1/);
  assert.equal(typeof checkpoint.campaign.startedAt,"number");
  await home.getByRole("button",{name:"Sociedade",exact:true}).click();
  await home.getByRole("button",{name:/^Decisões ·/}).click();
  await home.locator(".hero-mail").filter({hasText:"QA Campos"}).first().click();
  const letter=page.locator(".council-letter");
  await letter.locator(".request-contact strong").waitFor();
  assert.equal(await letter.locator(".request-contact strong").innerText(),checkpoint.campaign.cast.names[person]);
  await page.screenshot({path:dir+"/live-pedido-pessoa.png"});
  const storage="kw:vale-shared:campaign:v1:"+users[0].id+":"+world;
  await ctx.setOffline(true);await letter.getByRole("button",{name:"Aceitar",exact:true}).click();
  assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).queue,storage)).length,1);
  assert.equal((await call(0,{action:"state",world})).checkpoint.campaign.decisions.length,0);
  await ctx.setOffline(false);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).queue.length===0,storage,{timeout:30000});
  const saved=(await call(0,{action:"state",world})).checkpoint.campaign;
  assert.equal(saved.decisions.at(-1).contact,person);assert.equal(saved.bonds[person],before+8);
  await page.screenshot({path:dir+"/live-pedido-confirmado.png"});
  await page.reload();await home.waitFor();
  const persisted=(await call(0,{action:"state",world})).checkpoint.campaign;
  assert.equal(persisted.decisions.at(-1).contact,person);assert.equal(persisted.bonds[person],before+8);
  assert.deepEqual(errors,[]);
  record("pedido com morador identificado, resposta offline, moral e histórico confirmados no servidor real");
  success=true;
}finally{
  if(browser)await browser.close();
  if(world){
    assert.match(world,/^[a-f0-9-]{36}$/);assert.match(users[0].id,/^[a-f0-9-]{36}$/);
    await writeFile(dir+"/live-personal-cleanup.sql","delete from vale_pilot.worlds where id='"+world+"'::uuid and owner='"+users[0].id+"'::uuid and title='QA Reinado 32 "+tag+"';");
    await run("powershell.exe",["-NoProfile","-Command","npx.cmd --yes supabase db query --remote=wdmrdovkkrgzalnpqdxe --file reports/kw-fluxo-cozy/live-personal-cleanup.sql --yes"],{maxBuffer:1024*1024});
    record("mundo temporário removido");
  }
  for(const user of users){const {error}=await admin.auth.admin.deleteUser(user.id);assert.equal(error,null,error?.message);}
  for(const c of clients)await c.auth.signOut();record("contas temporárias removidas");
  await writeFile(dir+"/live-personal-result.json",JSON.stringify({success,project:"wdmrdovkkrgzalnpqdxe",steps},null,2));
}
