import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { build } from "esbuild";

const endpoint="https://vale-fixture.invalid";
const identifier=value=>{
  if(!/^[a-z_][a-z0-9_]*$/i.test(value))throw Error("Invalid fixture identifier");
  return value;
};
const sqlValue=value=>value!==null&&typeof value==="object"?JSON.stringify(value):value;
const json=(value,status=200)=>Response.json(value,{status});

export async function createValeCooperationFixture(accounts) {
  const db=new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
  `);
  for(const id of Object.values(accounts))await db.query("insert into auth.users values($1)",[id]);
  for(const filename of ["87_SQL_VALE_ONLINE.sql","88_SQL_VALE_ALIANCAS.sql","89_SQL_VALE_COMERCIO_INTERNO.sql",
      "90_SQL_VALE_PROJETOS_INTERNOS.sql","91_SQL_VALE_COOPERACAO.sql","92_SQL_VALE_SEMENTE_VISITA.sql","93_SQL_VALE_GEOGRAFIA_VISITA.sql"])
    await db.exec(await readFile(new URL("../../"+filename,import.meta.url),"utf8"));

  function actor(request) {
    const token=request.headers.get("authorization")?.replace("Bearer ","");
    return accounts[token];
  }
  async function rpc(database,fn,args) {
    const params=Object.entries(args??{});
    const query="select public."+identifier(fn)+"("+params.map(([key],i)=>identifier(key)+"=>$"+(i+1)).join(",")+") as value";
    return (await database.query(query,params.map(([,value])=>sqlValue(value)))).rows[0].value??null;
  }
  async function rest(request) {
    const uri=new URL(request.url);
    if(uri.pathname==="/auth/v1/user")return actor(request)?json({id:actor(request)}):json(null,401);
    const [, , , entity,fn]=uri.pathname.split("/");
    if(!/^(?:rpc|kw_vale_[a-z_]+)$/.test(entity))throw Error("Unexpected table");
    const payload=request.method==="POST"?await request.json():undefined;
    try {
      if(entity==="rpc") {
        if(request.headers.get("apikey")==="fixture-service")return json(await rpc(db,fn,payload));
        const id=actor(request);
        if(!id)return json(null,401);
        return await db.transaction(async tx=>{
          await tx.exec("set local role authenticated");
          await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[id]);
          return json(await rpc(tx,fn,payload));
        });
      }
      if(request.headers.get("apikey")!=="fixture-service")return json(null,401);
      if(payload) {
        const entries=Object.entries(payload);
        const fields=entries.map(([key])=>identifier(key)).join(",");
        const variables=entries.map((_,index)=>"$"+(index+1)).join(",");
        const key=uri.searchParams.get("on_conflict");
        await db.query(`insert into public.${identifier(entity)}(${fields}) values(${variables})`+
          (key?" on conflict ("+identifier(key)+") do nothing":""),entries.map(([,value])=>sqlValue(value)));
        return new Response(null,{status:204});
      }
      const params=[], filters=[];
      function condition(field,operator,value) {
        const column=identifier(field);
        if(operator==="is"&&value==="null")return column+" is null";
        if(operator==="in"&&/^\([a-f0-9,-]+\)$/i.test(value))return column+" in ("+
          value.slice(1,-1).split(",").map(item=>"$"+params.push(item)).join(",")+")";
        if(operator!=="eq"&&operator!=="gt")throw Error("Unexpected operator");
        return column+(operator==="eq"?"=":">")+"$"+params.push(value);
      }
      for(const [field,filter] of uri.searchParams) {
        if(["select","order","limit"].includes(field))continue;
        if(field==="or")filters.push("("+filter.slice(1,-1).split(",").map(item=>condition(...item.split(".",3))).join(" or ")+")");
        else {
          const dot=filter.indexOf(".");
          filters.push(condition(field,filter.slice(0,dot),filter.slice(dot+1)));
        }
      }
      const selected=uri.searchParams.get("select");
      const fields=selected==="*"?"*":selected.split(",").map(field=>field==="name:snapshot->identity->>name"
        ?"snapshot->'identity'->>'name' as name":identifier(field)).join(",");
      const order=uri.searchParams.get("order")?.split(".");
      const limit=uri.searchParams.has("limit")?Math.min(1000,Number(uri.searchParams.get("limit"))):1000;
      const rows=(await db.query(`select ${fields} from public.${identifier(entity)}`+
        (filters.length?" where "+filters.join(" and "):"")+
        (order?" order by "+identifier(order[0])+(order[1]==="desc"?" desc":""):"")+" limit "+limit,params)).rows;
      return json(rows);
    }catch(error) {
      return json({message:error.message},400);
    }
  }

  const originalFetch=globalThis.fetch,originalDeno=globalThis.Deno;
  const built=await build({
    entryPoints:[fileURLToPath(new URL("../../supabase/functions/vale-cooperation/index.ts",import.meta.url))],
    bundle:true,write:false,platform:"node",format:"esm",
    plugins:[{name:"vale-economy-source",setup(builder){
      builder.onResolve({filter:/economy\.generated\.mjs$/},
        ()=>({path:fileURLToPath(new URL("../../native-app/prototype/valeEconomy.ts",import.meta.url))}));
    }}],
  });
  let edge;
  globalThis.Deno={env:{get:name=>name==="SUPABASE_URL"?endpoint:"fixture-service"},serve:handler=>{edge=handler;}};
  globalThis.fetch=(input,init)=>String(input).startsWith(endpoint)?rest(new Request(input,init)):originalFetch(input,init);
  await import("data:text/javascript;base64,"+Buffer.from(built.outputFiles[0].text).toString("base64"));
  return {
    rest,
    call:(token,body)=>edge(new Request(endpoint+"/functions/v1/vale-cooperation",{
      method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+token},body:JSON.stringify(body),
    })),
    edge,
    async close(){globalThis.fetch=originalFetch;globalThis.Deno=originalDeno;await db.close();},
  };
}

