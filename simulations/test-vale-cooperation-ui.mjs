import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import nextEnv from "@next/env";
import { chromium } from "playwright";
import { createValeCooperationFixture } from "./lib/vale-cooperation-fixture.mjs";

const live=process.argv.includes("--live");
const touch=process.argv.includes("--touch");
const game=process.env.KW_VALE_TEST_URL??"http://127.0.0.1:5187/imperio.html?jogar=1";
const tokens={host:"c1111111-1111-4111-8111-111111111111",guest:"c2222222-2222-4222-8222-222222222222"};
const accounts=Object.keys(tokens).map(token=>({token,email:"vale-qa-"+randomUUID()+"@example.invalid",password:"Aa1!"+randomUUID()}));
const created=[];
let admin,fixture,browser;
const checked=response=>{if(response.error)throw Error(response.error.message);return response.data;};
async function call(player,action,body={}) {
  if(fixture){
    const response=await fixture.call(player.token,{action,...body});
    const data=await response.json();
    if(data.error)throw Error(data.error);
    return data;
  }
  const data=checked(await player.client.functions.invoke("vale-cooperation",{body:{action,...body}}));
  if(data.error)throw Error(data.error);
  return data;
}
async function diplome(page) {
  await page.getByRole("button",{name:"Diplomacia",exact:true}).click();
  return page.getByRole("region",{name:"Diplomacia",exact:true});
}
async function join(player) {
  const context=await browser.newContext({viewport:{width:1130,height:720},hasTouch:touch,reducedMotion:"reduce"});
  if(fixture){
    await context.addInitScript(({token,id,email})=>{
      if(!localStorage.getItem("kw-auth"))localStorage.setItem("kw-auth",JSON.stringify({
        access_token:token,refresh_token:token,expires_at:Date.now()/1000+3600,
        user:{id,email,app_metadata:{},user_metadata:{}},
      }));
    },{token:player.token,id:tokens[player.token],email:player.email});
    await context.route(/\/(?:functions|rest)\/v1\//,async route=>{
      const incoming=route.request();
      const request=new Request(incoming.url(),{method:incoming.method(),headers:incoming.headers(),body:incoming.postData()??undefined});
      const response=request.url.includes("/functions/")?await fixture.edge(request):await fixture.rest(request);
      await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
    });
  }
  const page=await context.newPage();
  page.setDefaultTimeout(18000);
  await page.goto(game);
  const panel=await diplome(page);
  if(live){
    await panel.getByLabel("E-mail").fill(player.email);
    await panel.getByLabel("Senha").fill(player.password);
    await panel.getByRole("button",{name:"Entrar",exact:true}).click();
  }
  await panel.getByRole("heading",{name:/Cópia privada do reinado solo/}).waitFor();
  await panel.getByRole("button",{name:"Publicar só por código",exact:true}).click();
  const codeField=panel.getByLabel("Código para convidados");
  await codeField.waitFor();
  const code=await codeField.inputValue();
  await panel.getByRole("button",{name:"Comércio e projetos",exact:true}).click();
  await panel.getByRole("button",{name:"Entrar no reinado cooperativo",exact:true}).click();
  await panel.getByRole("button",{name:"Confirmar entrada",exact:true}).click();
  await panel.getByRole("button",{name:"Propor troca",exact:true}).waitFor();
  return {panel,page,context,code};
}
try {
  if(live){
    nextEnv.loadEnvConfig(process.cwd(),false,{info(){},error(){}});
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
    assert.equal(new URL(url).hostname,"wdmrdovkkrgzalnpqdxe.supabase.co");
    const secret=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
    const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const options={auth:{persistSession:false,autoRefreshToken:false}};
    admin=createClient(url,secret,options);
    for(const entry of accounts){
      created.push(checked(await admin.auth.admin.createUser({email:entry.email,password:entry.password,email_confirm:true})).user.id);
      entry.client=createClient(url,key,options);
      checked(await entry.client.auth.signInWithPassword({email:entry.email,password:entry.password}));
    }
  } else {
    fixture=await createValeCooperationFixture(tokens);
    assert.equal((await fixture.call("invalid",{action:"state"})).status,401);
  }

  browser=await chromium.launch({channel:"chromium"});
  const [host,guest]=accounts;
  const a=await join(host),b=await join(guest);
  const initial=(await call(host,"state")).row;
  assert.equal(initial.checkpoint.campaign.stock.gold,28);
  assert.ok(initial.checkpoint.pieces.length>20);
  const untrusted=await call(host,"batch",{id:randomUUID(),intents:[
    {type:"credit",stock:{gold:999000}},{type:"build",kind:"university",x:14,y:10,facing:0,rank:"imperial"},
  ]});
  assert.equal(untrusted.errors.length,2);
  assert.ok(untrusted.errors.every(Boolean));
  assert.ok(untrusted.row.checkpoint.campaign.stock.gold<100);

  await a.page.getByRole("button",{name:"Fechar Diplomacia"}).click();
  await a.page.getByRole("button",{name:"Mapa",exact:true}).click();
  const plot=await a.page.evaluate(async pieces=>{
    const {project,centerCamera}=await import("/prototype/valley.ts");
    const {cities,territoryError}=await import("/prototype/cities.ts");
    const rect=document.querySelector("canvas").getBoundingClientRect();
    const {min,max}=cities[0].bounds;
    const camera=centerCamera(rect.width,rect.height);
    for(let x=min.x;x<=max.x;x++)for(let y=min.y;y<=max.y;y++){
      if(territoryError({x,y,kind:"house",facing:0},pieces))continue;
      const cell=project(x+.5,y+.5);
      const sx=rect.x+rect.width/2+(cell.x-camera.x)*camera.zoom;
      const sy=rect.y+rect.height/2+(cell.y-camera.y)*camera.zoom;
      if(sx>200&&sx<rect.width-200&&sy>150&&sy<rect.height-150)return {x,y,sx,sy};
    }
    throw Error("Sem lote visível");
  },initial.checkpoint.pieces);
  await a.page.getByRole("button",{name:"Construir",exact:true}).click();
  await a.page.getByRole("button",{name:/Casa rural/}).click();
  await a.context.setOffline(true);
  await a.page.mouse.click(plot.sx,plot.sy);
  await a.page.getByText("Casa rural no mapa.",{exact:true}).waitFor();
  await a.page.getByRole("button",{name:"Corte",exact:true}).click();
  const court=a.page.getByRole("region",{name:"Corte do império",exact:true});
  const hire=court.getByRole("button",{name:"Convidar para a corte",exact:true});
  await hire.click();
  await court.getByRole("button",{name:"Nomear governador",exact:true}).waitFor();
  const storedKey="kw:vale-cooperative:v1:"+initial.owner;
  assert.ok(await a.page.evaluate(key=>JSON.parse(localStorage.getItem(key)).queue.length,storedKey));
  await a.context.setOffline(false);
  for(let i=0;i<20;i++){
    const pending=await a.page.evaluate(key=>JSON.parse(localStorage.getItem(key)).queue.length,storedKey);
    if(!pending)break;
    if(i===19)throw Error("A intenção offline não chegou ao servidor");
    await new Promise(resolve=>setTimeout(resolve,350));
  }
  const afterHire=(await call(host,"state")).row;
  assert.ok(Object.values(afterHire.checkpoint.campaign.history.court).some(value=>value.invitedAt!==undefined));
  assert.ok(afterHire.checkpoint.pieces.some(piece=>piece.kind==="house"&&piece.x===plot.x&&piece.y===plot.y));
  assert.ok(afterHire.checkpoint.campaign.stock.materials<79);
  if(!live){
    const button=name=>a.page.getByRole("button",{name,exact:true});
    const checkpoint=async()=> (await call(host,"state")).row.checkpoint;
    const waitUntil=async predicate=>{
      for(let i=0;i<50;i++){
        const state=await checkpoint();
        if(predicate(state))return state;
        await new Promise(resolve=>setTimeout(resolve,150));
      }
      throw Error("A confirmação do editor não chegou ao servidor.");
    };
    await button("Fechar corte").click();
    await button("Construir").click();
    await button("Fechar catálogo").click();
    const tools=a.page.getByRole("navigation",{name:"Ferramentas de construção"});
    await tools.getByRole("button",{name:"Pavimento",exact:true}).click();
    await a.page.mouse.click(plot.sx,plot.sy);
    await a.page.getByText("1 lotes · 1 materiais",{exact:true}).waitFor();
    await button("Aplicar trecho").click();
    const paved=await waitUntil(state=>state.pieces.some(piece=>piece.surface&&piece.x===plot.x&&piece.y===plot.y));
    const undo=paved.mapUndo.id;
    await tools.getByRole("button",{name:"Desfazer",exact:true}).click();
    await waitUntil(state=>!state.mapUndo&&!state.pieces.some(piece=>piece.surface&&piece.x===plot.x&&piece.y===plot.y));
    const duplicate=await call(host,"batch",{id:randomUUID(),intents:[{type:"undo-map",id:undo}]});
    assert.deepEqual(duplicate.errors,["invalid_undo"]);
    assert.ok(duplicate.row.checkpoint.pieces.some(piece=>piece.kind==="house"&&piece.x===plot.x&&piece.y===plot.y));
    await tools.getByRole("button",{name:"Sair",exact:true}).click();
  }
  await diplome(a.page);
  await a.panel.getByRole("button",{name:"Publicar no diretório",exact:true}).click();
  await a.panel.getByText("Mapa publicado para visitas.",{exact:true}).waitFor();
  await a.panel.getByRole("button",{name:"Comércio e projetos",exact:true}).click();

  async function quantity(panel,label,value){
    if(!touch){await panel.getByLabel(label).fill(String(value));return;}
    const control=panel.getByRole("group",{name:label,exact:true});
    const output=control.locator("output");
    let current=Number(await output.innerText());
    assert.equal(await control.locator('input[type="number"]').count(),0);
    while(current!==value){
      await control.getByRole("button",{name:new RegExp(`^${current<value?"Aumentar":"Diminuir"} `)}).tap();
      const next=Number(await output.innerText());
      assert.ok(Math.abs(next-value)<Math.abs(current-value));
      current=next;
    }
  }
  async function propose(food,materials){
    await a.panel.getByRole("button",{name:"Propor troca",exact:true}).click();
    await a.panel.getByLabel("Código do soberano").fill(b.code);
    await quantity(a.panel,"Quantidade oferecida",food);
    await quantity(a.panel,"Quantidade pedida",materials);
    await a.panel.getByRole("button",{name:"Enviar proposta",exact:true}).click();
    await a.panel.getByText("Proposta enviada.",{exact:true}).waitFor();
  }
  const update=b.panel.getByRole("button",{name:"Atualizar comércio e projetos",exact:true});
  await propose(5,4);
  await update.click();
  const received=b.panel.getByRole("article",{name:"Proposta recebida",exact:true});
  if(!live)await received.getByText("De Vale do Rio",{exact:true}).waitFor();
  await received.locator('[data-direction="out"]').getByText("4 materiais",{exact:true}).waitFor();
  await received.locator('[data-direction="in"]').getByText("5 alimentos",{exact:true}).waitFor();
  if(!live){
    await mkdir("reports/vale-interface-jogavel",{recursive:true});
    await b.page.setViewportSize({width:844,height:390});
    await received.scrollIntoViewIfNeeded();
    await b.page.screenshot({path:"reports/vale-interface-jogavel/comercio.png"});
    await b.page.setViewportSize({width:1130,height:720});
  }
  await b.panel.getByRole("button",{name:"Aceitar troca",exact:true}).click();
  await b.panel.getByText("Troca concluída. Recibo registrado.",{exact:true}).waitFor();
  await a.panel.getByRole("button",{name:"Atualizar comércio e projetos",exact:true}).click();
  const accepted=a.panel.getByRole("article",{name:"Proposta enviada",exact:true});
  await accepted.getByText("Recibo de troca",{exact:true}).waitFor();
  await accepted.getByText(/^Aceita em /).waitFor();
  const [aState,bState]=await Promise.all([call(host,"state"),call(guest,"state")]);
  assert.ok(aState.row.checkpoint.campaign.stock.food<afterHire.checkpoint.campaign.stock.food-4.9);
  assert.ok(bState.row.checkpoint.campaign.stock.food>52.9);
  assert.ok(aState.row.checkpoint.campaign.stock.materials>afterHire.checkpoint.campaign.stock.materials+3.9);
  const [receipt]=((await call(guest,"status")).trades).filter(t=>t.accepted);
  await call(guest,"accept",{id:receipt.id});
  assert.equal((await call(guest,"state")).row.revision,bState.row.revision);

  await propose(3,2);
  await update.click();
  await b.panel.getByLabel("Consultar outra troca").selectOption({index:0});
  await b.panel.getByRole("button",{name:"Recusar troca",exact:true}).click();
  await b.panel.getByText("Proposta recusada.",{exact:true}).waitFor();
  await propose(2,1);
  const outgoing=a.panel.getByRole("article",{name:"Proposta enviada",exact:true}).filter({hasText:"2 alimentos"});
  await outgoing.getByRole("button",{name:"Cancelar proposta",exact:true}).click();
  await outgoing.getByText("Cancelada",{exact:true}).waitFor();

  for(const player of [a,b])await player.panel.getByRole("button",{name:"Alianças",exact:true}).click();
  await a.panel.getByLabel("Nome da aliança").fill("Aliança de teste");
  await a.panel.getByRole("button",{name:"Fundar aliança",exact:true}).click();
  await a.panel.getByLabel("Código de visita do império").fill(b.code);
  await a.panel.getByRole("button",{name:"Enviar convite",exact:true}).click();
  await a.panel.getByText("Convite enviado.",{exact:true}).waitFor();
  await b.panel.getByRole("button",{name:"Atualizar alianças",exact:true}).click();
  await b.panel.getByRole("button",{name:"Aceitar",exact:true}).click();
  await b.panel.getByText("2 de 5 impérios",{exact:true}).waitFor();
  if(!live){
    await b.page.setViewportSize({width:844,height:390});
    await b.panel.getByRole("heading",{name:"Soberanos da aliança"}).scrollIntoViewIfNeeded();
    await b.page.screenshot({path:"reports/vale-interface-jogavel/aliancas.png"});
    await b.page.setViewportSize({width:1130,height:720});
  }
  for(const player of [a,b]){
    await player.panel.getByRole("button",{name:"Comércio e projetos",exact:true}).click();
    await player.panel.getByRole("button",{name:"Projetos da aliança",exact:true}).click();
  }
  await a.panel.getByRole("button",{name:"Iniciar Ponte da Aliança",exact:true}).click();
  await a.panel.getByText("Obra iniciada.",{exact:true}).waitFor();

  async function contribute(player,resource,amount){
    if(touch)await player.panel.getByRole("group",{name:"Recurso da contribuição"})
      .getByRole("button",{name:{food:"Alimentos",materials:"Materiais",gold:"Ouro"}[resource],exact:true}).tap();
    else await player.panel.getByLabel("Recurso da contribuição").selectOption(resource);
    await quantity(player.panel,"Quantidade da contribuição",amount);
    await player.panel.getByRole("button",{name:"Contribuir para a obra",exact:true}).click();
    await player.panel.getByText("Contribuição registrada.",{exact:true}).waitFor();
  }
  await contribute(a,"food",24);
  await b.panel.getByRole("button",{name:"Atualizar comércio e projetos",exact:true}).click();
  await contribute(b,"materials",32);
  await contribute(b,"gold",12);
  await b.panel.getByText(/Os contribuintes receberam/).waitFor();
  await b.panel.getByRole("button",{name:"Alianças",exact:true}).click();
  await b.panel.getByRole("button",{name:"Sair da aliança",exact:true}).click();
  await b.panel.getByRole("button",{name:"Confirmar saída",exact:true}).click();
  await b.panel.getByText("Você saiu da aliança.",{exact:true}).waitFor();
  for(const player of [a,b]){
    await player.panel.getByRole("button",{name:"Fechar Diplomacia"}).click();
    await player.page.getByRole("button",{name:"Livro",exact:true}).click();
    await player.page.getByRole("button",{name:"Legado cooperativo",exact:true}).click();
    await player.page.getByRole("region",{name:"Legado cooperativo"}).getByText("Ponte da Aliança",{exact:true}).waitFor();
    await player.page.getByRole("button",{name:"Fechar livro",exact:true}).click();
  }
  await diplome(a.page);
  await a.panel.getByRole("button",{name:"Comércio e projetos",exact:true}).click();
  await a.panel.getByRole("button",{name:"Voltar ao reinado solo",exact:true}).click();
  const soloStock=await a.page.evaluate(()=>JSON.parse(localStorage.getItem("kw:vale-reinado:v1")).campaign.stock.gold);
  assert.ok(soloStock>=28);
  if(admin)assert.equal(checked(await admin.from("users").select("id").in("auth_user_id",created)).length,0);
  console.log("PASS economia cooperativa, fila offline, proposta/recusa/cancelamento, recibos e Livro em duas sessões "+(live?"reais":"locais"));
} finally {
  await browser?.close();
  await fixture?.close();
  for(const id of created)checked(await admin.auth.admin.deleteUser(id));
}

