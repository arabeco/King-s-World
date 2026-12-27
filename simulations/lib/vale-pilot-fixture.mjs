import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { build } from "esbuild";

export const accounts={host:"a1000000-0000-4000-8000-000000000001",guest:"a2000000-0000-4000-8000-000000000002",
  other:"a3000000-0000-4000-8000-000000000003"};
const endpoint="https://vale-pilot-fixture.invalid";
export async function createPilotFixture(additionalAccounts={}) {
  const identities={...accounts,...additionalAccounts};
  const db=new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
  `);
  for(const id of Object.values(identities))await db.query("insert into auth.users values($1)",[id]);
  await db.exec(await readFile(new URL("../../94_SQL_VALE_PILOTO_COMPARTILHADO.sql",import.meta.url),"utf8"));
  await db.exec(await readFile(new URL("../../95_SQL_VALE_COMPARTILHADO_SOCIAL.sql",import.meta.url),"utf8"));
  await db.exec(await readFile(new URL("../../97_SQL_VALE_PUBLICO.sql",import.meta.url),"utf8"));
  const output=await build({entryPoints:[fileURLToPath(new URL("../../supabase/functions/vale-pilot/index.ts",import.meta.url))],
    bundle:true,platform:"node",format:"esm",write:false});
  let edge;
  const originalFetch=globalThis.fetch,originalDeno=globalThis.Deno;
  globalThis.Deno={env:{get:key=>key==="SUPABASE_URL"?endpoint:"pilot-service"},serve:fn=>{edge=fn;}};
  globalThis.fetch=async (input,init)=>{
    if(!String(input).startsWith(endpoint))return originalFetch(input,init);
    const request=new Request(input,init);
    const path=new URL(request.url).pathname;
    const account=identities[request.headers.get("authorization")?.replace(/^Bearer /,"")];
    if(path==="/auth/v1/user")return account?Response.json({id:account}):Response.json({}, {status:401});
    if(request.headers.get("authorization")!=="Bearer pilot-service")return Response.json({}, {status:403});
    const side=path.split("/").at(-1);
    if(!["kw_pilot_read","kw_pilot_write","kw_pilot_social","kw_pilot_public"].includes(side))throw Error("Unexpected pilot RPC");
    const {p_actor,p_action,p}=await request.json();
    try{
      const row=await db.transaction(async tx=>{
        await tx.exec("set local role service_role");
        return (await tx.query("select public."+side+"($1,$2,$3) as value",[p_actor,p_action,JSON.stringify(p)])).rows[0].value;
      });
      return Response.json(row);
    }catch(error){
      if(!error.message.startsWith("KW_PILOT_"))console.error(error);
      return Response.json({message:error.message},{status:400});
    }
  };
  try {await import("data:text/javascript;base64,"+Buffer.from(output.outputFiles[0].text).toString("base64"));}
  catch(error){globalThis.fetch=originalFetch;globalThis.Deno=originalDeno;await db.close();throw error;}
  return {db,
    call:(actor,body)=>edge(new Request(endpoint+"/functions/v1/vale-pilot",{method:"POST",
      headers:{authorization:"Bearer "+actor,"content-type":"application/json"},body:JSON.stringify(body)})),
    async close(){globalThis.fetch=originalFetch;globalThis.Deno=originalDeno;await db.close();},
  };
}
