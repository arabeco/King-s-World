import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {chromium} from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:5187";
const output=process.argv[3];
const browser=await chromium.launch({channel:"chromium"});
const names=["Rústico","Próspero","Nobre","Real","Imperial"];
try {
  if(output) await mkdir(output,{recursive:true});
  for(const [tag,viewport] of [["desktop",{width:1440,height:850}],["horizontal",{width:844,height:390}]]) {
    const page=await browser.newPage({viewport,reducedMotion:"reduce",hasTouch:tag==="horizontal"});
    const faults=[];
    page.on("pageerror",error=>faults.push(error.message));
    await page.goto(origin+"/imperio.html?laboratorio=1");
    await page.getByRole("button",{name:"Conselho",exact:true}).click();
    await page.getByRole("button",{name:"Ascensão",exact:true}).click();
    const screen=page.getByRole("dialog",{name:"Ascensão",exact:true});
    const trail=screen.getByRole("navigation",{name:"Patamares do império"});
    const requirements=screen.getByRole("region",{name:"Requisitos da próxima ascensão"});
    await requirements.waitFor();
    const controls=trail.getByRole("button");
    assert.equal(await controls.count(),5);
    assert.equal(await trail.getByRole("button",{name:"Rústico",exact:true}).getAttribute("aria-current"),"step");
    const celebrate=screen.getByRole("button",{name:"Celebrar ascensão"});
    assert.equal(await celebrate.isDisabled(),true);
    await page.waitForFunction(()=>[...document.querySelectorAll(".ascension-screen img")].every(img=>img.complete&&img.naturalWidth));
    const measures=await screen.evaluate(node=>{
      const {width,height}=node.getBoundingClientRect();
      const trail=node.querySelector(".ascension-road").getBoundingClientRect();
      const objectives=node.querySelector(".ascension-objectives").getBoundingClientRect();
      const confirm=node.querySelector(".ascension-primary").getBoundingClientRect();
      return {width,height,scrollWidth:node.scrollWidth,trailBottom:trail.bottom,objectivesBottom:objectives.bottom,
        confirmBottom:confirm.bottom};
    });
    assert.equal(measures.width,viewport.width);
    assert.equal(measures.height,viewport.height);
    assert.ok(measures.scrollWidth<=viewport.width);
    assert.ok(measures.trailBottom<=viewport.height+.5);
    assert.ok(measures.objectivesBottom<measures.trailBottom);
    assert.ok(measures.confirmBottom<=measures.objectivesBottom);
    if(output) await page.screenshot({path:join(output,tag+"-proximo.png")});
    const hero=screen.locator(".ascension-illustration img");
    const sources=new Set();
    for(const name of names) {
      await trail.getByRole("button",{name,exact:true}).click();
      assert.equal(await trail.getByRole("button",{name,exact:true}).getAttribute("aria-pressed"),"true");
      sources.add(await hero.getAttribute("src"));
    }
    assert.equal(sources.size,5);
    if(tag==="desktop"&&output) {
      await page.waitForFunction(()=>document.querySelector(".ascension-illustration img")?.naturalWidth>0);
      await page.screenshot({path:join(output,"desktop-imperial.png")});
    }
    await screen.getByRole("button",{name:"Conselho",exact:true}).click();
    await page.getByRole("region",{name:"Conselho do império"}).waitFor();
    await page.getByRole("button",{name:"Ascensão",exact:true}).click();
    await screen.waitFor();
    await page.keyboard.press("Escape");
    await screen.waitFor({state:"hidden"});
    if(tag==="horizontal") {
      await page.evaluate(()=>{
        const key="kw:vale-laboratorio:v1";
        const save=JSON.parse(localStorage.getItem(key));
        save.campaign.rank="prosperous";
        localStorage.setItem(key,JSON.stringify(save));
      });
      await page.reload();
      await page.getByRole("button",{name:"Conselho",exact:true}).click();
      await page.getByRole("button",{name:"Ascensão",exact:true}).click();
      await screen.getByText("Economia consolidada",{exact:true}).click();
      await screen.getByText(/materiais\/h e/).waitFor();
      assert.ok(await celebrate.evaluate(node=>{
        const panel=node.closest(".ascension-objectives").getBoundingClientRect();
        return node.getBoundingClientRect().bottom<=panel.bottom;
      }));
    }
    assert.deepEqual(faults,[]);
    console.log(JSON.stringify({layout:tag,patamares:sources.size,travada:true,medidas:measures,retorno:"Conselho e mapa"}));
    await page.close();
  }
}finally{await browser.close();}

