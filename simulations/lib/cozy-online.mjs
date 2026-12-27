import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {join} from "node:path";
import {sharedValleyGeography,sharedEconomyMap,applySharedIntent} from "../../supabase/functions/vale-pilot/pilot.generated.mjs";
import {accounts} from "./vale-pilot-fixture.mjs";

export async function verifyCozyOnline({session,fixture,origin,fixtureOrigin,output,wait}){
  const {ctx,page}=await session("host");
  const call=async body=>{
    const r=await fixture.call("host",body),data=await r.json();
    assert.equal(r.status,200,JSON.stringify(data));
    assert.ok(!data.error,data.error);return data;
  };
  const {id:world}=await call({action:"create",title:"Vale dos Caminhos",mode:"private",seats:10,name:"Aurora"});
  const command=intent=>call({action:"command",world,id:randomUUID(),intent});
  await command({type:"hire",hero:"mira"});
  await command({type:"crew",crew:"scouts"});
  const key="kw:vale-shared:campaign:v1:"+accounts.host+":"+world;
  const local=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const writes=[];let lost=true;
  await page.route(fixtureOrigin+"/functions/v1/vale-pilot",async route=>{
    const body=route.request().postDataJSON();
    if(body.action==="command"&&body.intent.type==="launch"){
      writes.push(body);
      if(lost){lost=false;await call(body);return route.abort();}
    }
    return route.fallback();
  });
  await page.setViewportSize({width:844,height:390});
  await page.goto(origin+"/vale-piloto.html?origem=entrada&mundo="+world);
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});
  await home.waitFor();
  assert.equal(await home.getByRole("button",{name:"Avançar 8 horas"}).count(),0);
  const clockText=await home.getByLabel("Relógio do reino").innerText();
  assert.match(clockText,/Dia 1/);
  assert.match(clockText,/\d{2}:\d{2}/);
  await home.getByRole("button",{name:"Militar",exact:true}).click();
  await home.getByRole("button",{name:"Missões",exact:true}).click();
  await home.locator(".army-expeditions summary").click();
  await home.getByRole("button",{name:"Conhecer a trilha",exact:true}).click();
  const panel=page.getByRole("region",{name:"Expedições do Quartel"});
  await panel.getByRole("heading",{name:"Trilha do velho marco",exact:true}).waitFor();
  await panel.getByRole("button",{name:"Escolher equipe",exact:true}).click();
  await panel.getByRole("button",{name:"Revisar partida",exact:true}).click();
  const launch=panel.getByRole("button",{name:"Partir",exact:true});
  await ctx.setOffline(true);
  await page.waitForFunction(()=>!navigator.onLine);
  const start=Date.now();
  await launch.evaluate(button=>{button.click();button.click();});
  await panel.getByText("A caminho do sítio",{exact:true}).waitFor();
  assert.ok(Date.now()-start<1500,"A tela não deve esperar pelo servidor");
  assert.equal((await local()).queue.length,1);
  assert.equal((await call({action:"state",world})).checkpoint.campaign.adventure.order,undefined);
  await page.screenshot({path:join(output,"trilha-offline-no-mundo.png")});
  await ctx.setOffline(false);
  await wait(async()=>!(await local()).queue.length);
  assert.equal(writes.length,2);
  assert.equal(writes[0].id,writes[1].id);
  const server=(await call({action:"state",world})).checkpoint.campaign;
  assert.equal(server.adventure.order.mission,"trail");
  assert.equal(server.stock.food>0,true);
  assert.equal(server.adventure.crews.length,1);
  // Controlled clock only in the isolated database, so the field choice can be tested without waiting.
  await fixture.db.query("update vale_pilot.members set checkpoint=jsonb_set(checkpoint,'{campaign,settledAt}',to_jsonb((checkpoint#>>'{campaign,settledAt}')::numeric-310000)), revision=revision+1 where world=$1 and account=$2",[world,accounts.host]);
  await page.reload();await home.waitFor();
  if(!await panel.isVisible()){
    await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click();
      await home.getByRole("button",{name:"Missões",exact:true}).click();
      await home.locator(".army-expeditions summary").click();
    await home.getByRole("button",{name:/Decidir na expedição|Acompanhar expedição/}).click();
  }
  await panel.getByRole("button",{name:"Desenhar o caminho",exact:true}).waitFor();
  await ctx.setOffline(true);
  await panel.getByRole("button",{name:"Desenhar o caminho",exact:true}).click();
  await panel.getByText("Voltando ao Quartel",{exact:true}).waitFor();
  assert.equal((await local()).queue.length,1);
  await ctx.setOffline(false);
  await wait(async()=>!(await local()).queue.length);
  await fixture.db.query("update vale_pilot.members set checkpoint=jsonb_set(checkpoint,'{campaign,settledAt}',to_jsonb((checkpoint#>>'{campaign,settledAt}')::numeric-190000)), revision=revision+1 where world=$1 and account=$2",[world,accounts.host]);
  await command({type:"reserve",resource:"gold",amount:0});
  await page.reload();
  await home.waitFor();await home.getByRole("button",{name:"Militar",exact:true}).click();
      await home.getByRole("button",{name:"Missões",exact:true}).click();
      await home.locator(".army-expeditions summary").click();
  await home.getByRole("button",{name:/Abrir Livro|Escolher onde expor/}).first().click();
  await page.screenshot({path:join(output,"descoberta-confirmada.png")});
  const after=(await call({action:"state",world})).checkpoint.campaign;
  assert.equal(after.adventure.order,undefined);
  assert.equal(after.adventure.discoveries.trail.object,"map");
  await page.reload();await home.waitFor();
  assert.equal((await local()).state.checkpoint.campaign.adventure.discoveries.trail.object,"map");
  const worldState=await call({action:"state",world});
  const geo=sharedValleyGeography(worldState.seed,worldState.version),map=sharedEconomyMap(geo,worldState.slot);
  const site=geo.seatsFor(worldState.slot,map.places(worldState.checkpoint)).find(point=>
    !applySharedIntent(worldState.checkpoint,{type:"found",...point,name:"Campos da Lua",specialty:"celeiro"},Date.now(),map).error);
  assert.ok(site,"Existe terreno válido para uma cidade especializada");
  await command({type:"found",...site,name:"Campos da Lua",specialty:"celeiro"});
  const founded=(await call({action:"state",world})).checkpoint;
  const city=map.places(founded).at(-1).id;
  await command({type:"policy",city,policy:{governor:"maelis",priority:"supply"}});
  await command({type:"reserve",resource:"materials",amount:0});
  const withMayor=(await call({action:"state",world})).checkpoint;
  const person=Object.keys(withMayor.campaign.cast.meetings).find(id=>withMayor.campaign.cast.meetings[id].city===city);
  assert.ok(person);
  // Present the resident now in this isolated fixture instead of advancing several hours.
  await fixture.db.query("update vale_pilot.members set checkpoint=jsonb_set(checkpoint,$3,to_jsonb(0)), revision=revision+1 where world=$1 and account=$2",
    [world,accounts.host,["campaign","cast","meetings",person,"at"]]);
  await page.reload();await home.waitFor();
  await home.getByRole("button",{name:"Sociedade",exact:true}).click();
  await home.getByRole("button",{name:/^Decisões ·/}).click();
  await page.screenshot({path:join(output,"pedidos-da-cidade.png")});
  const card=home.locator(".hero-mail").filter({hasText:"Campos da Lua"}).first();
  await card.click();
  const letter=page.locator(".council-letter");
  const citizen=page.locator(".request-contact strong");
  await citizen.waitFor();
  const name=withMayor.campaign.cast.names[person];
  assert.equal(await citizen.innerText(),name);
  for(const [width,height] of [[844,390],[568,320],[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    const yes=letter.getByRole("button",{name:"Aceitar",exact:true});
    await yes.scrollIntoViewIfNeeded();
    const box=await yes.boundingBox();
    await page.screenshot({path:join(output,"pedido-"+width+".png")});
    assert.ok(box&&box.height>=38&&box.x>=0&&box.x+box.width<=width+1&&box.y>=0&&box.y+box.height<=height-4,JSON.stringify({width,height,box}));
  }
  const bondBefore=withMayor.campaign.bonds?.[person]??50;
  await ctx.setOffline(true);
  await letter.getByRole("button",{name:"Aceitar",exact:true}).click();
  assert.equal((await local()).queue.length,1);
  const cached=await local();
  assert.equal(cached.queue[0].intent.type,"council-reply");
  await page.screenshot({path:join(output,"pedido-pessoal-na-fila.png")});
  await ctx.setOffline(false);
  await wait(async()=>!(await local()).queue.length);
  const saved=(await call({action:"state",world})).checkpoint.campaign;
  assert.equal(saved.decisions.at(-1).contact,person);
  assert.equal(saved.bonds[person],bondBefore+8);
  await page.reload();await home.waitFor();
  assert.equal((await local()).state.checkpoint.campaign.decisions.at(-1).contact,person);
  console.log("PASS pedido pessoal no Vale: contato, resposta offline, moral confirmada pelo servidor e histórico após recarga");
  console.log("PASS mundo compartilhado: resposta imediata offline, toque duplo, resposta perdida e reenvio idempotente, decisão de campo, descoberta e recarga");
}
