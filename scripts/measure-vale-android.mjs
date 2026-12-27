import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const adbPath=process.env.ADB??(process.env.LOCALAPPDATA
  ? join(process.env.LOCALAPPDATA,"Android","Sdk","platform-tools","adb.exe") : "adb");
const errorDetails = error => error instanceof Error ? error.message : String(error);
const packageName="com.kingsworld.app.valediagnostic";
const adb=(...args)=>{
  const result=spawnSync(adbPath,args,{encoding:"utf8",maxBuffer:8*1024*1024,timeout:15000});
  if(result.error||result.status!==0)throw Error(result.error?.message??result.stderr?.trim()??args.join(" "));
  return result.stdout.trim();
};
const listed=adb("devices").split(/\r?\n/).flatMap(line=>{
  const match=line.match(/^(\S+)\s+device$/); return match?[match[1]]:[];
});
const preferred=process.env.KW_ANDROID_SERIAL;
const serial=preferred || listed.find(id=>!id.startsWith("emulator-")) || (process.argv.includes("--emulator")?listed[0]:undefined);
if(!serial||!listed.includes(serial))throw Error("Conecte um Android por USB e autorize a depuração. Use --emulator somente para teste de bancada.");
const device=(...args)=>adb("-s",serial,...args);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const out=process.argv.find(value=>value.startsWith("--out="))?.slice(6)??".android-qa/diagnostico-vale";
await mkdir(out,{recursive:true});
const reportFile=join(out,"medicoes.json");
device("shell","am","start","-W","-n",packageName+"/com.kingsworld.app.MainActivity");
const pid=device("shell","pidof",packageName).split(" ")[0];
if(!pid)throw Error("Instale primeiro o APK de diagnóstico.");
const port=device("forward","tcp:0","localabstract:webview_devtools_remote_"+pid);
let ws;
try{
  let page;
  for(let i=0;i<25&&!page;i++){
    try {
      const tabs=await (await fetch("http://127.0.0.1:"+port+"/json/list",{signal:AbortSignal.timeout(1000)})).json();
      page=tabs.find(tab=>tab.type==="page");
    }catch{}
    if(!page)await sleep(600);
  }
  if(!page)throw Error("WebView de depuração ausente.");
  ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
  let count=0;
  const waiting=new Map();
  ws.onmessage=(event)=>{
    const data=JSON.parse(event.data);
    const pending=waiting.get(data.id);
    if(!pending)return;
    waiting.delete(data.id);
    clearTimeout(pending.timer);
    if(data.error)pending.reject(Error(data.error.message));
    else pending.resolve(data.result);
  };
  const command=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++count;
    const timer=setTimeout(()=>{waiting.delete(id);reject(Error("WebView sem resposta: "+method));},25000);
    waiting.set(id,{resolve,reject,timer});
    ws.send(JSON.stringify({id,method,params}));
  });
  async function evaluate(expression){
    const result=await command("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
    return result.result.value;
  }
  async function route(path,ready){
    await command("Page.navigate",{url:"https://localhost/"+path});
    for(let i=0;i<45;i++){
      try{if(await evaluate(ready))return;}catch{}
      await sleep(700);
    }
    throw Error("A cena não ficou pronta: "+path);
  }
  function captureAndroid(label){
    const browser=device("shell","dumpsys","meminfo",pid);
    const processLines=device("shell","dumpsys","activity","processes",packageName).split(/\r?\n/);
    const isolated=processLines.flatMap(line=>{
      const result=line.match(/Isolated.*?\s(\d+):[^\s]*sandboxed_process/);return result?[result[1]]:[];
    });
    const renderer=Object.fromEntries([...new Set(isolated)].map(id=>[id,device("shell","dumpsys","meminfo",id)]));
    return Promise.all([writeFile(join(out,label+"-meminfo.json"),JSON.stringify({browser,renderer},null,2)),
      writeFile(join(out,label+"-framestats.txt"),device("shell","dumpsys","gfxinfo",packageName,"framestats"))]);
  }
  const report={device:{model:device("shell","getprop","ro.product.model"),android:device("shell","getprop","ro.build.version.release"),
    egl:device("shell","getprop","ro.hardware.egl"),emulator:serial.startsWith("emulator-")},map:[],village:[]};
  for(const ambient of [1,0]){
    await route("imperio.html?diagnostico=1&ambiente="+ambient+"&playtest=imperial",
      "Boolean(window.__valeRenderAudit?.frames.length && !document.querySelector('.valley-opening'))");
    await sleep(2800);
    const [width,height]=await evaluate("[innerWidth,innerHeight]");
    const before=await evaluate("window.__valeRenderAudit.stats()");
    const monitored=await evaluate("({at:performance.now(),frames:window.__valeRenderAudit.frames.length})");
    await sleep(850);
    const idleMainDraws=await evaluate("window.__valeRenderAudit.frames.length")-monitored.frames;
    await evaluate("window.__valeRenderAudit.frames.length=0;window.__valeRenderAudit.commits.length=0");
    device("shell","dumpsys","gfxinfo",packageName,"reset");
    const one=(x,y,id=1)=>({x,y,id});
    const touch=(type,touchPoints)=>command("Input.dispatchTouchEvent",{type,touchPoints});
    await touch("touchStart",[one(width*.50,height*.57)]);
    for(let i=1;i<=32;i++){
      const phase=i/32;
      await touch("touchMove",[one(width*(.50+.20*Math.sin(phase*Math.PI)),height*(.57-.10*phase))]);
      await sleep(17);
    }
    await touch("touchEnd",[]);
    await touch("touchStart",[one(width*.46,height*.52),one(width*.56,height*.52,2)]);
    for(let i=1;i<=26;i++){
      await touch("touchMove",[one(width*(.46-i*.0025),height*.52),one(width*(.56+i*.0025),height*.52,2)]);
      await sleep(17);
    }
    await touch("touchEnd",[]);
    await sleep(300);
    const captured=await evaluate("({frames:window.__valeRenderAudit.frames, commits:window.__valeRenderAudit.commits, after:window.__valeRenderAudit.stats()})");
    if(!captured.frames.length||!captured.frames.some(frame=>frame.zooming))throw Error("A sequência de gestos não atingiu o mapa.");
    report.map.push({ambient:Boolean(ambient),before,idleMainDraws,...captured});
    await writeFile(reportFile,JSON.stringify(report,null,2));
    await captureAndroid("mapa-ambiente-"+ambient);
  }
  for(const engine of ["canvas","webgl"]){
    await route("vila-lab.html?motor="+engine,"Boolean(window.__vilaLab?.inspect().frameCount)");
    await evaluate("window.__vilaLab.benchmark()");
    device("shell","dumpsys","gfxinfo",packageName,"reset");
    report.village.push(await evaluate("window.__vilaLab.benchmark()"));
    await writeFile(reportFile,JSON.stringify(report,null,2));
    await captureAndroid("vila-"+engine);
  }
  console.log("Registro gravado em",out);
}catch(error){
  await writeFile(join(out,"falha.txt"),errorDetails(error));
  try{await writeFile(join(out,"crash-host.txt"),device("logcat","-b","crash","-d","--pid="+pid));}catch{}
  throw error;
}finally{
  ws?.close();
  device("forward","--remove","tcp:"+port);
}
