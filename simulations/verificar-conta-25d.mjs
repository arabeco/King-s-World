import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {chromium} from "playwright";
import {preview} from "vite";
import {resolve} from "node:path";
const db=new PGlite();
const owner="a1000000-0000-4000-8000-000000000001";
const guest="kw:vale-campanha-25d:v1:vale-ampliado";
const key=guest+":"+owner;
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
insert into auth.users values ('${owner}'); create function auth.uid() returns uuid language sql as $$select '${owner}'::uuid$$;`);
await db.exec(await readFile("96_SQL_REINADO_PESSOAL.sql","utf8"));
await db.exec("set role authenticated");
await assert.rejects(db.query("select * from public.kw_solo_realms"),/permission denied/);
await assert.rejects(db.query("select public.kw_solo_read('a2000000-0000-4000-8000-000000000002')"),/KW_ACCOUNT_CHANGED/);
const app=await preview({configFile:false,build:{outDir:resolve("public")},preview:{host:"127.0.0.1",port:6254,strictPort:true}});
const browser=await chromium.launch({channel:"chromium"});
const ctx=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
const origin="http://127.0.0.1:6254";
const base=origin+"/jogar/";
const page=await ctx.newPage();
const errors=[];
const cloud=async()=>(await db.query("select public.kw_solo_read($1) as result",[owner])).rows[0].result;
const requests=[];
page.on("pageerror",e=>errors.push(e.message));
page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(origin))errors.push(r.url());});
await ctx.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===origin)return route.continue();
  requests.push(url.pathname);
  if(url.pathname==="/auth/v1/token"||url.pathname==="/auth/v1/signup"){
    const user={id:owner,email:"rainha@example.test",aud:"authenticated",role:"authenticated",app_metadata:{},user_metadata:{}};
    const token="eyJhbGciOiJub25lIn0."+Buffer.from(JSON.stringify({sub:owner,exp:Date.now()/1000+3600})).toString("base64url")+".";
    return route.fulfill({json:{access_token:token,refresh_token:"local",user,token_type:"bearer",expires_in:3600}});
  }
  if(url.pathname.includes("kw_solo_")){
    const {p_owner,p_expected,p_layout}=req.postDataJSON();
    try{
      const result=p_layout?(await db.query("select public.kw_solo_save($1,$2,$3) as result",[p_owner,p_expected,JSON.stringify(p_layout)])).rows[0].result:await cloud();
      return route.fulfill({json:result});
    }catch(error){return route.fulfill({status:409,json:{message:error.message}});}
  }
  if(url.pathname.includes("logout"))return route.fulfill({status:204});
  return route.abort();
});
const shot=name=>page.screenshot({path:"reports/kw-reinado-guia/web-"+name+".png"});
const tap=async (name,root=page)=>root.getByRole("button",{name,exact:true}).click();
const home=page.getByRole("dialog",{name:"Reinado",exact:true});
const build=async name=>{
  await tap(name,home);
  await tap("Construir automaticamente",page.locator(".build-tray"));
    await tap("Fechar catálogo",page.locator(".build-tray"));
  await home.getByRole("button",{name:"Desfazer construção"}).waitFor();
};
page.setDefaultTimeout(16000);
try{
  await page.goto(base+"reinado.html");
  await shot("inicio");
  await page.locator("#solo").click();
  await home.waitFor();
  await build("Construir a primeira casa");
  const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),guest);
  assert.equal(requests.length,0);
  await shot("home");
  await tap("Salvar na conta",home);
  await tap("Criar conta");
  await page.getByLabel("E-mail").fill("rainha@example.test");
  await page.getByLabel("Senha").fill("teste-local");
  await shot("cadastro");
  await tap("Criar e continuar");
  await page.locator("article").filter({hasText:"Salvo na conta"}).waitFor();
  await shot("conta");
  assert.equal((await cloud()).layout.syncStamp,before.syncStamp);
  assert.equal((await cloud()).revision,1);
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).syncStamp,guest),before.syncStamp);
  await page.getByRole("link",{name:"Continuar meu reinado"}).click();
  await home.waitFor();
  await build("Construir poço");
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k+":link"))?.revision===2,key);
  const remote=await cloud();
  assert.equal(remote.layout.pieces.at(-1).kind,"well");
  await assert.rejects(db.query("select public.kw_solo_save($1,1,$2)",[owner,JSON.stringify(remote.layout)]),/KW_REALM_CONFLICT/);
  await page.evaluate(k=>{
    const data=JSON.parse(localStorage.getItem(k));
    data.syncStamp=crypto.randomUUID();
    localStorage.setItem(k,JSON.stringify(data));
  },guest);
  await page.goto(base+"conta.html?salvar=1");
  await page.getByText("Qual reino você quer manter?").waitFor();
  await shot("conflito");
  await tap("Manter o reino da conta");
  await page.getByRole("link",{name:"Continuar meu reinado"}).waitFor();
  assert.equal((await cloud()).revision,2);
  await tap("Sair da conta");
  await page.waitForURL("**/reinado.html");
  await page.locator("#solo").click();
  await home.waitFor();
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).pieces.at(-1).kind,guest),"house");
  const freshLogin=async()=>{
    await page.goto(base+"reinado.html");
    await page.evaluate(()=>localStorage.clear());
    await page.goto(base+"conta.html");
    await page.getByLabel("E-mail").fill("rainha@example.test");
    await page.getByLabel("Senha").fill("teste-local");
    await tap("Entrar");
  };
  await freshLogin();
  await page.getByRole("link",{name:"Continuar meu reinado"}).click();
  await home.waitFor();
  await page.goto(base+"reinado.html");
  await page.getByRole("link",{name:"Continuar meu reinado",exact:true}).click();
  await home.waitFor();
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).pieces.at(-1).kind,key),"well");
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),guest),null);
  await db.exec("reset role;delete from public.kw_solo_realms;set role authenticated");
  await freshLogin();
  await page.getByRole("link",{name:"Começar um reinado"}).click();
  await home.waitFor();
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k+":link"))?.revision===1,key);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),guest),null);
  assert.notEqual((await cloud()).layout.valleySeed.seed,before.valleySeed.seed);
  await page.goto(base+"reinado.html");
  await page.evaluate(()=>localStorage.clear());
  const invitation="b2000000-0000-4000-8000-000000000009";
  await page.goto(base+"vale-piloto.html?convite="+invitation);
  await page.getByRole("link",{name:"Criar conta ou entrar com Google"}).click();
  await page.getByLabel("E-mail").fill("rainha@example.test");
  await page.getByLabel("Senha").fill("teste-local");
  await tap("Entrar");
  assert.equal(await page.getByLabel("Código de convite").inputValue(),invitation);
  await page.getByRole("link",{name:"Voltar à entrada"}).click();
  await page.waitForURL("**/reinado.html");
  assert.deepEqual(errors,[]);
  console.log("PASS visitante, cadastro, transferência, autosave, conflito, isolamento, saída, RLS, nova sessão, primeira partida na conta e convite");
}catch(err){
  await shot("erro");console.error(errors.slice(0,5),requests.slice(-6),(await page.locator("body").innerText()).slice(0,330));throw err;
}finally{await browser.close();app.httpServer.close();await db.close();}
