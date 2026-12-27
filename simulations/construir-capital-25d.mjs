import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const root=process.argv[2]??"http://127.0.0.1:6197";
const output="native-app/prototype/playtest-capital";
const composition=process.argv.includes("--eixos");
const reports="reports/kw-25d-capital-ocupacao"+(composition?"-eixos":"");
await Promise.all([mkdir(output,{recursive:true}),mkdir(reports,{recursive:true})]);
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route(/\/prototype\/Imperio\.tsx(?:\?.*)?$/,async route=>{
    const response=await route.fetch();
    const source=await response.text();
    const hook=source.indexOf("function place(cell)");
    assert.ok(hook>=0,"O servidor deve servir Imperio.tsx em modo de desenvolvimento.");
    const replay=`useLayoutEffect(()=>{
      window.capitalReplay={
        layout,places,
        prepare(command){
          choose(command.kind??"select");
          if(command.kind){
            setDraftFacing(command.facing??0);
            if(command.luxury)setLayout(old=>({...old,architecture:{...old.architecture,preferences:{...old.architecture.preferences,capital:command.luxury}}}));
          }else{
            setUrbanMode(command.mode);setUrbanMaterial(command.material);setUrbanOperation("paint");setUrbanPoints(command.points);
          }
        },
        commit(command){
          if(command.kind){
            const piece=candidate(command.cell);
            const error=piece?buildingError(piece):"Sem peça";
            if(error)return error;
            place(command.cell);
          }else{
            if(!urbanPlan||urbanPlan.error)return urbanPlan?.error??"Sem trecho";
            if(!canPay(campaign.stock,urbanPlan.cost))return "Tesouro insuficiente";
            applyUrbanEdit();
          }
          return "";
        }
      };
    });\n`;
    await route.fulfill({response,body:source.slice(0,hook)+replay+source.slice(hook)});
  });
  const url=root+"/campanha-25d.html?playtest=imperial&perfil=1";
  const key="kw:vale-campanha-25d:v1:imperial";
  const ready=()=>page.waitForFunction(()=>window.capitalReplay?.layout.campaign&&
    typeof window.__valeRenderAudit?.camera==="function"&&!document.querySelector(".valley-opening"));
  await page.goto(url);
  await ready();
  await page.evaluate(async key=>{
    const {campaignOpening}=await import("/prototype/foundation.ts");
    const {newCampaign}=await import("/prototype/campaign.ts");
    const seed={version:3,seed:"vale-dos-freixos"};
    const opening=campaignOpening(seed);
    const identity=window.capitalReplay.layout.identity;
    const now=Date.now();
    localStorage.setItem(key,JSON.stringify({...opening,identity,council:{},architecture:{preferences:{}},
      pieces:opening.pieces.map(p=>p.kind==="citadel"?{...p,luxury:"imperial"}:p),
      campaign:{...newCampaign(now),rank:"imperial",stock:{gold:24000,materials:24000,food:8000}}}));
  },key);
  await page.reload();
  await ready();
  const logs=[];
  for(const [percent,target] of [[20,88],[50,220],[90,396]]){
    const result=await page.evaluate(async ({target,percent,composition})=>{
      const {capacities,realmEconomy}=await import("/prototype/campaign.ts");
      const {withValleyGeography,cellsOf,footprint,project}=await import("/prototype/valley.ts");
      const {territoryError,clearNaturalGrowth,contains}=await import("/prototype/cities.ts");
      const {urbanCells,planUrbanEdit}=await import("/prototype/urbanEditor.ts");
      const {curveLots,joinUrbanStroke}=await import("/prototype/urbanCurves.ts");
      const read=()=>window.capitalReplay;
      const city=read().places[0],seed=read().layout.valleySeed;
      const map=work=>withValleyGeography(seed,work);
      const current=()=>read().layout;
      const lots=pieces=>map(()=>new Set(pieces.filter(p=>!p.natural).flatMap(cellsOf)
        .filter(cell=>contains(city.bounds,cell)).map(cell=>cell.x+","+cell.y)));
      const region=[];
      for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++){
        for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
          const cell={x,y};
          if(contains(city.bounds,cell))region.push(cell);
        }
      }
      const tick=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const counts={build:0,street:0,surface:0};
      let lastChoice;
      async function apply(command){
        const kind=command.kind;
        const choice=JSON.stringify([kind,command.facing,command.luxury]);
        if(!kind||lastChoice!==choice){
          read().prepare(command);
          await tick();
          lastChoice=kind?choice:undefined;
        }
        const old=current().pieces;
        const error=read().commit(command);
        if(error)return false;
        await tick();
        if(current().pieces===old)return false;
        counts[kind?"build":command.mode]++;
        return true;
      }
      async function paint(mode,material,points){
        const layout=current();
        const plan=map(()=>{
          const cells=mode==="street"?curveLots(joinUrbanStroke(points,layout.urbanStreets??[],layout.pieces)):urbanCells(mode,points);
          return planUrbanEdit(mode,"paint",material,cells,layout.pieces,layout.roads,read().places);
        });
        if(plan.error||lots(plan.pieces).size>target)return false;
        return apply({mode,material,points});
      }
      const {x:cx,y:cy}=city.center;
      const shift=points=>points.map(([dx,dy])=>({x:cx+dx,y:cy+dy}));
      const placeNear=async (kind,dx,dy,luxury,facing=0,reach=4)=>{
        const layout=current(),origin={x:cx+dx,y:cy+dy};
        const piece={kind,facing};
        const size=map(()=>footprint({...piece,x:0,y:0}));
        if(lots(layout.pieces).size+size.x*size.y>target)return false;
        const cells=region.filter(p=>Math.hypot(p.x-origin.x,p.y-origin.y)<=reach)
          .sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
        const valid=map(()=>cells.filter(cell=>{
          const next={...piece,...cell};
          return cellsOf(next).every(p=>contains(city.bounds,p))&&
            !territoryError(next,clearNaturalGrowth(next,layout.pieces,read().places),read().places);
        }));
        for(const cell of valid){
          if(await apply({kind,cell,facing,luxury}))return true;
        }
        return false;
      };
      if(percent===20){
        await paint("street","stone",shift([[-.5,1.5],[-.6,3.1],[.5,5.6]]));
        await paint("surface","marble",shift([[-4,-4],[-1,-2]]));
        await placeNear("marble-fountain",-3,-3,"imperial");
        await placeNear("townhouse",-1,-5,"prosperous");
      }
      if(composition&&percent===50){
        // Build the public spaces before housing. Keep the existing road to the bridge walkable as one axis.
        for(const area of [[[-3,-1],[4,0]],[[-6,2],[-4,5]],[[0,2],[4,3]]]){
          await paint("surface","marble",shift(area));
        }
        for(const plan of [
          ["formal-garden",-4,2,"imperial"],["marble-fountain",1,2,"imperial"],
          ["market",7,2,"royal"],["stall",8,0,"prosperous"],["stall",7,0,"prosperous"],
          ["orchard",0,8,"prosperous"],["crop",3,8,"rustic"],["crop",5,8,"rustic"],
        ])await placeNear(...plan,0,1);
      }
      if(percent===50){
        for(const curve of [
          [[-3.5,1.5],[-3.5,-.6],[-2.6,-2.1],[-2.4,-5.5]],
          [[2.5,1.5],[3.1,3.3],[2.9,5.4],[4.2,8.1]],
          [[-3.5,4.5],[-5.3,5.3],[-6.1,7.2],[-8.3,8.0]],
          [[5.5,1.5],[6.0,-1.1],[5.4,-3.2],[6.3,-6.0]],
          [[.5,-6.5],[1.8,-7.4],[3.6,-7.1],[5.4,-6.8]],
        ])await paint("street","stone",shift(curve));
        for(const area of [[[.0,-4],[4,-2]],[[-5,4],[-3,6]],[[5,2],[7,4]]]){
          await paint("surface","marble",shift(area));
        }
        for(const plan of [
          ["palace",0,-7,"imperial"],["cathedral",3,-4,"imperial"],["theater",5,-6,"royal"],
          ["formal-garden",-5,4,"imperial"],["formal-garden",2,6,"royal"],["plaza",1,-3,"imperial"],
          ["market",6,3,"royal"],["guildhall",5,5,"noble"],["library",-2,-5,"royal"],
          ["fountain",5,2,"imperial"],["tavern",7,3,"prosperous"],["stall",6,2,"rustic"],
          ["townhouse",-3,-5,"royal"],["townhouse",-5,0,"noble"],["noblehouse",-6,1,"royal"],
        ])await placeNear(...plan);
      }
      if(percent===90){
        for(const curve of [
          [[2.5,1.5],[3.1,3.3],[2.9,5.4],[4.25,8.1],[3.5,10.3]],
          [[-3.5,1.5],[-6.5,2.3],[-8.4,4.2],[-9.0,6.5]],
          [[5.7,-6.3],[8.3,-4.2],[9.6,-1.4],[9.1,1.5]],
        ])await paint("street","stone",shift(curve));
        for(const plan of [
          ["university",1,-9,"royal"],["monument",3,-3,"imperial"],["formal-garden",-6,8,"royal"],
          ["orchard",-5,9,"prosperous"],["orchard",1,9,"prosperous"],["crop",5,8,"rustic"],
          ["crop",1,10,"rustic"],["market",6,6,"noble"],["granary",5,7,"rustic"],["forge",7,4,"royal"],
          ["infirmary",3,-5,"royal"],["library",-4,-7,"noble"],["noblehouse",-6,-6,"royal"],
        ])await placeNear(...plan,0,5);
      }
      const districts=[
        {x:cx-5,y:cy-5,choices:["townhouse","noblehouse","garden","library","house"],luxury:"noble"},
        {x:cx+5,y:cy+3,choices:["stall","tavern","warehouse","house","garden","townhouse"],luxury:"prosperous"},
        {x:cx+2,y:cy+7,choices:["garden","orchard","crop","well","house"],luxury:"rustic"},
        {x:cx+4,y:cy-5,choices:["noblehouse","townhouse","garden","fountain"],luxury:"royal"},
        {x:cx-7,y:cy+2,choices:["house","garden","townhouse","well","house"],luxury:"prosperous"},
      ];
      // Fill toward roads and around long-lived district anchors, leaving the peripheral reserve for the final pass.
      const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
      const districtAt=cell=>districts.reduce((a,b)=>distance(cell,a)<distance(cell,b)?a:b);
      if(percent===90&&counts.street===0){
        const junctions=current().pieces.filter(p=>["road","stone","marble"].includes(p.kind)&&!p.surface&&contains(city.bounds,p));
        for(const junction of junctions){
          if(counts.street>=3)break;
          if(distance(junction,{x:cx,y:cy})<4)continue;
          for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            const x=junction.x+.5,y=junction.y+.5;
            if(await paint("street","stone",[{x,y},{x:x+dx*1.1-dy*.26,y:y+dy*1.1+dx*.26},
              {x:x+dx*2.5-dy*.8,y:y+dy*2.5+dx*.8}]))break;
          }
        }
      }
      if(composition&&percent===90){
        // Pocket squares and longer garden plots take capacity while preserving gaps in the roofline.
        for(const area of [[[-8,1],[-6,2]],[[5,-5],[7,-4]],[[-2,4],[1,5]],[[5,5],[7,6]]]){
          await paint("surface","stone",shift(area));
        }
        for(const plan of [
          ["orchard",-4,8,"prosperous"],["formal-garden",-5,6,"royal"],["orchard",3,9,"rustic"],
          ["garden",-7,-2,"noble"],["garden",-5,-2,"noble"],["garden",3,-7,"noble"],
        ])await placeNear(...plan,0,2);
      }
      const roads=current().pieces.filter(p=>["stone","road","marble"].includes(p.kind)&&!p.surface)
        .filter(p=>contains(city.bounds,p));
      const score=p=>Math.hypot(p.x-cx,p.y-cy)*.53+Math.min(4,...roads.map(r=>distance(p,r)))*1.1;
      region.sort((a,b)=>score(a)-score(b));
      for(const cell of region){
        if(lots(current().pieces).size>=target)break;
        if(lots(current().pieces).has(cell.x+","+cell.y))continue;
        const d=districtAt(cell);
        const hash=(Math.imul(cell.x+319,73856093)^Math.imul(cell.y+157,19349663))>>>0;
        const x=cell.x-cx,y=cell.y-cy;
        const inCivicApproach=composition&&x>=-4&&x<=4&&y>=-2&&y<=4;
        const inProductiveEdge=composition&&y>=6;
        const adjacentTall=composition&&current().pieces.some(p=>
          ["townhouse","noblehouse","library","palace","hall"].includes(p.kind)&&distance(cell,p)<1.7);
        const choices=inCivicApproach?["garden","garden","fountain","house"]:
          inProductiveEdge?["crop","orchard","garden","garden","house"]:
          adjacentTall?["house","garden","house","garden"]:d.choices;
        const kind=choices[hash%choices.length];
        const luxury=kind==="house"&&hash%4===0?"royal":d.luxury;
        const facing=(hash%2);
        if(!await placeNear(kind,cell.x-cx,cell.y-cy,luxury,facing,0))
          await placeNear(hash%5===0?"garden":"house",cell.x-cx,cell.y-cy,luxury,facing,0);
      }
      const state=current();
      window.__valeRenderAudit.camera({...project(cx+.4,cy-.1),zoom:.95});
      const structures=state.pieces.filter(p=>!p.natural&&!p.surface&&contains(city.bounds,p)&&
        !["road","marble","stone","inlaid-stone"].includes(p.kind));
      const stock=map(()=>capacities(realmEconomy({...state,places:read().places})));
      const tall=structures.filter(p=>["townhouse","noblehouse","library","palace","hall"].includes(p.kind));
      const closeTallPairs=tall.reduce((count,p,i)=>count+tall.slice(i+1).filter(q=>distance(p,q)<1.7).length,0);
      return {state:{...state,campaign:{...state.campaign,stock}},closeTallPairs,occupied:lots(state.pieces).size,structures:structures.length,
        kinds:[...new Set(structures.map(p=>p.kind))],commands:counts,center:city.center};
    },{percent,target,composition});
    assert.equal(result.occupied,target,`Ocupação ${percent}%: ${result.occupied}/${target}`);
    const {state,...details}=result;
    await writeFile(`${output}/${composition?"eixos-":""}${percent}.json`,JSON.stringify({...state,editUndo:undefined}));
    logs.push({percent,...details});
    console.log(JSON.stringify(logs.at(-1)));
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>450);
    await page.screenshot({path:`${reports}/capital-${percent}.png`});
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(errors,[]);
  await writeFile(`${reports}/validacao.json`,JSON.stringify(logs,null,2));
}finally{await browser.close();}
