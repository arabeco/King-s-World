import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createClient} from "@supabase/supabase-js";
import {chromium} from "playwright";
import {sharedValleyGeography,sharedEconomyMap,sharedRegion} from "../supabase/functions/vale-pilot/pilot.generated.mjs";
const dir="reports/kw-reinado-34",run=promisify(execFile);
await mkdir(dir,{recursive:true});
const env=Object.fromEntries((await readFile(".env.local","utf8")).split(/\r?\n/).filter(l=>/^[A-Z_0-9]+=/.test(l)).map(l=>{
 const i=l.indexOf("=");return [l.slice(0,i),l.slice(i+1).trim().replace(/^["']|["']$/g,"")];
}));
const url=env.NEXT_PUBLIC_SUPABASE_URL;assert.equal(new URL(url).hostname,"wdmrdovkkrgzalnpqdxe.supabase.co");
const options={auth:{persistSession:false,autoRefreshToken:false}},admin=createClient(url,env.SUPABASE_SECRET_KEY,options);
const origin=process.argv[2]??"http://127.0.0.1:6262";assert.equal(new URL(origin).hostname,"127.0.0.1");
const users=[],clients=[],steps=[],cleanupErrors=[],tag=randomUUID().slice(0,8);
let world,browser,success=false,failure;
const title="QA Pintura 34 "+tag;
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
  const email="qa-reinado34-"+tag+"-"+i+"@example.com",password=randomUUID()+randomUUID();
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{qa_run:tag}});
  assert.equal(created.error,null,created.error?.message);users.push({id:created.data.user.id,email,password});
  const client=createClient(url,env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_ANON_KEY,options);
  const signed=await client.auth.signInWithPassword({email,password});assert.equal(signed.error,null,signed.error?.message);clients.push(client);
 }
 world=(await call(0,{action:"create",title,mode:"private",seats:2,name:"QA Aurora"})).id;
 const invite=await call(0,{action:"invite",world});await call(1,{action:"join",code:invite.code,name:"QA Bosque"});
 const initial=await call(0,{action:"state",world});
 const geo=sharedValleyGeography(initial.seed,initial.version),map=sharedEconomyMap(geo,initial.slot),city=map.places(initial.checkpoint)[0];
 let cells;
 for(let y=city.bounds.min.y;y<city.bounds.max.y&&!cells;y++)for(let x=city.bounds.min.x;x<city.bounds.max.x-3&&!cells;x++){
  const row=Array.from({length:4},(_,i)=>({x:x+i,y}));
  if(row.every(cell=>sharedRegion(cell)===sharedRegion(row[0])&&!map.placement({...cell,kind:"house",facing:0},initial.checkpoint.pieces,[city])))cells=row;
 }
 assert.ok(cells);const [a,b,c,d]=cells;
 const checkpoint=initial.checkpoint;
 checkpoint.campaign.rank="noble";checkpoint.campaign.stock={food:100,materials:100,gold:100};
 checkpoint.pieces.push(...[a,b,c].map(cell=>({...cell,kind:"tree",facing:0,natural:true})));
 const payload=JSON.stringify(checkpoint).replaceAll("'","''");
 await sql("live-seed","update vale_pilot.members set checkpoint='"+payload+"'::jsonb,revision=revision+1 where world='"+world+"'::uuid and account='"+users[0].id+"'::uuid and exists(select 1 from vale_pilot.worlds where id='"+world+"'::uuid and owner='"+users[0].id+"'::uuid and title='"+title+"');");
 await command(0,{type:"build",kind:"tree",...d,facing:0});
 await command(0,{type:"hire",hero:"mira"});
 record("duas contas e mundo privado real; cenário de QA com três árvores naturais e árvore manual construída pela API");
 const region=sharedRegion(a),seenBefore=await call(1,{action:"state",world,regions:{[region]:-1}});
 assert.ok(seenBefore.regions[region].pieces[initial.slot].some(p=>p.kind==="tree"&&p.x===a.x&&p.y===a.y));
 browser=await chromium.launch({channel:"chromium"});
 const ctx=await browser.newContext({viewport:{width:1080,height:720},reducedMotion:"reduce"}),page=await ctx.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(25000);
 await page.goto(origin+"/vale-piloto.html");
 await page.getByRole("button",{name:"Entrar no Vale",exact:true}).click();
 await page.getByLabel("E-mail").fill(users[0].email);await page.getByLabel("Senha").fill(users[0].password);
 await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByText("Seus mundos",{exact:true}).waitFor();
 const playUrl=origin+"/vale-piloto.html?origem=entrada&mundo="+world+"&perfil=1";
 await page.goto(playUrl);
 const home=page.getByRole("dialog",{name:"Reinado",exact:true});await home.waitFor();
 assert.equal(await home.getByRole("button",{name:"Avançar 8 horas"}).count(),0);
 await home.getByRole("button",{name:"Explorar meu reino",exact:true}).click();
 const button=name=>page.getByRole("button",{name,exact:true});
 await button("Construir").click();
 await page.getByLabel("Finalidade da construção").selectOption({label:"Terreno"});
 await button("Ruas e pavimento").click();
 await page.locator(".reign-urban-editor").getByRole("button",{name:"Pavimento",exact:true}).click();
 const panel=page.getByRole("region",{name:"Pavimento decorativo"});
 await panel.getByLabel("Material").selectOption("grass");
 const targets=await page.evaluate(async cells=>{
  const {project}=await import("/prototype/valley.ts");
  const base=project(cells[0].x+.5,cells[0].y+.5),camera={x:base.x-190,y:base.y,zoom:1};
  window.__valeRenderAudit.camera(camera);
  return cells.map(cell=>{const p=project(cell.x+.5,cell.y+.5);return {x:innerWidth/2+(p.x-camera.x),y:innerHeight/2+(p.y-camera.y)}});
 },[a,b]);
 await page.waitForTimeout(500);
 const before=(await call(0,{action:"state",world})).checkpoint;
 await page.mouse.click(targets[0].x,targets[0].y);await page.mouse.click(targets[1].x,targets[1].y);
 await panel.getByText("2 lotes · 2 ouro",{exact:true}).waitFor();
 await page.screenshot({path:dir+"/live-grama-previa.png"});
 const storage="kw:vale-shared:campaign:v1:"+users[0].id+":"+world;
 await ctx.setOffline(true);await panel.getByRole("button",{name:"Aplicar trecho",exact:true}).click();
 const queue=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).queue,storage);
 assert.equal(queue.length,1);const queuedId=queue[0].id;
 assert.equal((await call(0,{action:"state",world})).checkpoint.pieces.filter(p=>p.kind==="grass").length,0);
 await ctx.setOffline(false);
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).queue.length===0,storage,{timeout:30000});
 const grassed=(await call(0,{action:"state",world})).checkpoint;
 assert.ok(Math.abs(before.campaign.stock.gold-grassed.campaign.stock.gold-2)<.1);
 for(const cell of [a,b]){
  assert.ok(grassed.pieces.some(p=>p.kind==="grass"&&p.surface&&p.x===cell.x&&p.y===cell.y));
  assert.ok(!grassed.pieces.some(p=>p.kind==="tree"&&p.x===cell.x&&p.y===cell.y));
 }
 assert.ok(grassed.pieces.some(p=>p.kind==="tree"&&!p.natural&&p.x===d.x&&p.y===d.y));
 const duplicate=await command(0,queue[0].intent,queuedId);
 assert.ok(Math.abs(duplicate.checkpoint.campaign.stock.gold-grassed.campaign.stock.gold)<.1);
 await page.screenshot({path:dir+"/live-grama-confirmada.png"});
 record("pintura pela interface, fila sem rede, confirmação real, árvores naturais removidas e custo único de dois ouros");
 const peer=await call(1,{action:"state",world,regions:{[region]:-1}}),publicPieces=peer.regions[region].pieces[initial.slot];
 assert.ok([a,b].every(cell=>publicPieces.some(p=>p.kind==="grass"&&p.x===cell.x&&p.y===cell.y)));
 assert.ok(!publicPieces.some(p=>p.kind==="tree"&&[a,b].some(cell=>p.x===cell.x&&p.y===cell.y)));
 await command(1,{type:"urban-edit",mode:"surface",operation:"paint",material:"grass",points:[a]},undefined,/suas cidades|mesma cidade/);
 const unchanged=(await call(0,{action:"state",world})).checkpoint;
 assert.deepEqual(unchanged.pieces,grassed.pieces);
 record("segundo jogador vê a grama e a remoção das árvores; edição no reino alheio é recusada");
 await command(0,{type:"urban-edit",mode:"surface",operation:"paint",material:"inlaid-stone",points:[a]},undefined,/locked_pavement/);
 const stone=await command(0,{type:"urban-edit",mode:"surface",operation:"paint",material:"stone",points:[a,b]});
 const marble=await command(0,{type:"urban-edit",mode:"surface",operation:"paint",material:"marble",points:[a,b]});
 assert.ok(Math.abs(stone.checkpoint.campaign.stock.materials-marble.checkpoint.campaign.stock.materials-2)<.1);
 await command(0,{type:"build",kind:"house",...c,facing:0});
 const built=(await call(0,{action:"state",world})).checkpoint;
 assert.ok(built.pieces.some(p=>p.kind==="house"&&p.x===c.x&&p.y===c.y));
 assert.ok(!built.pieces.some(p=>p.kind==="tree"&&p.x===c.x&&p.y===c.y));
 assert.ok(built.pieces.some(p=>p.kind==="tree"&&!p.natural&&p.x===d.x&&p.y===d.y));
 record("sobrepintura pedra para mármore cobra a diferença, Embutidos bloqueado em Nobre e obra limpa a terceira árvore natural");
 await page.reload();await home.waitFor();
 const persisted=(await call(0,{action:"state",world})).checkpoint;
 assert.ok([a,b].every(cell=>persisted.pieces.some(p=>p.kind==="marble"&&p.surface&&p.x===cell.x&&p.y===cell.y)));
 assert.ok(persisted.pieces.some(p=>p.kind==="house"&&p.x===c.x&&p.y===c.y));
 await page.screenshot({path:dir+"/live-reaberto.png"});
 assert.deepEqual(errors,[]);record("persistência após reabrir e interface sem erros");success=true;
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
 await writeFile(dir+"/live-result.json",JSON.stringify({success,failure,project:"wdmrdovkkrgzalnpqdxe",scope:"UI local contra Supabase real; cenário controlado de árvores naturais e nível Nobre",steps,cleanupErrors},null,2));
 if(cleanupErrors.length)throw Error("Limpeza de QA incompleta: "+cleanupErrors.join("; "));
}
