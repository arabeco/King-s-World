import { applySharedIntent, economyCapacity, openSharedReign, planSharedLink, publicReign,
  settleEconomy, SHARED_GEOGRAPHY_VERSION, sharedCity, sharedEconomyMap, sharedValleyGeography } from "./pilot.generated.mjs";

const url=Deno.env.get("SUPABASE_URL")!;
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization, apikey, x-client-info, content-type",
  "access-control-allow-methods":"POST, OPTIONS","content-type":"application/json","cache-control":"no-store"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function id(value:unknown):string {
  if(typeof value!=="string"||!uuid.test(value))throw Error("KW_PILOT_INPUT");
  return value.toLowerCase();
}
function label(value:unknown,max=48) {
  const safe=typeof value==="string"?value.trim():"";
  if(safe.length<2||safe.length>max)throw Error("KW_PILOT_INPUT");
  return safe;
}
function count(value:unknown,min:number,max:number) {
  if(typeof value!=="number"||!Number.isSafeInteger(value)||value<min||value>max)throw Error("KW_PILOT_INPUT");
  return value;
}
function resource(value:unknown):"food"|"materials"|"gold" {
  if(value==="food"||value==="materials"||value==="gold")return value;
  throw Error("KW_PILOT_INPUT");
}
async function rpc(actor:string,side:"read"|"write"|"social"|"public",action:string,p:unknown) {
  const response=await fetch(url+"/rest/v1/rpc/kw_pilot_"+side,{method:"POST",
    headers:{apikey:service,authorization:"Bearer "+service,"content-type":"application/json"},
    body:JSON.stringify({p_actor:actor,p_action:action,p})});
  const result=await response.json();
  if(!response.ok)throw Error(/^(?:KW_PILOT|VALE)_[A-Z_]+$/.test(result?.message)?result.message:"KW_PILOT_SERVICE");
  return result;
}
const read=(actor:string,action:string,p:unknown)=>rpc(actor,"read",action,p);
const write=(actor:string,action:string,p:unknown)=>rpc(actor,"write",action,p);

function opening(seed:string,version:number,slot:number,now:number) {
  const geo=sharedValleyGeography(seed,version);
  const checkpoint=openSharedReign(geo,slot,now);
  return {checkpoint,projection:publicReign(checkpoint,sharedEconomyMap(geo,slot))};
}
async function process(actor:string,body:Record<string,unknown>) {
  const {action}=body, now=Date.now();
  if(action==="list")return {worlds:await read(actor,"list",{})};
  if(action==="create") {
    const title=label(body.title),name=label(body.name);
    if(body.mode!==undefined&&body.mode!=="solo"&&body.mode!=="private")throw Error("KW_PILOT_INPUT");
    const mode=body.mode==="solo"?"solo":"private", seats=mode==="solo"?1:count(body.seats,2,10);
    const version=SHARED_GEOGRAPHY_VERSION;
    let seed=crypto.randomUUID().replaceAll("-","");
    for(let attempt=0;attempt<5;attempt++){
      const geo=sharedValleyGeography(seed,version);
      if(geo.seats.every((_,slot)=>geo.seatsFor(slot,[]).length===5))
        return write(actor,"create",{title,name,seed,mode,seats,version,...opening(seed,version,0,now)});
      seed=crypto.randomUUID().replaceAll("-","");
    }
    throw Error("KW_PILOT_GEOGRAPHY");
  }
  if(action==="join") {
    const code=id(body.code), name=label(body.name);
    const assigned=await read(actor,"invitation",{code});
    if(assigned.slot===null)throw Error("KW_PILOT_FULL");
    return write(actor,"join",{world:assigned.world,code,slot:assigned.slot,name,...opening(assigned.seed,assigned.version,assigned.slot,now)});
  }
  const world=id(body.world);
  if(action==="join-public"){
    const name=label(body.name,32);
    for(let attempt=0;attempt<10;attempt++){
      const seat=await rpc(actor,"public","seat",{world});
      if(seat.id)return {id:world};
      const slot=count(seat.slot,0,9);
      try{
        return await rpc(actor,"public","join",{world,name,slot,...opening(seat.seed,seat.version,slot,now)});
      }catch(error){
        if(!(error instanceof Error)||error.message!=="KW_PILOT_RETRY")throw error;
      }
    }
    throw Error("KW_PILOT_RETRY");
  }
  if(action==="alliance-status"||action==="social"||action==="project")return rpc(actor,"social",action,{world});
  if(action==="alliance-action"){
    const name=body.p_action;
    if(name!=="found"&&name!=="invite"&&name!=="accept"&&name!=="decline"&&name!=="leave")throw Error("KW_PILOT_INPUT");
    const target=name==="invite"?count(Number(body.p_id),0,9):
      name==="accept"||name==="decline"?id(body.p_id):null;
    const allianceName=name==="found"?label(body.p_name,32):null;
    return rpc(actor,"social",name,{world,p_id:target,p_name:allianceName,p_crest:body.p_crest});
  }
  if(action==="state") {
    const regions:Record<string,number>={};
    if(body.regions&&typeof body.regions==="object"&&!Array.isArray(body.regions)) {
      const requested=Object.entries(body.regions);
      if(requested.length>72)throw Error("KW_PILOT_INPUT");
      for(const [key,revision] of requested){
        if(!/^(?:[0-9]|1[0-9]|2[01]),(?:[0-9]|1[0-2])$/.test(key))throw Error("KW_PILOT_INPUT");
        regions[key]=count(revision,-1,Number.MAX_SAFE_INTEGER);
      }
    }
    const snapshot=await read(actor,"state",{world,regions,privateRevision:count(body.privateRevision??0,0,Number.MAX_SAFE_INTEGER)});
    return {...snapshot,host:snapshot.host===true};
  }
  if(action==="leave-world"){
    if(body.confirmed!==true)throw Error("KW_PILOT_INPUT");
    return write(actor,action,{world,confirmed:true});
  }
  if(action==="invite")return write(actor,"invite",{world});
  if(action==="decline"||action==="cancel")return write(actor,action,{world,id:id(body.id)});
  const offer=action==="accept"?id(body.id):undefined;
  const state=await read(actor,"state",{world,offer});
  const geo=sharedValleyGeography(state.seed,state.version), map=sharedEconomyMap(geo,state.slot);
  if(action==="contribute"){
    const contribution=id(body.id),project=id(body.project),key=resource(body.resource),amount=count(body.amount,1,1000000);
    const prior=await rpc(actor,"social","contribution-receipt",{world,id:contribution,project,resource:key,amount});
    if(prior.applied)return prior;
    const checkpoint=settleEconomy(state.checkpoint,now,map);
    if(checkpoint.campaign.stock[key]<amount)throw Error("VALE_PROJECT_INSUFFICIENT");
    checkpoint.campaign.stock[key]-=amount;
    return rpc(actor,"social","contribute",{world,id:contribution,project,resource:key,amount,revision:state.revision,checkpoint});
  }
  if(action==="command") {
    const operation=id(body.id);
    // Let the database return a prior receipt before attempting the intention again.
    const prior=await read(actor,"receipt",{world,command:operation,privateRevision:state.revision});
    if(prior.applied)return {revision:state.revision,checkpoint:state.checkpoint};
    const intent=body.intent as {type?:unknown;x?:unknown;y?:unknown}|null;
    if(intent?.type==="found"&&typeof intent.x==="number"&&typeof intent.y==="number") {
      const x=intent.x,y=intent.y,radius=sharedCity(x,y,"").wall.radius;
      if(state.links.some((link:{points:{x:number;y:number}[]})=>link.points.some(point=>
        Math.hypot(point.x-x,point.y-y)<radius+1)))return {error:"Preserve o corredor da estrada existente.",
          revision:state.revision,checkpoint:state.checkpoint};
    }
    const result=applySharedIntent(state.checkpoint,intent,now,map);
    if(result.error)return {error:result.error,revision:state.revision,checkpoint:state.checkpoint};
    const projection=publicReign(result.checkpoint,map);
    const priorProjection=publicReign(state.checkpoint,map);
    return write(actor,"command",{world,id:operation,revision:state.revision,checkpoint:result.checkpoint,
      ...(intent?.type==="found"?{mapRevision:state.mapRevision}:{}),
      ...(JSON.stringify(projection)!==JSON.stringify(priorProjection)?{projection}:{})});
  }
  if(action==="propose") {
    const proposal=id(body.id), to=count(body.to,0,9);
    if(to===state.slot||!state.realms.some((realm:{slot:number})=>realm.slot===to))throw Error("KW_PILOT_INPUT");
    if(body.type==="trade"){
      const give=resource(body.give),want=resource(body.want),pay=count(body.pay,1,1000000),receive=count(body.receive,1,1000000);
      if(give===want)throw Error("KW_PILOT_INPUT");
      if(settleEconomy(state.checkpoint,now,map).campaign.stock[give]<pay)throw Error("KW_PILOT_FUNDS");
      return write(actor,"propose",{world,id:proposal,to,type:"trade",terms:{give,want,pay,receive}});
    }
    if(body.type==="link") {
      const from=label(body.from,32), destination=label(body.destination,32);
      if(!map.places(state.checkpoint).some(city=>city.id===from)||
        !state.realms.find((realm:{slot:number})=>realm.slot===to).cities.some((city:{id:string})=>city.id===destination))
        throw Error("KW_PILOT_INPUT");
      return write(actor,"propose",{world,id:proposal,to,type:"link",terms:{from,destination}});
    }
    throw Error("KW_PILOT_INPUT");
  }
  if(action==="accept") {
    const other=state.counterparty;
    if(!other) {
      const closed=state.offers.find((item:{id:string;recipient:number;state:string})=>
        item.id===offer&&item.recipient===state.slot&&item.state!=="pending");
      if(closed)return {state:closed.state};
      throw Error("KW_PILOT_OFFER");
    }
    const {terms,sender,type}=other.offer;
    if(type==="link") {
      const cities=state.realms.flatMap((realm:{slot:number;cities:{id:string;name:string;center:{x:number;y:number}}[]})=>
        realm.cities.map(city=>({slot:realm.slot,city:sharedCity(city.center.x,city.center.y,city.name,city.id==="capital")})));
      const from=cities.find((item:{slot:number;city:{id:string}})=>item.slot===sender&&item.city.id===terms.from);
      const to=cities.find((item:{slot:number;city:{id:string}})=>item.slot===state.slot&&item.city.id===terms.destination);
      if(!from||!to)throw Error("KW_PILOT_LINK");
      const path=planSharedLink(from.city,to.city,cities.filter((item:unknown)=>item!==from&&item!==to)
        .map((item:typeof from)=>item.city),geo);
      if(!path)throw Error("KW_PILOT_LINK");
      return write(actor,"accept",{world,id:offer,path,mapRevision:state.mapRevision});
    }
    const otherMap=sharedEconomyMap(geo,sender);
    const checkpoint=settleEconomy(state.checkpoint,now,map), peerCheckpoint=settleEconomy(other.checkpoint,now,otherMap);
    const {give,want,pay,receive}=terms;
    if(peerCheckpoint.campaign.stock[give]<pay||checkpoint.campaign.stock[want]<receive)throw Error("KW_PILOT_FUNDS");
    if(checkpoint.campaign.stock[give]+pay>economyCapacity(checkpoint,map)[give]||
       peerCheckpoint.campaign.stock[want]+receive>economyCapacity(peerCheckpoint,otherMap)[want])throw Error("KW_PILOT_CAPACITY");
    peerCheckpoint.campaign.stock[give]-=pay;checkpoint.campaign.stock[give]+=pay;
    checkpoint.campaign.stock[want]-=receive;peerCheckpoint.campaign.stock[want]+=receive;
    return write(actor,"accept",{world,id:offer,revision:state.revision,peerRevision:other.revision,checkpoint,peerCheckpoint});
  }
  throw Error("KW_PILOT_INPUT");
}

Deno.serve(async (request:Request)=>{
  if(request.method==="OPTIONS")return new Response(null,{headers});
  if(request.method!=="POST")return reply({error:"KW_PILOT_METHOD"},405);
  const token=request.headers.get("authorization");
  if(!token?.startsWith("Bearer "))return reply({error:"KW_PILOT_AUTH"},401);
  try {
    const identity=await fetch(url+"/auth/v1/user",{headers:{apikey:service,authorization:token}});
    if(!identity.ok)return reply({error:"KW_PILOT_AUTH"},401);
    const actor=id((await identity.json()).id);
    const raw=await request.text();
    if(raw.length>24000)return reply({error:"KW_PILOT_INPUT"},413);
    const body=JSON.parse(raw);
    if(!body||typeof body!=="object"||Array.isArray(body))return reply({error:"KW_PILOT_INPUT"},400);
    return reply(await process(actor,body));
  } catch(reason){
    const code=reason instanceof Error?reason.message:"";
    return reply({error:/^(?:KW_PILOT|VALE)_[A-Z_]+$/.test(code)?code:"KW_PILOT_SERVICE"},
      code==="KW_PILOT_RETRY"?409:(code==="KW_PILOT_MEMBERSHIP"||code==="KW_PILOT_DEPARTED")?403:code==="KW_PILOT_SERVICE"?500:400);
  }
});
