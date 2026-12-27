import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createClient} from "@supabase/supabase-js";
import {chromium} from "playwright";
import {sharedValleyGeography,sharedEconomyMap,sharedRegion} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
const dir="reports/kw-exercito/live",run=promisify(execFile);
await mkdir(dir,{recursive:true});
const env=Object.fromEntries((await readFile(".env.local","utf8")).split(/\r?\n/).filter(l=>/^[A-Z_0-9]+=/.test(l)).map(l=>{
 const i=l.indexOf("=");return [l.slice(0,i),l.slice(i+1).trim().replace(/^["']|["']$/g,"")];
}));
const url=env.NEXT_PUBLIC_SUPABASE_URL;assert.equal(new URL(url).hostname,"wdmrdovkkrgzalnpqdxe.supabase.co");
const options={auth:{persistSession:false,autoRefreshToken:false}},admin=createClient(url,env.SUPABASE_SECRET_KEY,options);
const origin=process.argv[2]??"http://127.0.0.1:6262";assert.equal(new URL(origin).hostname,"127.0.0.1");
const users=[],clients=[],steps=[],cleanupErrors=[],tag=randomUUID().slice(0,8);
let world,browser,success=false,failure;
const title="QA Exército "+tag;
const record=step=>{steps.push({step,at:new Date().toISOString()});console.log("PASS "+step)};
const sql=async(name,source)=>{
 await writeFile(dir+"/"+name+".sql",source);
 await run("powershell.exe",["-NoProfile","-Command","npx.cmd --yes supabase db query --remote=wdmrdovkkrgzalnpqdxe --file "+dir+"/"+name+".sql --yes"],{maxBuffer:1024*1024});
};
async function call(i,body,expected){
 const {data,error}=await clients[i].functions.invoke("vale-pilot",{body});
 assert.equal(error,null,error?.message);
 if(expected)assert.match(data.error,expected);else assert.ok(!data?.error,data?.error);
 return data;
}
const command=(i,intent,id=randomUUID(),expected)=>call(i,{action:"command",world,id,intent},expected);
try{
 for(let i=0;i<2;i++){
  const email="qa-exercito-"+tag+"-"+i+"@example.com",password=randomUUID()+randomUUID();
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{qa_run:tag}});
  assert.equal(created.error,null,created.error?.message);users.push({id:created.data.user.id,email,password});
  const client=createClient(url,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_ANON_KEY,options);
  const signed=await client.auth.signInWithPassword({email,password});assert.equal(signed.error,null,signed.error?.message);clients.push(client);
 }
 world=(await call(0,{action:"create",title,mode:"private",seats:2,name:"QA Aurora"})).id;
 const invite=await call(0,{action:"invite",world});await call(1,{action:"join",code:invite.code,name:"QA Bosque"});
 const initial=await call(0,{action:"state",world});
 const originalPopulation=initial.checkpoint.campaign.residents.capital.population;
 record("duas contas autenticadas e mundo privado real criados");
 browser=await chromium.launch({channel:"chromium"});
 const ctx=await browser.newContext({viewport:{width:844,height:390},reducedMotion:"reduce"}),page=await ctx.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(25000);
 await page.goto(origin+"/vale-piloto.html");
 await page.getByRole("button",{name:"Entrar no Vale",exact:true}).click();
 await page.getByLabel("E-mail").fill(users[0].email);await page.getByLabel("Senha").fill(users[0].password);
 await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByText("Seus mundos",{exact:true}).waitFor();
 await page.goto(origin+"/vale-piloto.html?origem=entrada&mundo="+world);
 const home=page.getByRole("dialog",{name:"Reinado",exact:true});
 await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click();
 const room=home.locator(".army-room"),button=name=>room.getByRole("button",{name,exact:true});
 const storage="kw:vale-shared:campaign:v1:"+users[0].id+":"+world;
 const drained=()=>page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).queue.length===0,storage,{timeout:30000});
 await button(/Recrutar/).click();await button("Aumentar quantidade").click();
 const before=(await call(0,{action:"state",world})).checkpoint.campaign;
 await ctx.setOffline(true);
 await button("Confirmar recrutamento").evaluate(el=>{el.click();el.click()});
 const queue=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).queue,storage);
 assert.equal(queue.length,1);
 assert.equal((await call(0,{action:"state",world})).checkpoint.campaign.army?.capital?.soldiers??0,0);
 await ctx.setOffline(false);await drained();
 let state=(await call(0,{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.soldiers,2);
 assert.equal(Math.floor(state.campaign.residents.capital.population),Math.floor(originalPopulation));
 assert.ok(Math.abs(before.stock.gold-state.campaign.stock.gold-4)<.1);
 const duplicate=await command(0,queue[0].intent,queue[0].id);
 assert.equal(duplicate.checkpoint.campaign.army.capital.soldiers,2);
 assert.ok(Math.abs(duplicate.checkpoint.campaign.stock.gold-state.campaign.stock.gold)<.1);
 await page.screenshot({path:dir+"/recrutamento-online.png"});
 record("recrutamento pela interface em fila sem rede, toque duplo protegido, custo único e população sem duplicação");
 const guest=await call(1,{action:"state",world});
 assert.equal(guest.checkpoint.campaign.army?.capital?.soldiers??0,0);
 assert.ok(!JSON.stringify(guest.realms).includes("army"));
 await command(0,{type:"army",city:"capital",order:"recruit",count:1},undefined,/army_unavailable/);
 record("limite da guarda validado no servidor e dados privados das tropas separados entre jogadores");
 await button(/Treinar/).click();await button("Aumentar quantidade").click();await button("Iniciar treinamento").click();
 await drained();
 state=(await call(0,{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.trained,0);assert.equal(state.campaign.army.capital.training.count,2);
 const advanceQa=async name=>{
  const settledAt=Date.now()-8.1*3600000;
  await sql(name,"update vale_pilot.members set checkpoint=jsonb_set(checkpoint,'{campaign,settledAt}',to_jsonb("+settledAt+"::bigint)),revision=revision+1 where world='"+world+"'::uuid and account='"+users[0].id+"'::uuid and exists(select 1 from vale_pilot.worlds where id='"+world+"'::uuid and owner='"+users[0].id+"'::uuid and title='"+title+"');");
  await command(0,{type:"reserve",resource:"food",amount:12});
 };
 await advanceQa("qa-relogio-treino");
 state=(await call(0,{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.trained,2);assert.equal(state.campaign.army.capital.training,undefined);
 record("treinamento processado pelo motor do servidor; oito horas aceleradas apenas no cenário de QA");
 const reopen=async()=>{await page.reload();await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click()};
 await reopen();
 await button(/Patrulhar/).click();await button("Aumentar quantidade").click();await button("Confirmar patrulha").click();await drained();
 const patrol=(await call(0,{action:"state",world})).checkpoint.campaign;
 assert.equal(patrol.army.capital.patrol.count,2);
 assert.ok(patrol.army.capital.patrol.readyAt-patrol.simulatedHours<=7);
 await advanceQa("qa-relogio-patrulha");
 state=(await call(0,{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.reports,1);assert.equal(state.campaign.army.capital.patrol,undefined);
 await reopen();await page.screenshot({path:dir+"/patrulha-online.png"});
 record("patrulha concluída, relatório salvo e exército preservado ao reabrir");
 await button("Voltar à vida civil").click();await button("Aumentar quantidade").click();await button("Dispensar do serviço").click();await drained();
 const released=(await call(0,{action:"state",world})).checkpoint;
 assert.equal(released.campaign.army.capital.soldiers,0);assert.equal(released.campaign.army.capital.trained,0);
 assert.ok(released.campaign.residents.capital.population>=originalPopulation);
 assert.deepEqual(errors,[]);record("dispensa pela interface sem remover moradores e sem erros de JavaScript");success=true;
}catch(error){
 failure=error.message;
 if(browser){const page=browser.contexts()[0]?.pages()[0];if(page)await page.screenshot({path:dir+"/live-falha.png"}).catch(()=>{});}
 throw error;
}
finally{
 if(browser)await browser.close();
 if(world){try{await sql("live-cleanup","delete from vale_pilot.worlds where id='"+world+"'::uuid and owner='"+users[0].id+"'::uuid and title='"+title+"';");record("mundo de QA removido");}catch(e){cleanupErrors.push(e.message)}}
 for(const user of users){const {error}=await admin.auth.admin.deleteUser(user.id);if(error)cleanupErrors.push(error.message)}
 for(const client of clients)await client.auth.signOut();
 if(!cleanupErrors.length)record("contas de QA removidas");
 await writeFile(dir+"/live-result.json",JSON.stringify({success,failure,project:"wdmrdovkkrgzalnpqdxe",scope:"UI local contra Supabase real; recrutamento e ordens militares; relógio acelerado apenas no mundo exclusivo de QA",steps,cleanupErrors},null,2));
 if(cleanupErrors.length)throw Error("Limpeza de QA incompleta: "+cleanupErrors.join("; "));
}
