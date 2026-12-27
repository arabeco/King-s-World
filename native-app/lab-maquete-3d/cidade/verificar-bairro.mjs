import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const browser = await chromium.launch({channel:"chromium",
  args:["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"]});
const captures = [];
const environment = process.argv.includes("--ambiente");
const integration = process.argv.includes("--integracao");
const stem = integration ? "kw-cais-integrado" : environment ? "kw-ambiente-cais" : "kw-largo-do-cais";
const routes = integration
  ? [["ambiente-cais.html",true,true,"antes"],["cais-integrado.html",true,true,"depois"],
     ["cais-natureza.html",true,true,"natureza-antes"],["cais-integrado-natureza.html",true,true,"natureza-depois"]]
  : environment
  ? [["bairro-imperial.html",true,false],["ambiente-cais.html",true,true],["cais-natureza.html",true,true]]
  : [["bairro-imperial-antes.html",false,false],["bairro-imperial.html",true,false]];
try {
  for (const [route,district,studio,kind] of routes) {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const issues = [];
    page.on("pageerror",error => issues.push(error.message));
    page.on("console",line => { if (line.type()==="error") issues.push(line.text()); });
    await page.addInitScript(() => {
      window.remansoFrameProbe = {
        mode:"integral", isolate:true, timestamps:null,
        drawn(){ this.timestamps?.push(performance.now()); },
      };
    });
    const response = await page.goto("http://127.0.0.1:5234/"+route);
    assert.equal(response.status(),200);
    const state = () => page.evaluate(() => JSON.parse(window.remansoCityMetrics));
    await page.waitForFunction(() => {
      const current = JSON.parse(window.remansoCityMetrics || "{}");
      return current.complete_ms > 0 && !document.querySelector("#status");
    },null,{timeout:75000});
    const current = await state();
    assert.equal(current.imperial_district,district);
    assert.equal(current.tier,4);
    const nature = route.includes("natureza");
    assert.equal(current.zoom,nature?19:25);
    assert.equal(current.studio_landscape,studio);
    await page.evaluate(() => { window.remansoFrameProbe.mode = "sem_interface"; });
    await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).modo === "sem_interface");
    if (integration) assert.equal(current.integrated_landscape,kind.endsWith("depois"));
    const stage = kind ?? (nature ? "natureza" : captures.length ? "depois" : "antes");
    await page.screenshot({path:"reports/"+stem+"-"+stage+".png"});
    if (nature) {
      assert.deepEqual(issues,[]);
      await page.close();
      continue;
    }
    const modes = integration
      ? ["integral","integral","integral","sem_regioes","sem_floresta"]
      : ["integral"];
    const runs = [];
    for (const mode of modes) {
      await page.evaluate(value => { window.remansoFrameProbe.mode = value; },mode);
      await page.waitForFunction(value => JSON.parse(window.remansoCityMetrics).modo === value,mode);
      const settled = await state();
      await page.mouse.click(...settled.camera_buttons.realm);
      await page.waitForTimeout(350);
      const startMetrics = await state();
      await page.evaluate(() => { window.remansoFrameProbe.timestamps=[]; });
      await page.mouse.move(720,450);
      await page.mouse.down({button:"middle"});
      const start=Date.now();
      for (let i=1; i<=84; i++) {
        const t=i/84;
        await page.mouse.move(720+280*Math.sin(t*Math.PI*2),450+72*Math.sin(t*Math.PI*2));
        await new Promise(resolve=>setTimeout(resolve,Math.max(0,start+t*3000-Date.now())));
      }
      await page.mouse.up({button:"middle"});
      const times=await page.evaluate(() => window.remansoFrameProbe.timestamps);
      assert.ok(times.length>10);
      await page.waitForTimeout(300);
      const endMetrics = await state();
      await page.evaluate(() => { window.remansoFrameProbe.timestamps=[]; });
      await page.waitForTimeout(550);
      const idleDraws = await page.evaluate(() => window.remansoFrameProbe.timestamps.length);
      const frameIntervals=times.slice(1).map((time,i)=>time-times[i]).sort((a,b)=>a-b);
      runs.push({mode,fps:+((times.length-1)*1000/(times.at(-1)-times[0])).toFixed(1),
        p95:+frameIntervals[Math.ceil(frameIntervals.length*.95)-1].toFixed(1),
        regionUpdates:endMetrics.region_cpu_calls-startMetrics.region_cpu_calls,
        regionCpuMs:+((endMetrics.region_cpu_us-startMetrics.region_cpu_us)/1000).toFixed(1),
        idleDraws});
    }
    const measured=runs.filter(run=>run.mode==="integral");
    const median=key=>measured.map(run=>run[key]).sort((a,b)=>a-b)[Math.floor(measured.length/2)];
    captures.push({mode:route, zoom:current.zoom, plots:current.plot_count,
      draws:current.draw_calls, triangles:current.primitives,
      motion:{fps:median("fps"),p95:median("p95")},runs,issues});
    assert.deepEqual(issues,[]);
    await page.close();
  }
  assert.equal(captures[0].plots,captures[1].plots);
  await writeFile("reports/"+stem+"-verificacao.json",JSON.stringify(captures,null,2));
  console.log(JSON.stringify(captures,null,2));
} finally {
  await browser.close();
}
