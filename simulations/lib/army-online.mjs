import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {join} from "node:path";
import {accounts} from "./vale-pilot-fixture.mjs";
export async function verifyArmyOnline({session,fixture,origin,fixtureOrigin,output,wait}){
 const {ctx,page}=await session("host");
 const call=async(actor,body)=>{const response=await fixture.call(actor,body);assert.equal(response.status,200);return response.json()};
 const {id:world}=await call("host",{action:"create",title:"QA Exército",mode:"private",seats:2,name:"Aurora"});
 const invite=await call("host",{action:"invite",world});
 await call("guest",{action:"join",code:invite.code,name:"Bosque"});
 const command=async intent=>{const result=await call("host",{action:"command",world,id:randomUUID(),intent});assert.ok(!result.error,result.error);return result};
 const key="kw:vale-shared:campaign:v1:"+accounts.host+":"+world;
 const local=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const writes=[];let lost=true;
 await page.route(fixtureOrigin+"/functions/v1/vale-pilot",async route=>{
  const body=route.request().postDataJSON();
  if(body.action==="command"&&body.intent.type==="army"&&body.intent.order==="recruit"){
   writes.push(body);
   if(lost){lost=false;await call("host",body);return route.abort()}
  }
  return route.fallback();
 });
 await page.goto(origin+"/vale-piloto.html?origem=entrada&mundo="+world);
 const home=page.getByRole("dialog",{name:"Reinado",exact:true});
 await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click();
 const room=home.locator(".army-room"),button=name=>room.getByRole("button",{name,exact:true});
 assert.equal(await home.getByRole("button",{name:"Avançar 8 horas"}).count(),0);
 await button(/Recrutar/).click();await button("Aumentar quantidade").click();
 await ctx.setOffline(true);
 await button("Confirmar recrutamento").evaluate(el=>{el.click();el.click()});
 assert.equal((await local()).queue.length,1);
 assert.equal((await call("host",{action:"state",world})).checkpoint.campaign.army?.capital?.soldiers??0,0);
 await ctx.setOffline(false);await wait(async()=>!(await local()).queue.length);
 const recruited=(await call("host",{action:"state",world})).checkpoint.campaign;
 assert.equal(recruited.army.capital.soldiers,2);
 assert.equal(Math.floor(recruited.residents.capital.population),8);
 assert.equal(writes.length,2);assert.equal(writes[0].id,writes[1].id);
 const guest=await call("guest",{action:"state",world});
 assert.equal(guest.checkpoint.campaign.army?.capital?.soldiers??0,0);
 assert.ok(!JSON.stringify(guest.realms).includes("army"));
 const limit=await call("host",{action:"command",world,id:randomUUID(),intent:{type:"army",city:"capital",order:"recruit",count:1}});
 assert.equal(limit.error,"army_unavailable");
 await button(/Treinar/).click();await button("Aumentar quantidade").click();await button("Iniciar treinamento").click();
 await wait(async()=>!(await local()).queue.length);
 let state=(await call("host",{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.trained,0);
 const backdate=async()=>{
  await fixture.db.query("update vale_pilot.members set checkpoint=jsonb_set(checkpoint,'{campaign,settledAt}',to_jsonb($1::bigint)), revision=revision+1 where world=$2 and account=$3",
   [Date.now()-8.1*3600000,world,accounts.host]);
 };
 await backdate();await command({type:"reserve",resource:"food",amount:12});
 state=(await call("host",{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.trained,2);
 assert.equal(state.campaign.army.capital.training,undefined);
 await page.reload();await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click();
 await button(/Patrulhar/).click();await button("Confirmar patrulha").click();
 await wait(async()=>!(await local()).queue.length);
 assert.ok((await call("host",{action:"state",world})).checkpoint.campaign.army.capital.patrol);
 await backdate();await command({type:"reserve",resource:"food",amount:12});
 state=(await call("host",{action:"state",world})).checkpoint;
 assert.equal(state.campaign.army.capital.reports,1);
 await page.reload();await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click();
 await room.locator(".army-overview").getByText("2 militares",{exact:false}).waitFor();
 await page.screenshot({path:join(output,"exercito-compartilhado.png")});
 await button("Voltar à vida civil").click();await button("Aumentar quantidade").click();await button("Dispensar do serviço").click();
 await wait(async()=>!(await local()).queue.length);
 assert.equal((await call("host",{action:"state",world})).checkpoint.campaign.army.capital.soldiers,0);
 console.log("PASS exército compartilhado em fixture: população, fila offline, toque duplo, resposta perdida/reenvio idempotente, limite no servidor, treinamento, patrulha, privacidade, dispensa e recarga");
}
