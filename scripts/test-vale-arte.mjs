import assert from "node:assert/strict";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";

const base=process.argv[2]??"http://127.0.0.1:5187";
const browser=await chromium.launch({channel:"chromium",args:["--enable-unsafe-swiftshader"]});
const result=[];
const notes=[];
try{
  for(const [id,engine,start] of [["largo","canvas","clareira"],["jardins","webgl","clareira"],["travessia","canvas","travessia"]]){
    const ctx=await browser.newContext({viewport:{width:960,height:540},hasTouch:true,isMobile:true});
    const page=await ctx.newPage();
    const faults=[];
    page.on("pageerror",error=>faults.push(error.message));
    await page.goto(base+"/vila-lab.html?motor="+engine+"&vila="+start);
    await page.waitForFunction(()=>window.__vilaLab?.inspect().frameCount>0);
    const get=()=>page.evaluate(()=>window.__vilaLab.inspect());
    const before=await get();
    const at=(x,y)=>[480+(x-before.camera.x)*before.camera.zoom,270+(y-before.camera.y)*before.camera.zoom];
    const tool=name=>page.getByRole("button",{name,exact:true}).click();
    const tap=async(x,y)=>{await page.mouse.click(...at(x,y));};
    const drag=async(points)=>{
      await page.mouse.move(...at(...points[0]));await page.mouse.down();
      for(const point of points.slice(1))await page.mouse.move(...at(...point),{steps:7});
      await page.mouse.up();
    };
    const piece=async(category,choice,x,y)=>{
      await tool(category);
      if(choice)await tool(choice);
      const count=(await get()).objects;
      await tap(x,y);
      const now=await get();
      assert.equal(now.objects,count+1,id+" / "+(choice??category)+" em "+x+","+y);
      return now.layout.pieces.at(-1);
    };
    const surface=async(name,...points)=>{
      await tool(name);
      const prev=await get();
      await drag(points);
      const next=await get();
      const key=name==="Caminho"?"paths":"areas";
      assert.equal(next[key],prev[key]+1,id+" / "+name+" "+JSON.stringify(points));
    };

    if(id==="largo"){
      await surface("Pátio",[487,401],[761,514]);
      await surface("Caminho",[479,557],[526,527],[586,504],[648,487],[698,463],[774,452],[815,481]);
      await piece("Casa","Barro",520,416);
      await piece("Casa","Ardósia",601,368);
      await piece("Casa","Verde",741,424);
      await piece("Casa","Loja",687,365);
      await piece("Fonte",null,625,462);
      await piece("Detalhes","Canteiro",568,480);
      await surface("Jardim",[671,510],[726,550]);
      await piece("Detalhes","Arbusto",740,487);
    }else if(id==="jardins"){
      await surface("Pátio",[471,382],[677,474]);
      await surface("Pátio",[603,467],[798,545]);
      await surface("Caminho",[449,535],[499,505],[560,475],[614,466],[677,489],[727,502],[808,470]);
      await surface("Jardim",[503,514],[588,577]);
      await surface("Jardim",[696,524],[778,578]);
      await piece("Casa","Verde",503,411);
      await piece("Casa","Ardósia",611,360);
      await piece("Casa","Barro",724,457);
      await piece("Detalhes","Escada",609,474);
      await piece("Detalhes","Muro",520,479);
      await piece("Fonte",null,671,507);
      await piece("Detalhes","Canteiro",695,409);
    }else{
      const bridge=await piece("Detalhes","Ponte",956,455);
      await surface("Caminho",[bridge.x-190,bridge.y+73],[bridge.x-126,bridge.y+53],[bridge.x-79,bridge.y+40]);
      await surface("Caminho",[bridge.x+79,bridge.y-40],[bridge.x+132,bridge.y-42],[bridge.x+181,bridge.y-80],[bridge.x+208,bridge.y-96]);
      await surface("Pátio",[695,457],[830,507]);
      await piece("Casa","Barro",750,419);
      await piece("Casa","Loja",827,513);
      await piece("Casa","Verde",1188,342);
      await piece("Detalhes","Muro",823,458);
      await piece("Detalhes","Escada",797,500);
      await piece("Detalhes","Canteiro",768,472);
      await piece("Detalhes","Arbusto",1059,388);
    }
    await tool("Passear");
    assert.equal(await page.locator("#selected").isHidden(),true);
    if(id==="largo"){
      await page.screenshot({path:".android-qa/arte-remanso-editor.png"});
      const client=await ctx.newCDPSession(page);
      const gesture=(type,touchPoints)=>client.send("Input.dispatchTouchEvent",{type,touchPoints});
      await gesture("touchStart",[{x:432,y:270,id:1},{x:535,y:270,id:2}]);
      await gesture("touchMove",[{x:412,y:270,id:1},{x:560,y:270,id:2}]);
      await gesture("touchEnd",[]);
      assert.ok((await get()).camera.zoom>before.camera.zoom);
      await client.detach();
      await page.reload();
      await page.waitForFunction(beforeObjects=>window.__vilaLab?.inspect().objects>beforeObjects,before.objects);
    }
    const final=await get();
    assert.deepEqual(faults,[]);
    await tool("Aproximar");
    await page.locator("#options summary").click();
    await tool("Contemplar");
    await page.screenshot({path:".android-qa/arte-remanso-"+id+".jpg",quality:94});
    const stable=(await get()).frameCount;
    await page.waitForTimeout(500);
    assert.equal((await get()).frameCount,stable,id+" redesenhou enquanto parado");
    result.push({id,engine,pecas:final.objects-before.objects,areas:final.areas-before.areas,caminhos:final.paths-before.paths});
    notes.push({id,layout:final.layout});
    console.log("PASS",result.at(-1));
    await ctx.close();
  }
  await writeFile(".android-qa/arte-remanso-testes.json",JSON.stringify(result,null,2));
  await writeFile(".android-qa/arte-remanso-composicoes.json",JSON.stringify(notes,null,2));
}finally{await browser.close();}
