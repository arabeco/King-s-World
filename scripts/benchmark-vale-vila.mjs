import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { chromium } from "playwright";
import { resolve } from "node:path";

const origin=process.argv[2]??"http://127.0.0.1:5187";
const output=process.argv[3]??".android-qa";
const config=JSON.parse((await readFile("native-app/lab-vila/cargas.json","utf8")).replace(/^\uFEFF/,""));
const archive=resolve(output,"vila-cargas.json");
const engines=[];
await mkdir(output,{recursive:true});
const percentile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.floor((values.length-1)*p)];
const stats=values=>({frames:values.length,medianMs:percentile(values,.5),p95Ms:percentile(values,.95),p99Ms:percentile(values,.99)});
async function record(report){
  engines.push(report);
  await writeFile(archive,JSON.stringify(engines,null,2));
  console.log([report.engine,report.size,report.raster.join("x"),report.warm?"quente":"frio",
    "P95",report.p95Ms.toFixed(2),"ms",report.regionBuilds+" regiões carregadas"].join(" "));
}
function runGodot(binary,args){
  return new Promise((resolve,reject)=>{
    const task=spawn(binary,args,{windowsHide:true,stdio:["ignore","pipe","pipe"]});
    let output="",error="";
    task.stdout.setEncoding("utf8").on("data",text=>{output+=text;});
    task.stderr.setEncoding("utf8").on("data",text=>{error+=text;});
    const timer=setTimeout(()=>task.kill(),75000);
    task.once("error",reason=>{clearTimeout(timer);reject(reason);});
    task.once("close",code=>{
      clearTimeout(timer);
      if(code!==0||error.includes("SCRIPT ERROR"))reject(Error(error||output||"Godot fechou sem resultado"));
      else resolve(output.split(/\r?\n/).filter(line=>line.startsWith("{")).map(line=>JSON.parse(line)));
    });
  });
}

const browser=await chromium.launch({channel:"chromium",args:["--enable-unsafe-swiftshader","--enable-precise-memory-info"]});
try{
  for(const engine of ["canvas","webgl"]){
    for(const [width,height] of config.rasters){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
      await page.goto(origin+"/vila-lab.html?motor="+engine);
      await page.waitForFunction(()=>window.__vilaLab?.inspect().frameCount>0);
      for(const size of config.loads){
        for(const warm of [false,true]){
          const {samples,...value}=await page.evaluate(({size,warm})=>window.__vilaLab.benchmark(size,warm),{size,warm});
          if(samples.length<config.frames-3)throw Error("Medição incompleta");
          const intervals=samples.slice(1).map((frame,i)=>frame.at-samples[i].at);
          await record({...value,...stats(intervals),cpuP95Ms:percentile(samples.map(f=>f.cpu),.95),
            peakVisibleQuads:Math.max(...samples.map(f=>f.visible))});
        }
      }
      await page.close();
    }
  }
}finally{await browser.close();}

if(process.env.KW_GODOT){
  const binary=resolve(process.env.KW_GODOT);
  await access(binary);
  for(const [width,height] of config.rasters)for(const size of config.loads){
    const result=await runGodot(binary,["--path",resolve("native-app/lab-vila"),"--resolution",width+"x"+height,"--","--benchmark","--carga="+size]);
    if(result.length!==2)throw Error("Godot não entregou as rodadas fria e quente");
    for(const {intervalMs,...value} of result)await record({...value,...stats(intervalMs.slice(1))});
  }
}
