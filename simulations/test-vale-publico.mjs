import {accounts,createPilotFixture} from "./lib/vale-pilot-fixture.mjs";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const extra=Object.fromEntries(Array.from({length:9},(_,i)=>["visitor"+i,randomUUID()]));
const {db,call,close}=await createPilotFixture(extra);
const directory=async actor=>db.transaction(async tx=>{
  await tx.exec(actor?"set local role authenticated":"set local role anon");
  if(actor)await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[accounts[actor]]);
  return (await tx.query("select public.kw_public_valleys() data")).rows[0].data;
});
const req=async(actor,action,params={},status=200)=>{
  const res=await call(actor,{action,...params}),data=await res.json();
  assert.equal(res.status,status,JSON.stringify(data).slice(0,100));
  return data;
};
try{
 const [vale]=await directory();
 const world=vale.id;
 assert.deepEqual(vale,{id:world,title:"Vale da Aurora",seats:10,occupied:0,status:"open"});
 const {id}=await req("other","create",{name:"Fechado",title:"Privado",mode:"private",seats:10});
 assert.equal((await directory()).length,1);
 await req("guest","join-public",{world:id,name:"Invasor"},400);
 await req("invalid","join-public",{world,name:"Visitante"},401);
 const enter=(actor,status)=>req(actor,"join-public",{world,name:"Coroa "+actor,slot:9,checkpoint:{gold:999}},status);
 await Promise.all([enter("host"),enter("guest")]);
 await enter("host");
 assert.equal((await directory("host"))[0].status,"member");
 const states=await Promise.all(["host","guest"].map(actor=>req(actor,"state",{world,privateRevision:0,regions:{}})));
 assert.notEqual(states[0].slot,states[1].slot);
 for(const state of states){
  assert.equal(state.mode,"public");
  assert.equal(state.host,false);
  assert.equal(state.realms.length,2);
  assert.equal(state.checkpoint.campaign.stock.gold,28);
 }
 await req("host","invite",{world},400);
 for(let i=0;i<8;i++)await enter("visitor"+i);
 assert.equal((await directory())[0].occupied,10);
 await enter("visitor8",400);
 await enter("guest");
 await req("guest","leave-world",{world,confirmed:true});
 assert.equal((await directory("guest"))[0].status,"left");
 await enter("guest",403);
 await enter("visitor8");
 assert.equal((await directory())[0].occupied,10);
 console.log("PASS Vale público, privacidade, concorrência, retorno, dez vagas e saída");
}finally{await close()}
