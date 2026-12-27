import { applyEconomyIntent, economyCapacity, openEconomy, settleEconomy } from "./economy.generated.mjs";

const url=Deno.env.get("SUPABASE_URL")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const resources=["food","materials","gold"] as const;
const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization, apikey, x-client-info, content-type",
  "access-control-allow-methods":"POST, OPTIONS","content-type":"application/json","cache-control":"no-store"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
type Resource=typeof resources[number];
type Reign={owner:string;revision:number;checkpoint:ReturnType<typeof openEconomy>};
type Trade={id:string;sender:string;recipient:string;give_resource:Resource;want_resource:Resource;give_amount:number;
  want_amount:number;closed:string|null;accepted:string|null;expires:string};
const safeId=(value:unknown):string=>{
  if(typeof value!=="string"||!uuid.test(value))throw Error("VALE_INPUT");
  return value.toLowerCase();
};
const resource=(value:unknown):Resource=>{
  if(!resources.includes(value as Resource))throw Error("VALE_INPUT");
  return value as Resource;
};
const amount=(value:unknown):number=>{
  if(typeof value!=="number"||!Number.isSafeInteger(value)||value<1||value>1000000)throw Error("VALE_INPUT");
  return value;
};
async function db<T>(path:string,body?:unknown,preference="return=representation"):Promise<T> {
  const response=await fetch(url+"/rest/v1/"+path,{method:body===undefined?"GET":"POST",
    headers:{apikey:service,authorization:"Bearer "+service,"content-type":"application/json",prefer:preference},
    body:body===undefined?undefined:JSON.stringify(body)});
  if(!response.ok){
    const detail=await response.json().catch(()=>({}));
    throw Error(/^VALE_[A-Z_]+$/.test(detail.message??"")?detail.message:"VALE_SERVICE");
  }
  const content=await response.text();
  return (content?JSON.parse(content):undefined) as T;
}
const rpc=<T>(name:string,args:unknown)=>db<T>("rpc/"+name,args);
async function reign(id:string) {
  const [row]=await db<Reign[]>("kw_vale_economy?select=owner,revision,checkpoint&owner=eq."+id);
  return row;
}
async function sovereign(code:string) {
  const [host]=await db<{owner_id:string}[]>("kw_vale_visits?select=owner_id&code=eq."+code);
  if(!host)throw Error("VALE_VISIT_UNAVAILABLE");
  return host.owner_id;
}
function requireReign(row:Reign|undefined):Reign {
  if(!row)throw Error("VALE_ECONOMY_INACTIVE");
  return row;
}
async function status(actor:string) {
  const [membership]=await db<{alliance_id:string}[]>("kw_vale_alliance_members?select=alliance_id&member_id=eq."+actor);
  const [trades,projects,achievements]=await Promise.all([
    db<Trade[]>("kw_vale_trade_offers?select=*&or=(sender.eq."+actor+",recipient.eq."+actor+")&order=expires.desc&limit=60"),
    membership?db<Record<string,unknown>[]>("kw_vale_projects?select=*&alliance=eq."+membership.alliance_id):Promise.resolve([]),
    db("kw_vale_project_achievements?select=project,name,completed&owner=eq."+actor+"&order=completed.desc"),
  ]);
  const peers=[...new Set(trades.map(trade=>trade.sender===actor?trade.recipient:trade.sender))];
  const profiles=peers.length?await db<{owner_id:string;name?:string}[]>(
    "kw_vale_visits?select=owner_id,name:snapshot->identity->>name&listed=eq.true&owner_id=in.("+peers.join(",")+")").catch(()=>[]):[];
  const names=new Map(profiles.map(profile=>[profile.owner_id,profile.name]));
  const project=projects[0];
  const contributions=project?await db<{resource:Resource;amount:number}[]>(
    "kw_vale_project_contributions?select=resource,amount&project=eq."+String(project.id)+"&limit=1000"):[];
  const totals={food:0,materials:0,gold:0};
  for(const row of contributions)totals[row.resource]+=Number(row.amount);
  return {trades:trades.map(({sender,recipient,...offer})=>({...offer,give_amount:Number(offer.give_amount),
      want_amount:Number(offer.want_amount),incoming:recipient===actor,counterpart:names.get(recipient===actor?sender:recipient)??null})),
    project:project?{...project,food:Number(project.food),materials:Number(project.materials),gold:Number(project.gold),totals}:null,achievements};
}
async function process(actor:string,body:Record<string,unknown>) {
  const action=body.action;
  if(action==="state"){
    if(typeof body.revision==="number"&&Number.isSafeInteger(body.revision)&&body.revision>0){
      const [row]=await db<Reign[]>("kw_vale_economy?select=owner,revision,checkpoint&owner=eq."+actor+"&revision=gt."+body.revision);
      return {row:row??null,editorVersion:2};
    }
    return {row:await reign(actor)??null,editorVersion:2};
  }
  if(action==="open"){
    await db("kw_vale_economy?on_conflict=owner",{owner:actor,checkpoint:openEconomy(Date.now(),{version:2,seed:actor.replaceAll("-","").slice(0,18)})},"resolution=ignore-duplicates,return=minimal");
    return {row:requireReign(await reign(actor)),editorVersion:2};
  }
  if(action==="status")return status(actor);
  if(action==="achievements")return {achievements:await db(
    "kw_vale_project_achievements?select=project,name,completed&owner=eq."+actor+"&order=completed.desc")};
  if(action==="batch"){
    const batch=safeId(body.id);
    const intents=body.intents;
    if(!Array.isArray(intents)||intents.length<1||intents.length>24)throw Error("VALE_INPUT");
    const [prior]=await db<{errors:(string|null)[]}[]>(
      "kw_vale_command_receipts?select=errors&owner=eq."+actor+"&batch=eq."+batch);
    if(prior)return {row:requireReign(await reign(actor)),errors:prior.errors};
    const current=requireReign(await reign(actor)), now=Date.now();
    let checkpoint=current.checkpoint;
    const errors=intents.map(intent=>{
      const result=applyEconomyIntent(checkpoint,intent,now);
      checkpoint=result.checkpoint;
      return result.error??null;
    });
    const saved=await rpc("kw_vale_commit_batch",{p_owner:actor,p_batch:batch,p_revision:current.revision,
      p_checkpoint:checkpoint,p_errors:errors});
    return {row:requireReign(await reign(actor)),errors:saved};
  }
  if(action==="propose"){
    const id=safeId(body.id), recipient=await sovereign(safeId(body.code));
    if(recipient===actor)throw Error("VALE_INPUT");
    const give=resource(body.give),want=resource(body.want),pay=amount(body.pay),receive=amount(body.receive);
    if(give===want)throw Error("VALE_INPUT");
    const [sender,to]=await Promise.all([reign(actor),reign(recipient)]);
    const accepted=requireReign(sender);
    requireReign(to);
    if(settleEconomy(accepted.checkpoint,Date.now()).campaign.stock[give]<pay)throw Error("VALE_TRADE_INSUFFICIENT");
    const open=await db<{id:string}[]>("kw_vale_trade_offers?select=id&sender=eq."+actor+
      "&accepted=is.null&closed=is.null&expires=gt."+encodeURIComponent(new Date().toISOString())+"&limit=20");
    if(open.length>=20&&!open.some(row=>row.id===id))throw Error("VALE_TRADE_LIMIT");
    await db("kw_vale_trade_offers?on_conflict=id",{id,sender:actor,recipient,give_resource:give,give_amount:pay,
      want_resource:want,want_amount:receive},"resolution=ignore-duplicates,return=minimal");
    return status(actor);
  }
  if(action==="cancel"||action==="decline"){
    await rpc("kw_vale_close_offer",{p_actor:actor,p_offer:safeId(body.id),p_action:action==="cancel"?"cancelled":"declined"});
    return status(actor);
  }
  if(action==="accept"){
    const id=safeId(body.id);
    const [offer]=await db<Trade[]>("kw_vale_trade_offers?select=*&id=eq."+id+"&recipient=eq."+actor);
    if(!offer)throw Error("VALE_TRADE_NOT_FOUND");
    const [a,b]=await Promise.all([reign(offer.sender),reign(actor)]);
    const from=requireReign(a),to=requireReign(b),now=Date.now();
    const sender=settleEconomy(from.checkpoint,now),recipient=settleEconomy(to.checkpoint,now);
    await rpc("kw_vale_commit_trade",{p_offer:id,p_recipient:actor,p_sender_revision:from.revision,p_recipient_revision:to.revision,
      p_sender_checkpoint:sender,p_recipient_checkpoint:recipient,
      p_sender_cap:economyCapacity(sender)[offer.want_resource],p_recipient_cap:economyCapacity(recipient)[offer.give_resource]});
    return status(actor);
  }
  if(action==="project"){
    requireReign(await reign(actor));
    await rpc("kw_vale_start_coop_project",{p_actor:actor});
    return status(actor);
  }
  if(action==="contribute"){
    const row=requireReign(await reign(actor));
    await rpc("kw_vale_commit_contribution",{p_id:safeId(body.id),p_project:safeId(body.project),p_actor:actor,
      p_resource:resource(body.resource),p_amount:amount(body.amount),p_revision:row.revision,
      p_checkpoint:settleEconomy(row.checkpoint,Date.now())});
    return status(actor);
  }
  throw Error("VALE_INPUT");
}
Deno.serve(async(request:Request)=>{
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(request.method!=="POST")return reply({error:"VALE_METHOD"},405);
  try{
    const authorization=request.headers.get("authorization");
    if(!authorization?.startsWith("Bearer "))return reply({error:"VALE_SIGN_IN"},401);
    const identity=await fetch(url+"/auth/v1/user",{headers:{apikey:service,authorization}});
    if(!identity.ok)return reply({error:"VALE_SIGN_IN"},401);
    const actor=safeId((await identity.json()).id);
    const text=await request.text();
    if(text.length>48000)return reply({error:"VALE_INPUT"});
    const body=JSON.parse(text);
    if(!body||typeof body!=="object"||Array.isArray(body))return reply({error:"VALE_INPUT"});
    for(let attempt=0;attempt<4;attempt++){
      try {return reply(await process(actor,body));}
      catch(error){
        const message=(error as Error).message;
        if(attempt===3||!["VALE_TRADE_RETRY","VALE_PROJECT_RETRY","VALE_BATCH_RETRY"].includes(message))throw error;
      }
    }
  }catch(error){
    const message=(error as Error).message;
    if(!/^VALE_[A-Z_]+$/.test(message))console.error("vale-cooperation",error);
    return reply({error:/^VALE_[A-Z_]+$/.test(message)?message:"VALE_SERVICE"});
  }
});

