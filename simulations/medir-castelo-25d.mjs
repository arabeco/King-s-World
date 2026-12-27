import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:6202";
const levels=process.argv.slice(3);
assert.ok(levels.length&&levels.every(level=>["noble","royal","imperial"].includes(level)));
const viewport={width:1440,height:900};
const browser=await chromium.launch({channel:"chromium"});
const results=[];
try {
  for(const rank of levels){
    const fixture=JSON.parse(await readFile(new URL(`../native-app/prototype/playtest-capital/luxo-${rank}.json`,import.meta.url),"utf8"));
    const castle=fixture.pieces.find(piece=>piece.kind==="citadel");
    Object.assign(castle,{turn:1,facing:1});
    const key="kw:vale-campanha-25d:v1:capital-luxo-"+rank;
    for(const legacy of [true,false,false,true]){
      const context=await browser.newContext({viewport,reducedMotion:"reduce",serviceWorkers:"block"});
      try {
        // Routing both conditions keeps Chromium's HTTP cache policy identical.
        await context.route(/\/prototype\/campaignPainted\.ts(?:\?.*)?$/,async route=>{
          const response=await route.fetch();
          const source=await response.text();
          const hook="export const campaignSpriteSet";
          assert.ok(source.includes(hook));
          const mask=`const testCastle = medievalSprites.findIndex(set=>set.kind==="citadel"&&set.luxury===${JSON.stringify(rank)});
if(testCastle>=0)medievalSprites.splice(testCastle,1);\n`;
          await route.fulfill({response,body:legacy?source.replace(hook,mask+hook):source});
        });
        await context.addInitScript(({key,fixture})=>{
          performance.setResourceTimingBufferSize(2500);
          localStorage.setItem(key,JSON.stringify(fixture));
        },{key,fixture});
        const page=await context.newPage();
        const errors=[];
        page.on("pageerror",error=>errors.push(error.message));
        const started=performance.now();
        await page.goto(root+"/campanha-25d.html?playtest=imperial&ocupacao=90&estilo="+rank+"&perfil=1");
        await page.waitForFunction(()=>window.__valeRenderAudit?.frames.length>0&&!document.querySelector(".valley-opening"));
        const openingMs=Math.round(performance.now()-started);
        await page.getByRole("button",{name:"Contemplar",exact:true}).click();
        const metrics=await page.evaluate(async castle=>{
          const {project}=await import("/prototype/valley.ts");
          const {campaignSpriteSet,campaignSpriteView}=await import("/prototype/campaignPainted.ts");
          const audit=window.__valeRenderAudit;
          const pack=campaignSpriteSet(castle);
          const center=project(castle.x+2.5,castle.y+2.5);
          audit.camera({...center,y:center.y-105,zoom:.83});
          const draw=async()=>{
            const frames=[];
            for(let i=0;i<32;i++){
              const start=audit.frames.length;
              audit.camera({x:center.x-220+i*14,y:center.y-105+Math.sin(i/5)*32,zoom:.83});
              await new Promise(requestAnimationFrame);
              frames.push(...audit.frames.slice(start).map(frame=>frame.duration));
            }
            if(frames.length<24)throw new Error("Travessia não registrou amostra suficiente");
            const p95=frames.toSorted((a,b)=>a-b)[Math.ceil(frames.length*.95)-1];
            return {frames:frames.length,p95:+p95.toFixed(1)};
          };
          const first=await draw(),repeat=await draw();
          const count=audit.frames.length;
          await new Promise(resolve=>setTimeout(resolve,650));
          const view=pack?campaignSpriteView(castle,pack).asset:undefined;
          const sprites=performance.getEntriesByType("resource").filter(item=>item.initiatorType==="img"&&
            /\/prototype\/art\/citadel[^/]*\.webp$/.test(new URL(item.name).pathname));
          return {view,first,repeat,restFrames:audit.frames.length-count,
            castleRequests:sprites.map(item=>({name:new URL(item.name).pathname,bytes:item.encodedBodySize}))};
        },castle);
        assert.deepEqual(errors,[]);
        assert.equal(Boolean(metrics.view),!legacy);
        if(metrics.view)assert.ok(metrics.castleRequests.some(resource=>resource.name===metrics.view&&resource.bytes>0),
          `Sprite não medido: ${metrics.view}. Recursos: ${JSON.stringify(metrics.castleRequests)}`);
        results.push({rank,legacy,openingMs,...metrics});
      } finally { await context.close(); }
    }
  }
  console.log(JSON.stringify({browser:browser.version(),viewport,results},null,2));
} finally { await browser.close(); }
