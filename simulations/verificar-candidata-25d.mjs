import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const origin=process.argv[2]??"http://127.0.0.1:6206";
const directory="reports/kw-25d-candidata";
const established=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const browser=await chromium.launch({channel:"chromium"});
try{
  const evidence=[];
  for(const resume of [false,true]){
    let housingAfter;
    const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    const rejected=[],faults=[],sprites=[];
    await context.route("**/*",route=>{
      if(new URL(route.request().url()).origin===origin)return route.continue();
      rejected.push(new URL(route.request().url()).origin);
      return route.abort();
    });
    const page=await context.newPage();
    page.on("pageerror",error=>faults.push(error.message));
    page.on("response",response=>{
      const request=response.request(),path=new URL(response.url()).pathname;
      if(/\.(?:wasm|pck)$/.test(path))faults.push("Engine externo: "+path);
      if(request.resourceType()!=="image")return;
      if(!response.ok()||!response.headers()["content-type"]?.startsWith("image/"))faults.push(path+" "+response.status());
      else if(path.endsWith(".webp"))sprites.push(path);
    });
    if(resume){
      await page.clock.setFixedTime(new Date(established.campaign.settledAt));
      await page.addInitScript(({key,established})=>{
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(established));
      },{key,established});
    }
    await page.goto(origin+"/reinado.html?interface=anterior");
    if(!resume){
      const cover=await page.locator("main").evaluate(element=>getComputedStyle(element).backgroundImage);
      assert.match(cover,/vida-vale/);
      const url=cover.match(/url\("([^"]+)"\)/)?.[1];
      assert.ok(url);
      await page.evaluate(async url=>{
        const image=new Image();
        image.src=url;
        await image.decode();
      },url);
      await page.screenshot({path:directory+"/web-vida-entrada.png"});
    }
    assert.equal(await page.getByRole("link",{name:/Nobre|Imperial|Playtest/}).count(),0);
    const sharedGate=page.getByRole("link",{name:"Vale privado",exact:true});
    await sharedGate.waitFor();
    if(!resume){
      await sharedGate.tap();
      await page.getByRole("heading",{name:"Vale Compartilhado",exact:true}).waitFor();
      await page.getByRole("link",{name:"Voltar à entrada",exact:true}).tap();
      await page.waitForURL(origin+"/reinado.html");
      await page.goto(origin+"/reinado.html?interface=anterior");
    }
    const begin=page.getByRole("link",{name:resume?/Continuar meu reinado/:/Começar um reinado/});
    assert.match(await begin.getAttribute("href"),/campanha-25d\.html/);
    const start=performance.now();
    await begin.tap();
    const ready=()=>page.locator("canvas[data-map25d]").waitFor({timeout:30000});
    await ready();
    await page.locator(".valley-opening").waitFor({state:"hidden"});
    const timeToMap=Math.round(performance.now()-start);
    if(resume)await page.getByRole("dialog",{name:"Reinado",exact:true}).getByRole("button",{name:"Mapa",exact:true}).tap();
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const initial=await read();
    assert.equal(initial.campaign.rank,resume?"imperial":"rustic");
    assert.equal(initial.campaign.foundations.length,resume?4:0);
    if(resume){
      const placement=({kind,x,y,facing,turn,offset,luxury})=>[kind,x,y,facing,turn,offset,luxury];
      assert.equal(initial.pieces.length,established.pieces.length);
      for(const [index,piece] of initial.pieces.entries())
        assert.deepEqual(placement(piece),placement(established.pieces[index]),"Implantação do lote "+index);
    }else{
      // Leave after the first autosave, before interacting with the guide.
      await page.getByRole("button",{name:"Construir uma casa",exact:true}).waitFor();
      await page.goto(origin+"/reinado.html?interface=anterior");
      await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
      await ready();
      await page.locator(".valley-opening").waitFor({state:"hidden"});
      await page.getByRole("button",{name:"Construir uma casa",exact:true}).tap();
      const place=page.getByRole("button",{name:"Posicionar",exact:true});
      await page.getByRole("region",{name:"Posicionamento",exact:true}).getByText("+4 vagas de moradia",{exact:true}).waitFor();
      for(const [x,y] of [[414,142],[487,163],[346,127],[330,146],[525,160],[421,201],[383,150],[473,218],[540,209],[309,210]]){
        if(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches("canvas[data-map25d]"),{x,y}))
          await page.touchscreen.tap(x,y);
        if(await place.isEnabled())break;
      }
      assert.ok(await place.isEnabled(),"A candidata precisa oferecer um lote disponível no enquadramento inicial.");
      await place.tap();
      await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).pieces.length===count+1,{key,count:initial.pieces.length});
      assert.ok((await read()).campaign.stock.materials<initial.campaign.stock.materials);
      const buildingResult=page.locator('.reign-moment[data-cue="build"]');
      await buildingResult.getByText("+4 vagas de moradia",{exact:true}).waitFor();
      const capacity=(await buildingResult.innerText()).match(/(\d+) → (\d+) vagas/);
      assert.ok(capacity);
      housingAfter=Number(capacity[2]);
      assert.equal(housingAfter-Number(capacity[1]),4);
      await page.screenshot({path:directory+"/web-casa-vagas.png"});
    }
    await page.reload();
    await ready();
    const reloaded=await read();
    assert.equal(reloaded.pieces.length,initial.pieces.length+(resume?0:1));
    assert.equal(reloaded.roads.length,initial.roads.length);
    assert.deepEqual(reloaded.valleySeed,initial.valleySeed);
    await page.waitForLoadState("networkidle");
    assert.ok(sprites.some(path=>path.includes("/prototype/art/")));
    assert.deepEqual(faults,[]);
    assert.deepEqual(rejected,[]);
    await page.screenshot({path:directory+"/web-"+(resume?"imperial":"primeira-obra")+".png"});
    evidence.push({resume,rank:reloaded.campaign.rank,pieces:reloaded.pieces.length,
      timeToMap,sprites:new Set(sprites).size,localOnly:true,engine:"2.5D"});
    if(resume){
      const perimeter=page.getByRole("button",{name:"Perímetros das cidades",exact:true});
      const boundaryPixels=()=>page.locator("canvas[data-map25d]").evaluate(canvas=>{
        const {data}=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height);
        let count=0;
        for(let i=0;i<data.length;i+=4){
          if(data[i]===255&&data[i+1]===226&&data[i+2]===160)count++;
        }
        return count;
      });
      assert.equal(await perimeter.getAttribute("aria-pressed"),"false");
      await page.getByRole("button",{name:"Visão geral do Vale",exact:true}).tap();
      await page.waitForFunction(()=>Array.from(document.querySelectorAll(".valley-city-label:not(.reign-ruin-marker)"))
        .filter(label=>label.getClientRects().length>0).length===5);
      await page.waitForLoadState("networkidle");
      const mapCityLabels=page.locator(".valley-city-label:not(.reign-ruin-marker):visible");
      assert.equal(await mapCityLabels.count(),5,"A visão geral deve mostrar as cinco cidades.");
      const labelsInsideMap=await mapCityLabels.evaluateAll(labels=>labels.every(label=>{
        const rect=label.getBoundingClientRect();
        return rect.top>=52&&rect.bottom<=window.innerHeight-46;
      }));
      assert.ok(labelsInsideMap,"Os nomes das cinco cidades devem caber entre as barras do mapa.");
      const hiddenPixels=await boundaryPixels();
      await page.screenshot({path:directory+"/web-perimetros-ocultos.png"});
      await perimeter.tap();
      assert.equal(await perimeter.getAttribute("aria-pressed"),"true");
      const waitForPaint=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await waitForPaint();
      const shownPixels=await boundaryPixels();
      assert.ok(shownPixels>hiddenPixels+60,"O contorno dourado deve aparecer no mapa.");
      await page.screenshot({path:directory+"/web-perimetros-do-vale.png"});
      await page.getByRole("button",{name:"Contemplar",exact:true}).tap();
      await perimeter.waitFor({state:"hidden"});
      await waitForPaint();
      assert.ok(await boundaryPixels()<shownPixels,"A contemplação deve ocultar os perímetros.");
      await page.getByRole("button",{name:"Mostrar interface",exact:true}).tap();
      assert.equal(await perimeter.getAttribute("aria-pressed"),"true");
      await perimeter.tap();
      assert.equal(await perimeter.getAttribute("aria-pressed"),"false");
      assert.deepEqual(await read(),reloaded,"A exibição dos perímetros não deve alterar o save.");
      evidence.at(-1).territoryOverlay={visibleCities:5,hiddenPixels,shownPixels,hiddenInContemplation:true,savePreserved:true};
      await page.getByRole("button",{name:"Reinado",exact:true}).tap();
      const home=page.getByRole("dialog",{name:"Reinado",exact:true});
      const homeTab=name=>home.getByRole("navigation",{name:"Seções do reinado"}).getByRole("button",{name,exact:true});
      const decisions=home.getByRole("region",{name:"Decisões",exact:true});
      await decisions.waitFor();
      const sidebar=await home.getByRole("navigation",{name:"Seções do reinado"}).boundingBox();
      const cards=await decisions.boundingBox();
      assert.ok(sidebar.x+sidebar.width<=cards.x,"Em tela deitada, a navegação deve ficar à esquerda.");
      const actions=await decisions.locator(".reign-opportunity button").evaluateAll(buttons=>
        buttons.map(button=>button.getBoundingClientRect().bottom));
      assert.equal(actions.length,2);
      assert.ok(Math.abs(actions[0]-actions[1])<2,"Os botões dos cartões devem ficar alinhados.");
      const margins=await decisions.evaluate(section=>{
        const bounds=section.getBoundingClientRect();
        return [section.firstElementChild.getBoundingClientRect().top-bounds.top,
          bounds.bottom-section.lastElementChild.getBoundingClientRect().bottom];
      });
      assert.ok(Math.abs(margins[0]-margins[1])<3,"O conjunto deve ter margens verticais equivalentes.");
      assert.equal(await home.getByText(/Meu reinado|Hoje no Vale/).count(),0);
      await page.screenshot({path:directory+"/web-reinado-hoje.png"});
      await homeTab("Cidades").tap();
      const cityRows=home.getByRole("region",{name:"Cidades",exact:true}).getByRole("listitem");
      assert.equal(await cityRows.count(),5);
      const columns=await cityRows.evaluateAll(rows=>rows.map(row=>row.querySelector("button > span").getBoundingClientRect().left));
      assert.ok(columns.every(value=>value===columns[0]),"Os nomes devem começar na mesma coluna.");
      for(const row of await cityRows.all()){
        assert.equal(await row.locator(".reign-home-city-output dd").count(),3);
        assert.ok(await row.getByRole("button",{name:/^Visitar /}).isVisible());
        assert.ok(await row.getByRole("button",{name:/^Construir em /}).isVisible());
      }
      await page.screenshot({path:directory+"/web-reinado-cidades.png"});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:directory+"/web-reinado-cidades-vertical.png"});
      const fits=await home.evaluate(dialog=>dialog.scrollWidth===dialog.clientWidth);
      assert.ok(fits,"O menu do reinado deve caber em tela vertical.");
      await page.setViewportSize({width:844,height:390});
      await homeTab("Conselho").tap();
      await home.getByRole("button",{name:"Abrir propostas",exact:true}).waitFor();
      assert.ok(await home.locator('.reign-opportunity img[src*="vida-conselho"]').evaluate(async image=>{
        await image.decode();
        return image.naturalWidth>0;
      }));
      await page.screenshot({path:directory+"/web-reinado-conselho.png"});
      await homeTab("Legado").tap();
      await home.getByText("cidades ligadas à Capital",{exact:false}).waitFor();
      await page.screenshot({path:directory+"/web-reinado-legado.png"});
      await homeTab("Rotas").tap();
      assert.ok(await home.locator('.reign-opportunity img[src*="vida-vale"]').evaluate(async image=>{
        await image.decode();
        return image.naturalWidth>0;
      }));
      await page.screenshot({path:directory+"/web-reinado-rotas.png"});
      await home.getByRole("button",{name:"Abrir Quartel",exact:true}).tap();
      await page.getByRole("region",{name:"Expedições do Quartel",exact:true}).waitFor();
      await page.getByRole("button",{name:"Fechar expedições",exact:true}).tap();
      await page.getByRole("button",{name:"Reinado",exact:true}).tap();
      await home.getByRole("button",{name:"Mapa",exact:true}).tap();
      assert.deepEqual(await read(),reloaded,"Consultar o Reinado deve preservar o save.");
      evidence.at(-1).reignHome={tabs:5,cities:5,portrait:true,expeditionLink:true,savePreserved:true};

      const cityPicker=page.locator(".reign-mobile-city");
      const cityList=page.locator('.reign-mobile-folio[aria-label="Cidades"]');
      const cityPanel=page.getByRole("region",{name:"Cidade selecionada",exact:true});
      const closeCity=cityPanel.getByRole("button",{name:"Fechar governança",exact:true});
      const originLabel=page.locator(".valley-city-label").filter({hasText:/^Capital$/});
      const destination=reloaded.campaign.foundations.at(-1).name;
      await cityPicker.tap();
      await cityList.getByRole("button",{name:"Capital",exact:true}).tap();
      await closeCity.tap();
      await waitForPaint();
      const hasActors=async present=>page.waitForFunction(present=>{
        const canvas=document.querySelector("canvas[data-city-activity]");
        if(!canvas)return false;
        const pixels=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
        return pixels.some((value,index)=>index%4===3&&value>100)===present;
      },present,{timeout:6000,polling:250});
      await page.emulateMedia({reducedMotion:"no-preference"});
      await hasActors(true);
      await page.screenshot({path:directory+"/web-vida-no-mapa.png"});
      await page.emulateMedia({reducedMotion:"reduce"});
      await hasActors(false);
      const initialPosition=await originLabel.evaluate(element=>element.style.transform);
      await page.getByRole("button",{name:"Reinado",exact:true}).tap();
      await homeTab("Cidades").tap();
      const destinationRow=cityRows.filter({hasText:destination});
      const onList=await destinationRow.locator(".reign-home-city-output dd").allTextContents();
      await page.emulateMedia({reducedMotion:"no-preference"});
      await destinationRow.getByRole("button",{name:"Visitar "+destination,exact:true}).tap();
      await home.waitFor({state:"hidden"});
      assert.equal(await cityPanel.count(),0,"O mapa deve ficar desobstruído durante a viagem.");
      await page.waitForFunction(initial=>[...document.querySelectorAll(".valley-city-label")].some(label=>
        label.textContent==="Capital"&&label.style.transform!==initial),initialPosition);
      await cityPanel.getByRole("heading",{name:destination,exact:true}).waitFor();
      assert.deepEqual(await cityPanel.locator(".reign-city-production strong").allTextContents(),onList);
      await closeCity.tap();
      assert.equal(await cityPicker.innerText(),destination);
      await page.emulateMedia({reducedMotion:"reduce"});
      await cityPicker.tap();
      await cityList.getByRole("button",{name:"Capital",exact:true}).tap();
      await cityPanel.getByRole("heading",{name:"Capital",exact:true}).waitFor();
      await closeCity.tap();
      await page.getByRole("button",{name:"Reinado",exact:true}).tap();
      await homeTab("Cidades").tap();
      await destinationRow.getByRole("button",{name:"Construir em "+destination,exact:true}).tap();
      const cityCatalog=page.getByRole("region",{name:"Catálogo",exact:true});
      await cityCatalog.getByRole("heading",{name:"Construir em "+destination,exact:true}).waitFor();
      await page.screenshot({path:directory+"/web-cidades-construir.png"});
      await cityCatalog.getByRole("button",{name:"Fechar catálogo",exact:true}).tap();
      await closeCity.tap();
      assert.deepEqual(await read(),reloaded,"Viajar entre cidades não deve alterar o save.");
      evidence.at(-1).cityTravel={destination,movedCamera:true,panelOnArrival:true,selectedCityRetained:true,visibleProduction:true,directBuild:true,savePreserved:true};
    }
    if(!resume){
      await page.getByRole("button",{name:"Ver como a Capital cresceu",exact:true}).tap();
      const city=page.getByRole("region",{name:"Cidade selecionada",exact:true});
      await city.waitFor();
      await city.getByRole("meter",{name:"Ocupação residencial",exact:true}).waitFor();
      assert.equal(Number(await city.getByRole("meter",{name:"Ocupação residencial",exact:true}).getAttribute("max")),housingAfter);
      await page.screenshot({path:directory+"/web-casa-moradia-cidade.png"});
      await city.getByRole("button",{name:"Nomear governador",exact:true}).tap();
      const hero=city.locator(".valley-candidates button:enabled").first();
      await hero.tap();
      await city.getByRole("button",{name:"Trocar governador",exact:true}).waitFor();
      const governed=await read();
      assert.ok(governed.council.capital?.governor);
      await city.getByRole("button",{name:/^Crônica de /}).tap();
      const chronicle=city.locator(".reign-city-chronicle");
      await chronicle.getByText(/Governou a cidade/).waitFor();
      await page.screenshot({path:directory+"/web-primeira-governanca.png"});
      await chronicle.getByRole("button",{name:"Voltar à governança",exact:true}).tap();
      await city.getByRole("button",{name:"Trocar governador",exact:true}).waitFor();
      await page.reload();
      await ready();
      await page.locator(".valley-opening").waitFor({state:"hidden"});
      assert.equal((await read()).council.capital?.governor,governed.council.capital.governor);
      assert.equal(await page.getByRole("region",{name:"Primeiros passos"}).count(),0);
      await page.goto(origin+"/reinado.html?interface=anterior");
      await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
      await ready();
      const home=page.getByRole("dialog",{name:"Reinado",exact:true});
      await home.getByRole("region",{name:"Decisões",exact:true}).waitFor();
      await home.getByRole("button",{name:"Cidades",exact:true}).tap();
      await home.getByRole("button",{name:/^Capital /}).tap();
      await home.getByRole("button",{name:"Abastecimento",exact:true}).tap();
      assert.equal((await read()).council.capital.priority,"supply");
      const beforeSurvey=await read();
      await home.getByRole("button",{name:"Fundar cidade",exact:true}).tap();
      const charter=page.getByRole("region",{name:"Fundar cidade",exact:true});
      await charter.getByRole("button",{name:"Explorar terrenos",exact:true}).tap();
      const sites=charter.getByRole("list",{name:"Terrenos sugeridos"}).getByRole("button");
      await sites.first().waitFor();
      assert.equal(await sites.count(),3);
      await sites.first().tap();
      const preview=charter.locator("[data-site][data-valid=true]");
      const site1=await preview.getAttribute("data-site");
      await sites.nth(1).tap();
      assert.notEqual(await preview.getAttribute("data-site"),site1);
      await charter.getByLabel("Nome da cidade",{exact:true}).fill("Ponte Nova");
      await charter.getByRole("button",{name:"Confirmar fundação",exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:directory+"/web-reinado-fundacao.png"});
      const view=page.locator("canvas[data-map25d]");
      const map=await view.boundingBox();
      const point={x:map.width*.34,y:map.height*.6};
      const oldSite=await preview.getAttribute("data-site");
      await page.touchscreen.tap(point.x,point.y);
      assert.notEqual(await charter.locator("[data-site]").getAttribute("data-site"),oldSite,
        "Tocar no mapa deve continuar permitindo a escolha manual.");
      await charter.getByRole("button",{name:"Voltar ao Reinado",exact:true}).tap();
      await home.getByRole("region",{name:"Cidades",exact:true}).waitFor();
      assert.deepEqual(await read(),beforeSurvey,"Explorar, selecionar e cancelar não deve alterar a partida.");
      await home.getByRole("button",{name:"Mapa",exact:true}).tap();
      await page.reload();
      await ready();
      assert.equal((await read()).council.capital.priority,"supply");
      evidence.at(-1).firstSession={guideRestored:true,governorPersisted:true,cityChronicle:true,reignHomeOnReturn:true,cityPriorityPersisted:true,
        foundationSurvey:{options:3,manualChoice:true,returnWithoutSaving:true}};
    }else{
      const openCouncil=async()=>{
        await page.getByRole("button",{name:"Salas do reino",exact:true}).tap();
        await page.getByLabel("Atalhos do reino").getByRole("button",{name:"Conselho",exact:true}).tap();
        return page.getByRole("region",{name:"Conselho do império",exact:true});
      };
      const replaceSave=save=>page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
      const departed={...reloaded,campaign:{...reloaded.campaign,settledAt:reloaded.campaign.settledAt-8*3600000}};
      await replaceSave(departed);
      await page.reload();
      await ready();
      await page.locator(".valley-opening").waitFor({state:"hidden"});
      let council=await openCouncil();
      await council.getByRole("heading",{name:"Desde a última visita · 8 h",exact:true}).waitFor();
      const councilNavigation=page.getByRole("navigation",{name:"Seções do conselho"});
      await councilNavigation.getByRole("button",{name:"Tesouro",exact:true}).tap();
      const backToCouncil=page.getByRole("button",{name:"Voltar ao Conselho",exact:true});
      await backToCouncil.waitFor();
      assert.equal(await backToCouncil.evaluate(button=>button===document.activeElement),true);
      await page.keyboard.press("Escape");
      await council.getByRole("heading",{name:"Desde a última visita · 8 h",exact:true}).waitFor();
      await page.screenshot({path:directory+"/web-despacho-de-retorno.png"});

      const locked={...reloaded,council:{capital:{governor:"tomas",priority:"balanced",budget:0}},
        campaign:{...reloaded.campaign,decisions:[],stock:{...reloaded.campaign.stock,materials:12,gold:20},
          reserve:{...reloaded.campaign.reserve,gold:19}}};
      await replaceSave(locked);
      await page.reload();
      await ready();
      await page.locator(".valley-opening").waitFor({state:"hidden"});
      council=await openCouncil();
      await councilNavigation.getByRole("button",{name:"Propostas",exact:true}).tap();
      const approve=council.getByRole("button",{name:/^Aprovar /});
      assert.ok(await approve.isDisabled());
      await council.getByRole("button",{name:"Rever reserva de ouro",exact:true}).tap();
      const treasury=page.getByRole("region",{name:"Tesouro do Reinado",exact:true});
      assert.equal(await treasury.getAttribute("data-resource"),"gold");
      await treasury.getByRole("button",{name:"Ajustar reserva",exact:true}).tap();
      await treasury.getByRole("slider",{name:"Proteger ouro",exact:true}).press("Home");
      await treasury.getByRole("button",{name:"Guardar reserva",exact:true}).tap();
      await treasury.getByRole("button",{name:"Voltar ao Conselho",exact:true}).tap();
      await approve.tap();
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).campaign.decisions.some(event=>event.kind==="works"),key);
      const authorized=(await read()).campaign;
      assert.equal(authorized.stock.gold,12);
      assert.equal(authorized.stock.materials,36);
      await replaceSave({...locked,campaign:{...locked.campaign,stock:{...locked.campaign.stock,gold:4}}});
      await page.reload();
      await ready();
      await page.locator(".valley-opening").waitFor({state:"hidden"});
      council=await openCouncil();
      await councilNavigation.getByRole("button",{name:"Propostas",exact:true}).tap();
      await council.getByText("O saldo atual não cobre o custo.",{exact:true}).waitFor();
      assert.equal(await council.getByRole("button",{name:"Rever reserva de ouro",exact:true}).count(),0);
      evidence.at(-1).returnCouncil={hours:8,treasuryBack:true,proposalApproved:true,insufficientFundsExplained:true};

      await replaceSave(reloaded);
      await page.evaluate(key=>{
        const testSave=JSON.parse(localStorage.getItem(key));
        testSave.campaign.rank="royal";
        localStorage.setItem(key,JSON.stringify(testSave));
      },key);
      await page.reload();
      await ready();
      await page.getByRole("button",{name:"Salas do reino",exact:true}).tap();
      await page.getByLabel("Atalhos do reino").getByRole("button",{name:"Conselho",exact:true}).tap();
      await page.getByRole("navigation",{name:"Seções do conselho"}).getByRole("button",{name:"Ascensão",exact:true}).tap();
      const ascent=page.getByRole("dialog",{name:"Ascensão",exact:true});
      await ascent.getByText(/A rota regional pede as cidades qualificadas/).waitFor();
      assert.equal(await ascent.locator(".ascension-paths").first().locator("details[open]").count(),1);
      await ascent.getByRole("heading",{name:"Reino especializado",exact:true}).waitFor();
      await ascent.getByRole("heading",{name:"Reino de três cidades",exact:true}).waitFor();
      assert.deepEqual(faults,[]);
      assert.deepEqual(rejected,[]);
      evidence.at(-1).imperialPathExplained=true;
    }
    assert.deepEqual(faults,[]);
    assert.deepEqual(rejected,[]);
    await context.close();
  }
  await writeFile(directory+"/web-verificacao.json",JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence));
}finally{await browser.close();}

