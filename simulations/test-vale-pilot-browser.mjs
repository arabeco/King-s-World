import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createPilotFixture, accounts } from "./lib/vale-pilot-fixture.mjs";
import { publicReign, sharedRegion, sharedValleyGeography, sharedEconomyMap } from "../supabase/functions/vale-pilot/pilot.generated.mjs";

const output=process.argv[3]??join(tmpdir(),"kings-world-pilot");
await mkdir(output,{recursive:true});
const origin=process.argv[2]??"http://127.0.0.1:5196";
assert.ok(["127.0.0.1","localhost","[::1]"].includes(new URL(origin).hostname),"O piloto de teste exige Vite local.");
const candidate=process.argv.includes("--candidata");
const publicTest=process.argv.includes("--publico");
// The local Playwright fixture intercepts every request to this origin. All other remote traffic is blocked.
const fixtureOrigin=process.argv.includes("--aab-local")?"https://wdmrdovkkrgzalnpqdxe.supabase.co":
  candidate?"http://127.0.0.1:6204":"https://vale-pilot-fixture.invalid";
const scale=process.argv.includes("--escala");
const visitComparison=process.argv.includes("--comparar-visitas");
assert.ok(!visitComparison||scale,"A comparação de visitas exige --escala.");
const extraAccounts=scale?Object.fromEntries(Array.from({length:8},(_,i)=>["escala"+i,randomUUID()])):{};
const fixture=await createPilotFixture(extraAccounts);
const browser=await chromium.launch({channel:"chromium"});
const errors=[];
const candidateSaveKey="kw:vale-campanha-25d:v1:vale-ampliado";
async function session(actor){
  const ctx=await browser.newContext({viewport:{width:1280,height:720},serviceWorkers:"block"});
  let externalAuth;
  await ctx.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin===new URL(origin).origin)return route.continue();
    if(url.pathname.includes("/auth/v1/"))externalAuth=url.origin;
    return route.abort();
  });
  await ctx.route(fixtureOrigin+"/**",async route=>{
    const request=route.request();
    const path=new URL(request.url()).pathname;
    if(path==="/rest/v1/rpc/kw_public_valleys"){
      const data=await fixture.db.transaction(async tx=>{
        if(request.headers().authorization?.includes("Bearer eyJ"))await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[accounts[actor]]);
        return (await tx.query("select public.kw_public_valleys() as worlds")).rows[0].worlds;
      });
      return route.fulfill({json:data});
    }
    if(path==="/rest/v1/rpc/kw_solo_read")return route.fulfill({contentType:"application/json",body:"null"});
    if(path==="/auth/v1/token"){
      const u={id:accounts[actor],email:actor+"@example.test",aud:"authenticated",role:"authenticated",created_at:new Date().toISOString(),
        app_metadata:{provider:"email",providers:["email"]},user_metadata:{}};
      const token="eyJhbGciOiJub25lIn0."+Buffer.from(JSON.stringify({sub:u.id,exp:Math.floor(Date.now()/1000)+3600})).toString("base64url")+".";
      return route.fulfill({json:{access_token:token,token_type:"bearer",expires_in:3600,refresh_token:"test-"+actor,user:u}});
    }
    if(path==="/functions/v1/vale-pilot"){
      const response=await fixture.call(actor,request.postDataJSON());
      return route.fulfill({status:response.status,json:await response.json()});
    }
    if(path==="/auth/v1/user")return route.fulfill({json:{id:accounts[actor],email:actor+"@example.test"}});
    return route.fulfill({status:200,json:{}});
  });
  const page=await ctx.newPage();
  page.on("pageerror",error=>errors.push(error.message));
  if(publicTest){
    await page.goto(origin+"/reinado.html");
    await page.getByRole("link",{name:"Vale público",exact:true}).click();
    await page.getByRole("heading",{name:"Vale da Aurora"}).waitFor();
    await page.getByRole("link",{name:"Entrar ou criar conta"}).click();
  }else if(candidate){
    await page.goto(origin+"/reinado.html");
    await page.getByRole("link",{name:"Vale privado",exact:true}).click();
    await page.waitForURL("**/vale-piloto.html?origem=entrada");
  }else await page.goto(origin+"/vale-piloto.html");
  if(!publicTest)await page.getByRole("button",{name:"Entrar no Vale",exact:true}).click();
  await page.getByLabel("E-mail").fill(actor+"@example.test");
  await page.getByLabel("Senha").fill("teste-isolado");
  await page.getByRole("button",{name:"Entrar",exact:true}).click();
  try {
    if(publicTest)await page.getByLabel("Nome do seu império").waitFor();
    else await page.getByText("Seus mundos",{exact:true}).waitFor();
  } catch(error) {
    assert.ok(!externalAuth,"A autenticação do teste deve usar "+fixtureOrigin);
    throw error;
  }
  return {ctx,page};
}
async function read(actor,world,extra={}){
  return (await fixture.call(actor,{action:"state",world,...extra})).json();
}
const wait=async predicate=>{
  const deadline=Date.now()+12000;
  while(Date.now()<deadline){if(await predicate())return;await new Promise(resolve=>setTimeout(resolve,230));}
  assert.fail("O estado esperado não chegou.");
};
try {
  if(publicTest){
    const users=await Promise.all(["host","guest"].map(session));
    const link=users[0].page.url();
    const world=new URL(link).searchParams.get("publico");
    assert.ok(world);
    await Promise.all(users.map(async({page},index)=>{
      await page.getByLabel("Nome do seu império").fill(index?"Bosque":"Rio");
      await page.getByRole("button",{name:"Entrar no Vale",exact:true}).click();
      await page.getByRole("dialog",{name:"Reinado",exact:true}).waitFor();
      assert.equal(new URL(page.url()).searchParams.get("mundo"),world);
    }));
    const {page}=users[0];
    await page.goto(link);
    await page.getByRole("button",{name:"Continuar meu império"}).click();
    await page.getByRole("dialog",{name:"Reinado",exact:true}).waitFor();
    for(const actor of ["host","guest"]){
      const state=await read(actor,world);
      assert.deepEqual(state.realms.map(r=>r.name).sort(),["Bosque","Rio"]);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS login do Vale público em dois navegadores, impérios no mesmo mundo e retorno");
  }else if(process.argv.includes("--army")){
    const {verifyArmyOnline}=await import("./lib/army-online.mjs");
    await verifyArmyOnline({session,fixture,origin,fixtureOrigin,output,wait});
    assert.deepEqual(errors,[]);
  }else if(process.argv.includes("--cozy")){
    const {verifyCozyOnline}=await import("./lib/cozy-online.mjs");
    await verifyCozyOnline({session,fixture,origin,fixtureOrigin,output,wait});
    assert.deepEqual(errors,[]);
  }else if(process.argv.includes("--decisoes")){
    const {verifyDecisions}=await import("./lib/vale-decisions.mjs");
    await verifyDecisions({session,fixture,origin,fixtureOrigin,output,wait});
    assert.deepEqual(errors,[]);
  }else await verifyPilot();
} finally {await browser.close();await fixture.close();}

async function verifyPilot(){
  const {page:host,ctx:hostContext}=await session("host");
  const {page:guest}=await session("guest");
  await host.evaluate(()=>localStorage.setItem("kw:vale-reinado:v1","campanha-intacta"));
  const candidateSave=candidate?await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"):undefined;
  if(candidateSave)await host.evaluate(({key,value})=>localStorage.setItem(key,value),{key:candidateSaveKey,value:candidateSave});
  await host.getByRole("button",{name:"Criar mundo",exact:true}).click();
  const create=host.getByRole("form",{name:"Novo mundo"});
  await create.getByLabel("Nome do mundo").fill("Vale da Aurora");
  await create.getByLabel("Seu império").fill("Aurora");
  await create.getByRole("button",{name:"Fundar mundo",exact:true}).click();
  const dock=page=>page.getByRole("dialog",{name:"Reinado",exact:true});
  const tap=(page,name)=>dock(page).getByRole("button",{name,exact:true}).click();
  const overview=async page=>{
    await tap(page,"Explorar meu reino");
    await page.locator(".map-options summary").click();
    await page.getByRole("button",{name:"Visão geral do Vale"}).click();
  };
  await dock(host).waitFor();
  const world=new URL(host.url()).searchParams.get("mundo");
  assert.ok(world);
  const diplomacy=page=>page.getByRole("region",{name:"Diplomacia",exact:true});
  await dock(host).getByRole("button",{name:"Diplomacia"}).click();
  await diplomacy(host).getByRole("button",{name:"Convites e permanência",exact:true}).click();
  await diplomacy(host).getByRole("button",{name:"Gerar convite"}).click();
  const invitation=diplomacy(host).getByLabel("Link do convite");
  await invitation.waitFor();
  await guest.getByRole("button",{name:"Entrar por convite",exact:true}).click();
  const joinForm=guest.getByRole("form",{name:"Entrar por convite"});
  await joinForm.getByLabel("Código de convite").fill(await invitation.inputValue());
  await joinForm.getByLabel("Seu império").fill("Monte Azul");
  await joinForm.getByRole("button",{name:"Aceitar convite"}).click();
  await dock(guest).waitFor();
  await diplomacy(host).getByRole("button",{name:"Fechar diplomacia"}).click();
  const state=await read("host",world);
  const build=async name=>{
    await tap(host,name);
    const tray=host.locator(".build-tray");
    await tray.getByRole("button",{name:"Construir automaticamente"}).click();
    await tray.getByRole("button",{name:"Fechar catálogo"}).click();
  };
  const count=state.checkpoint.pieces.length;
  await build("Construir a primeira casa");
  await wait(async()=>(await read("host",world)).checkpoint.pieces.length===count+1);
  const house=(await read("host",world)).checkpoint.pieces.at(-1);
  assert.equal(house.kind,"house");
  await overview(guest);
  await guest.locator("[data-neighbor]").filter({hasText:"Aurora"}).click();
  await guest.waitForFunction(({world,account,region,slot,x,y})=>{
    const cache=JSON.parse(localStorage.getItem("kw:vale-shared:campaign:v1:"+account+":"+world)??"null");
    return cache?.regions[region]?.pieces?.[slot]?.some(p=>p.x===x&&p.y===y);
  },{world,account:accounts.guest,region:sharedRegion(house),slot:state.slot,x:house.x,y:house.y});
  await hostContext.setOffline(true);
  await host.waitForFunction(()=>!navigator.onLine);
  await build("Construir jardim");
  await host.waitForFunction(({world,account})=>JSON.parse(localStorage.getItem("kw:vale-shared:campaign:v1:"+account+":"+world)??"null")?.queue?.length===1,
    {world,account:accounts.host});
  await hostContext.setOffline(false);
  await wait(async()=>(await read("host",world)).checkpoint.pieces.length===count+2);
  assert.equal((await read("host",world)).checkpoint.pieces.at(-1).kind,"garden");
  assert.equal(await host.evaluate(()=>localStorage.getItem("kw:vale-reinado:v1")),"campanha-intacta");
  await host.reload();
  await tap(host,"Governo");
  await dock(host).getByRole("button",{name:"Corte",exact:true}).click();
  await host.getByRole("region",{name:"Corte do império"}).waitFor();
  await host.locator(".reign-scene-close:visible").click();
  await dock(host).getByRole("button",{name:"Conselho",exact:true}).click();
  await host.getByRole("region",{name:"Conselho do império"}).waitFor();
  await host.getByRole("region",{name:"Conselho do império"}).getByRole("button",{name:/Fechar/}).click();
  await tap(host,"Legado");
  await tap(host,"Livro do Reinado");
  await host.getByRole("heading",{name:"Livro do Reinado"}).waitFor();
  await host.locator(".reign-scene-close:visible").click();
  await tap(host,"Reinado");
  await dock(host).getByRole("button",{name:"Diplomacia",exact:true}).click();
  await diplomacy(host).getByRole("button",{name:"Ligações",exact:true}).click();
  await diplomacy(host).getByRole("button",{name:"Propor ligação"}).click();
  await guest.locator(".exit-map").click();
  await dock(guest).getByRole("button",{name:"Diplomacia",exact:true}).click();
  await diplomacy(guest).getByRole("button",{name:"Ligações",exact:true}).click();
  await diplomacy(guest).getByRole("button",{name:"Aceitar ligação"}).click();
  await wait(async()=>(await read("host",world)).links.length===1);
  await diplomacy(host).getByRole("button",{name:"Comércio",exact:true}).click();
  await diplomacy(host).getByRole("button",{name:"Propor troca",exact:true}).click();
  await diplomacy(host).getByRole("note",{name:"Efeito estimado no meu tesouro"}).waitFor();
  await diplomacy(host).locator(".reign-market-recipient select").selectOption({label:"Monte Azul"});
  await diplomacy(host).getByRole("button",{name:"Enviar proposta",exact:true}).click();
  await diplomacy(guest).getByRole("button",{name:"Comércio",exact:true}).click();
  await diplomacy(guest).getByRole("note",{name:"Efeito estimado no meu tesouro"}).waitFor();
  await diplomacy(guest).getByRole("button",{name:"Aceitar troca",exact:true}).click();
  await diplomacy(guest).getByText("Recibo de troca",{exact:true}).waitFor();
  await diplomacy(guest).getByRole("button",{name:"Fechar diplomacia"}).click();
  await overview(guest);
  await guest.locator("[data-neighbor]").filter({hasText:"Aurora"}).waitFor();
  await guest.waitForTimeout(800);
  await guest.screenshot({path:join(output,"vale-campanha-compartilhada.png")});
  await guest.locator("[data-neighbor]").filter({hasText:"Aurora"}).click();
  await guest.waitForTimeout(1200);
  await guest.screenshot({path:join(output,"vale-campanha-capital-vizinha.png")});
  await diplomacy(host).getByRole("button",{name:"Soberanos",exact:true}).click();
  await diplomacy(host).getByRole("button",{name:"Convites e permanência",exact:true}).click();
  await diplomacy(host).getByRole("button",{name:"Abandonar este Vale"}).click();
  await diplomacy(host).getByRole("button",{name:"Continuar neste Vale"}).click();
  assert.equal((await read("host",world)).realms.length,2);
  await diplomacy(host).getByRole("button",{name:"Abandonar este Vale"}).click();
  await diplomacy(host).getByRole("button",{name:"Liberar vaga e sair definitivamente"}).click();
  await host.getByRole("heading",{name:"Seus mundos"}).waitFor();
  await wait(async()=>(await read("guest",world)).realms.every(realm=>realm.name!=="Aurora"));
  await guest.locator(".exit-map").click();
  await dock(guest).getByRole("button",{name:"Diplomacia",exact:true}).click();
  await diplomacy(guest).getByRole("heading",{name:"Aurora",exact:true}).waitFor({state:"hidden"});
  if(candidateSave){
    assert.equal(await host.evaluate(key=>localStorage.getItem(key),candidateSaveKey),candidateSave);
    await host.getByRole("link",{name:"Voltar à entrada",exact:true}).click();
    await host.getByRole("link",{name:/Continuar meu reinado/}).waitFor();
  }
  if(scale){
    const scaleWorld=(await fixture.call("guest",{action:"create",title:"Vale de escala",name:"Monte Azul",seats:10}));
    assert.equal(scaleWorld.status,200);
    const {id:scaleId}=await scaleWorld.json();
    for(const [index,actor] of ["other",...Object.keys(extraAccounts)].entries()){
      const invite=await fixture.call("guest",{action:"invite",world:scaleId});
      assert.equal(invite.status,200);
      const {code}=await invite.json();
      const join=await fixture.call(actor,{action:"join",code,name:"Domínio "+(index+1)});
      assert.equal(join.status,200);
    }
    const full=await read("guest",scaleId);
    assert.equal(full.realms.length,10);
    if(visitComparison){
      // Seed only the disposable database, using the same placement rules and projection as the pilot.
      const geography=sharedValleyGeography(full.seed,full.version);
      await fixture.db.transaction(async tx=>{
        const {rows}=await tx.query("select slot,checkpoint from vale_pilot.members where world=$1",[scaleId]);
        for(const {slot,checkpoint} of rows){
          const rules=sharedEconomyMap(geography,slot);
          const places=rules.places(checkpoint);
          const {x,y}=places[0].center;
          const original=checkpoint.pieces.length;
          for(let dy=-9;dy<=9&&checkpoint.pieces.length<original+40;dy++){
            for(let dx=-9;dx<=9&&checkpoint.pieces.length<original+40;dx++){
              const piece={x:x+dx,y:y+dy,kind:Math.abs(dx*3+dy)%5===0?"forge":"house",facing:Math.abs(dx+dy)%2};
              if(!rules.placement(piece,checkpoint.pieces,places))checkpoint.pieces.push(piece);
            }
          }
          assert.equal(checkpoint.pieces.length,original+40);
          await tx.query("update vale_pilot.members set checkpoint=$3,revision=revision+1 where world=$1 and slot=$2",
            [scaleId,slot,JSON.stringify(checkpoint)]);
          await tx.query("select vale_pilot.project($1,$2,$3)",[scaleId,slot,JSON.stringify(publicReign(checkpoint,rules))]);
        }
      });
    }
    const pieces=(await fixture.db.query("select sum(jsonb_array_length(checkpoint->'pieces')) as total from vale_pilot.members where world=$1 and departed_at is null",[scaleId])).rows[0].total;
    async function measureVisit(guest,mode){
      const query=visitComparison?"&diagnostico=1"+(mode==="anterior"?"&visita=anterior":""):"";
      await guest.goto(origin+"/vale-piloto.html?mundo="+scaleId+query);
      await guest.getByRole("button",{name:"Meu império"}).waitFor();
      await guest.getByRole("button",{name:"Visão geral do Vale"}).click();
      await guest.locator("[data-neighbor]").filter({hasText:"Domínio 1"}).waitFor();
      async function sample(action){
        await guest.evaluate(()=>{
          const times=[];
          const collect=now=>{times.push(now);window.valeScaleFrames.pending=requestAnimationFrame(collect);};
          window.valeScaleFrames={times,pending:requestAnimationFrame(collect)};
        });
        await action();
        const gaps=await guest.evaluate(()=>{
          const {times,pending}=window.valeScaleFrames;
          cancelAnimationFrame(pending);
          return times.slice(1).map((at,i)=>at-times[i]);
        });
        assert.ok(gaps.length>=15);
        return {samples:gaps.length,p95Ms:Number(gaps.toSorted((a,b)=>a-b)[Math.ceil(gaps.length*.95)-1].toFixed(1))};
      }
      const overview=await sample(()=>guest.waitForTimeout(1100));
      const regional=[];
      let started=Date.now(),phase="first";
      const onResponse=async response=>{
        if(!response.url().includes("/functions/v1/vale-pilot"))return;
        const body=response.request().postDataJSON();
        if(body?.action==="state"&&Object.keys(body.regions??{}).length){
          const row={phase,ms:Date.now()-started,regions:Object.keys(body.regions).length,status:response.status()};
          const delta=await response.json().catch(()=>null);
          regional.push({...row,delta:Object.keys(delta?.regions??{}).length});
        }
      };
      guest.on("response",onResponse);
      const neighbor=guest.locator("[data-neighbor]").filter({hasText:/^Domínio 1$/});
      const flight=async()=>{
        await neighbor.click();
        await guest.waitForTimeout(1250);
      };
      const visit=await sample(flight);
      if(visitComparison){
        await wait(()=>regional.some(row=>row.phase==="first"&&row.delta>0));
        await guest.getByRole("button",{name:"Visão geral do Vale"}).click();
        await neighbor.waitFor();
        await guest.waitForTimeout(800);
        started=Date.now();phase="return";
      }
      const revisit=visitComparison?await sample(flight):undefined;
      const drag=async()=>{
        await guest.mouse.move(650,342);
        await guest.mouse.down();
        await guest.mouse.move(430,305,{steps:30});
        await guest.mouse.move(650,342,{steps:30});
        await guest.mouse.up();
      };
      const firstDrag=await sample(drag);
      await guest.waitForTimeout(600);
      const repeatDrag=await sample(drag);
      guest.off("response",onResponse);
      return {mode,overview,visit,revisit,firstDrag,repeatDrag,regional};
    }
    const cases=[];
    if(visitComparison){
      for(const mode of ["anterior","atual","atual","anterior"]){
        const sample=await session("guest");
        try{
          const result=await measureVisit(sample.page,mode);
          cases.push(result);
          console.log(JSON.stringify(result));
        }finally{await sample.ctx.close();}
      }
    }else cases.push(await measureVisit(guest,"atual"));
    const report={realms:full.realms.length,pieces:Number(pieces),seed:full.seed,viewport:[1280,720],cases};
    await writeFile(join(output,"escala-local.json"),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
  }
  assert.deepEqual(errors,[]);
  console.log("PASS entry, artistic campaign screens, editing, live neighbor projection, offline queue, protected legacy save, route, trade and voluntary departure");
}
