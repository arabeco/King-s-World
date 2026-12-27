import assert from "node:assert/strict";
import { chromium } from "playwright";

const base=process.argv[2]??"http://127.0.0.1:5181";
const browser=await chromium.launch({channel:"chromium"});
try {
  const page=await browser.newPage({viewport:{width:1120,height:720},reducedMotion:"reduce"});
  const requests=[];
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(r.resourceType()==="image") requests.push(r.url());});
  await page.route("**/prototype/Imperio.tsx",route=>route.abort());
  await page.goto(base+"/imperio.html?escala=35");
  const result=await page.evaluate(async()=>{
    const [{loadArt,drawValley,viewArt,rendererStats,pieceAt},{cities},{project,tileAt}]=await Promise.all(
      ["landscape","cities","valley"].map(s=>import("/prototype/"+s+".ts")));
    const art=viewArt(await loadArt(),true);
    const canvas=document.createElement("canvas");
    canvas.width=1120;canvas.height=720;
    document.body.replaceChildren(canvas);
    const ctx=canvas.getContext("2d");
    const pieces=Array.from({length:50},(_,i)=>({kind:"house",facing:0,luxury:"rustic",x:10+i%10,y:11+Math.floor(i/10)}));
    const road={routes:[],anchors:[],active:false,draft:null,selected:null,point:null,invalid:false};
    const camera={...project(14.5,14.5),zoom:.5};
    const frame=cam=>drawValley(ctx,1120,720,cam,art,pieces,null,null,false,false,0,null,road,null,cities);
    async function settled(cam) {
      let revision=-1,still=0;
      const deadline=performance.now()+20000;
      while(still<3) {
        await new Promise(requestAnimationFrame);
        frame(cam);
        const state=rendererStats(art).textures;
        still=!state.inFlight&&revision===state.revision?still+1:0;
        revision=state.revision;
        if(performance.now()>deadline) throw Error("O cache de teste não estabilizou.");
      }
    }
    const pinned=rendererStats(art).textures.decoded;
    await settled(camera);
    const distant=rendererStats(art).textures.decoded;
    await settled({...camera,zoom:3});
    const nearby=rendererStats(art).textures.decoded;
    frame({x:8000,y:9000,zoom:1});
    await new Promise(resolve=>setTimeout(resolve,12400));
    const released=rendererStats(art);
    let hitRoof=false;
    const selectionCam={...camera,zoom:1};
    for(let y=300;y<420&&!hitRoof;y+=2) for(let x=500;x<620;x+=2) {
      const at={x,y};
      const chosen=pieceAt(at,selectionCam,1120,720,pieces,art);
      const lot=tileAt(at,selectionCam,1120,720);
      if(chosen&&(chosen.x!==lot.x||chosen.y!==lot.y)) {hitRoof=true;break;}
    }
    return {pinned,distant,nearby,retained:released.textures.decoded,visible:released.sprites.visible,
      layers:released.layers,maskBytes:rendererStats(art).masks,hitRoof};
  });
  assert.equal(result.distant-result.pinned,1);
  assert.equal(result.nearby-result.distant,1);
  assert.equal(result.retained,result.pinned);
  assert.equal(result.visible,0);
  assert.equal(result.layers,0);
  assert.ok(result.hitRoof);
  assert.ok(result.maskBytes>0&&result.maskBytes<=1152);
  assert.equal(requests.filter(url=>url.includes("/lod/house-rustic-0.webp")).length,1);
  assert.equal(requests.filter(url=>url.includes("/art/house-rustic-0.webp")).length,1);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
