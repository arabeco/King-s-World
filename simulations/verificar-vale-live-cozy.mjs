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
  await command(0,{type:"hire",hero:"mira"});await command(0,{type:"crew",crew:"scouts"});
  browser=await chromium.launch({channel:"chromium"});
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,reducedMotion:"reduce"}),page=await ctx.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(25000);
  await page.goto(origin+"/vale-piloto.html");
  await page.getByRole("button",{name:"Entrar no Vale",exact:true}).click();
  await page.getByLabel("E-mail").fill(users[0].email);await page.getByLabel("Senha").fill(users[0].password);
  await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByText("Seus mundos",{exact:true}).waitFor();
  await page.goto(origin+"/vale-piloto.html?origem=entrada&mundo="+world);
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});await home.waitFor();
  await home.getByRole("button",{name:"Militar",exact:true}).click();
  await home.getByRole("button",{name:"Missões",exact:true}).click();
  await home.locator(".army-expeditions summary").click();
  await home.getByRole("button",{name:"Conhecer a trilha",exact:true}).click();
  const panel=page.getByRole("region",{name:"Expedições do Quartel"});
  await panel.getByRole("button",{name:"Escolher equipe",exact:true}).click();
  await panel.getByRole("button",{name:"Revisar partida",exact:true}).click();
  await ctx.setOffline(true);
  const before=(await call(0,{action:"state",world})).checkpoint.campaign;
  await panel.getByRole("button",{name:/Partir/}).evaluate(b=>{b.click();b.click()});
  await panel.getByText("A caminho do sítio",{exact:true}).waitFor();
  const storage="kw:vale-shared:campaign:v1:"+users[0].id+":"+world;
  const queued=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).queue,storage);
  assert.equal(queued.length,1);assert.equal((await call(0,{action:"state",world})).checkpoint.campaign.adventure.order,undefined);
  await ctx.setOffline(false);await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).queue.length===0,storage,{timeout:30000});
  const departed=(await call(0,{action:"state",world})).checkpoint.campaign;
  assert.equal(departed.adventure.order.mission,"trail");assert.ok(Math.abs(departed.stock.food-before.stock.food+12)<.2);
  await call(0,{action:"command",world,id:queued[0].id,intent:queued[0].intent});
  assert.deepEqual((await call(0,{action:"state",world})).checkpoint.campaign.adventure.order,departed.adventure.order);
  record("partida offline, toque duplo, reconexão e reenvio idempotente no servidor real");
  await page.screenshot({path:dir+"/live-trilha-confirmada.png"});
  console.log("Aguardando cinco minutos reais de viagem.");
  await panel.getByRole("button",{name:"Desenhar o caminho",exact:true}).waitFor({timeout:340000});
  await page.screenshot({path:dir+"/live-decisao-na-trilha.png"});
  await panel.getByRole("button",{name:"Desenhar o caminho",exact:true}).click();
  await panel.getByText("Voltando ao Quartel",{exact:true}).waitFor();record("chegada e decisão após cinco minutos reais");
  console.log("Aguardando três minutos reais de retorno.");
  await panel.getByRole("button",{name:"Abrir Livro do Reinado",exact:true}).waitFor({timeout:220000});
  await command(0,{type:"reserve",resource:"gold",amount:0});
  assert.equal((await call(0,{action:"state",world})).checkpoint.campaign.adventure.discoveries.trail.object,"map");
  await page.reload();await home.waitFor();
  assert.equal((await call(0,{action:"state",world})).checkpoint.campaign.adventure.discoveries.trail.object,"map");
  assert.equal((await call(1,{action:"state",world})).realms.length,2);assert.deepEqual(errors,[]);
  record("retorno, descoberta persistente, recarga e vizinho no servidor real");success=true;
}finally{
  if(browser)await browser.close();
  if(world){
    assert.match(world,/^[a-f0-9-]{36}$/);assert.match(users[0].id,/^[a-f0-9-]{36}$/);
    await writeFile(dir+"/live-cleanup.sql","delete from vale_pilot.worlds where id='"+world+"'::uuid and owner='"+users[0].id+"'::uuid and title='QA Reinado 32 "+tag+"';");
    await run("powershell.exe",["-NoProfile","-Command","npx.cmd --yes supabase db query --remote=wdmrdovkkrgzalnpqdxe --file reports/kw-fluxo-cozy/live-cleanup.sql --yes"],{maxBuffer:1024*1024});
    record("mundo temporário removido");
  }
  for(const user of users){const {error}=await admin.auth.admin.deleteUser(user.id);assert.equal(error,null,error?.message);}
  for(const c of clients)await c.auth.signOut();record("contas temporárias removidas");
  await writeFile(dir+"/live-result.json",JSON.stringify({success,project:"wdmrdovkkrgzalnpqdxe",steps},null,2));
}
