import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6206";
const output=process.argv[3]??"reports/kw-25d-candidata/jogabilidade";
const active=process.argv.includes("--ativo");
const integrated=process.argv.includes("--integrado");
assert.ok(!integrated||active,"Use --ativo com --integrado.");
const key="kw:vale-campanha-25d:v1:vale-ampliado";
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  const start=Date.now();
  const canvas=page.locator("canvas[data-map25d]");
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const ready=async()=>{
    await canvas.waitFor();
    await page.locator(".valley-opening").waitFor({state:"hidden"});
  };
  const button=name=>page.getByRole("button",{name,exact:true});
  const tapMap=async (x,y)=>{
    if(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches("canvas[data-map25d]"),{x,y}))
      await page.touchscreen.tap(x,y);
  };
  const placeOnMap=async city=>{
    const place=button("Posicionar");
    for(const [x,y] of [[414,142],[487,163],[346,127],[330,146],[525,160],[421,201],[383,150],[473,218],[540,209],[309,210],
      [440,120],[398,210],[451,176],[476,139],[365,183],
      ...[108,136,164,192,220,248,276,304].flatMap(y=>[320,350,380,410,440,470,500,530,560,590].map(x=>[x,y]))]){
      await tapMap(x,y);
      if(await place.isEnabled())break;
    }
    assert.ok(await place.isEnabled(),"Não encontrei um lote válido no enquadramento.");
    if(city){
      const status=page.getByRole("region",{name:"Posicionamento"}).getByRole("status");
      assert.match(await status.innerText(),new RegExp("^Lote em "+city+"( ·|$)"));
    }
    await place.tap();
  };
  const advance=async minutes=>{
    // Only the browser's wall clock changes. The app settles the elapsed time on its normal entry.
    await page.clock.setFixedTime(new Date(start+minutes*60_000));
    await page.goto(origin+"/reinado.html?interface=anterior");
    await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
    await ready();
    if(new URL(page.url()).searchParams.get("vista")==="reinado")
      await page.getByRole("dialog",{name:"Reinado",exact:true}).getByRole("button",{name:"Mapa",exact:true}).tap();
  };
  const notes=[];
  const capture=async (index,action)=>{
    const {campaign,pieces,council}=await read();
    const view=await page.locator("main").innerText();
    notes.push({index,action,rank:campaign.rank,stock:campaign.stock,
      residents:campaign.residents,cities:1+campaign.foundations.length,pieces:pieces.length,
      governors:Object.values(council).map(policy=>policy.governor).filter(Boolean),
      expeditions:campaign.adventure,legacy:campaign.legacyCities,view});
    await page.screenshot({path:output+"/"+index+".png"});
  };
  const openCouncil=async ()=>{
    await page.getByRole("button",{name:/^(Reino|Salas do reino)$/}).tap();
    await page.getByLabel("Atalhos do reino").getByRole("button",{name:"Conselho",exact:true}).tap();
  };
  const councilTab=name=>page.getByRole("navigation",{name:"Seções do conselho"}).getByRole("button",{name,exact:true});
  const openCityFromAscension=async name=>{
    const screen=page.getByRole("dialog",{name:"Ascensão",exact:true});
    await screen.getByText("Onde melhorar",{exact:true}).tap();
    await screen.getByRole("button",{name:new RegExp(name)}).tap();
  };
  const visitCity=async name=>{
    await button("Reinado").tap();
    const home=page.getByRole("dialog",{name:"Reinado",exact:true});
    await home.getByRole("button",{name:"Cidades",exact:true}).tap();
    await home.getByRole("button",{name:new RegExp("^"+name+" ")}).tap();
    await home.getByRole("button",{name:"Visitar "+name,exact:true}).tap();
  };
  const openExpedition=async ()=>{
    await button("Reinado").tap();
    const home=page.getByRole("dialog",{name:"Reinado",exact:true});
    await home.getByRole("button",{name:"Rotas",exact:true}).tap();
    await home.getByRole("button",{name:"Abrir Quartel",exact:true}).tap();
    return page.getByRole("region",{name:"Expedições do Quartel",exact:true});
  };
  const productionLabels={crop:"Alimentos",forge:"Materiais",market:"Ouro"};
  const verifiedProduction=new Set();
  const build=async (city,group,name,kind)=>{
    console.log("Construir · "+city+" · "+name);
    await button("Reinado").tap();
    const home=page.getByRole("dialog",{name:"Reinado",exact:true});
    await home.getByRole("button",{name:"Cidades",exact:true}).tap();
    await home.getByRole("button",{name:"Construir em "+city,exact:true}).tap();
    const catalog=page.getByRole("region",{name:"Catálogo"});
    await catalog.getByRole("heading",{name:"Construir em "+city,exact:true}).waitFor();
    await catalog.getByRole("button",{name:group,exact:true}).tap();
    const item=catalog.getByRole("button").filter({has:page.getByText(name,{exact:true})});
    await item.tap();
    const placement=page.getByRole("region",{name:"Posicionamento"});
    await placement.getByText("Escolha um lote em "+city,{exact:true}).waitFor();
    if(kind==="crop")await placement.getByText("Produz alimentos",{exact:true}).waitFor();
    const before=await read();
    if(kind==="forge"&&!verifiedProduction.has(kind)){
      await placement.getByRole("button",{name:"Trocar obra",exact:true}).tap();
      await catalog.getByRole("heading",{name:"Construir em "+city,exact:true}).waitFor();
      assert.equal(await catalog.getByRole("button",{name:group,exact:true}).getAttribute("aria-pressed"),"true");
      assert.deepEqual(await read(),before,"Trocar de obra antes de confirmar não deve mexer no save.");
      await item.tap();
      await page.screenshot({path:output+"/trocar-obra.png"});
    }
    await placeOnMap(city);
    const after=await read();
    const added=after.pieces.find(piece=>piece.kind===kind&&!before.pieces.some(old=>old.x===piece.x&&old.y===piece.y&&old.kind===piece.kind));
    assert.ok(added,city+" · "+name);
    if(city!=="Capital"){
      const site=after.campaign.foundations.find(record=>record.name===city);
      assert.ok(Math.hypot(added.x-site.x,added.y-site.y)<12,"A obra deve ficar no território visitado.");
    }
    const resource=productionLabels[kind];
    let expectedRate;
    if(resource&&!verifiedProduction.has(kind)){
      const notice=page.locator('.reign-moment[data-cue="build"]');
      await notice.waitFor();
      const label=resource.toLowerCase()+"/h";
      const delta=(await notice.locator("strong").innerText()).match(new RegExp("^\\+([\\d,]+) "+label+"$"));
      const comparison=(await notice.locator("small").innerText()).match(new RegExp(" · ([\\d,]+) → ([\\d,]+) "+label+"$"));
      assert.ok(delta&&comparison,await notice.innerText());
      assert.ok((await notice.innerText()).includes(city));
      const rate=value=>Number(value.replace(",","."));
      expectedRate=comparison[2];
      assert.ok(Math.abs(rate(expectedRate)-rate(comparison[1])-rate(delta[1]))<.11);
      await page.screenshot({path:output+"/obra-"+kind+".png"});
    }
    const exit=button("Sair");
    if(await exit.isVisible())await exit.tap();
    else await button("Sair do posicionamento").tap();
    if(expectedRate!==undefined){
      await visitCity(city);
      const production=page.getByRole("region",{name:"Produção da cidade",exact:true});
      assert.ok(await production.evaluate(element=>{
        const panel=element.closest(".valley-city-panel").getBoundingClientRect();
        const strip=element.getBoundingClientRect();
        return strip.top>=panel.top&&strip.bottom<=panel.bottom;
      }),"A produção precisa aparecer antes de rolar a tela.");
      const metric=production.locator("div").filter({hasText:resource+"/h"});
      assert.equal(await metric.locator("strong").innerText(),expectedRate);
      if(kind==="market")await page.screenshot({path:output+"/producao-cidade.png"});
      await button("Fechar governança").tap();
      verifiedProduction.add(kind);
    }
  };
  const ascend=async rank=>{
    await openCouncil();
    await councilTab("Ascensão").tap();
    const screen=page.getByRole("dialog",{name:"Ascensão"});
    const confirm=button("Celebrar ascensão");
    assert.ok(await confirm.isEnabled(),await screen.innerText());
    await confirm.tap();
    assert.equal((await read()).campaign.rank,rank);
    await button("Fechar Ascensão").tap();
  };
  const found=async name=>{
    await button("Reinado").tap();
    const home=page.getByRole("dialog",{name:"Reinado",exact:true});
    await home.getByRole("button",{name:"Cidades",exact:true}).tap();
    await home.getByRole("button",{name:"Fundar cidade",exact:true}).tap();
    const charter=page.getByRole("region",{name:"Fundar cidade",exact:true});
    const readySite=charter.locator('[data-valid="true"]');
    const save=await read();
    await charter.getByRole("button",{name:"Explorar terrenos",exact:true}).tap();
    const suggestions=charter.getByRole("list",{name:"Terrenos sugeridos",exact:true});
    await suggestions.waitFor();
    await suggestions.getByRole("button").first().tap();
    await readySite.waitFor();
    assert.equal((await read()).campaign.foundations.length,save.campaign.foundations.length);
    await page.screenshot({path:output+"/terreno-"+name.toLowerCase().replaceAll(" ","-")+".png"});
    await charter.getByLabel("Nome da cidade",{exact:true}).fill(name);
    await button("Confirmar fundação").tap();
    const city=page.getByRole("region",{name:"Cidade selecionada"});
    await city.getByRole("heading",{name,exact:true}).waitFor();
    assert.ok((await read()).campaign.foundations.some(site=>site.name===name));
    await button("Fechar governança").tap();
  };
  await page.clock.setFixedTime(new Date(start));
  await page.goto(origin+"/reinado.html?interface=anterior");
  await page.getByRole("link",{name:/Começar um reinado/}).tap();
  await ready();
  const first=await read();
  assert.equal(first.campaign.rank,"rustic");
  assert.equal(first.campaign.foundations.length,0);
  for(const [index,minute] of [["m05",5],["m15",15],["m30",30],["m60",60],["d02",1440],["d07",8640],["d15",20160],["d30",41760]]){
    await advance(minute);
    let action;
    if(index==="m05"){
      await button("Construir uma casa").tap();
      await placeOnMap();
      assert.equal((await read()).pieces.length,first.pieces.length+1);
      action="Construí a primeira casa.";
    }else if(index==="m15"){
      await button("Ver como a Capital cresceu").tap();
      await button("Nomear governador").tap();
      await page.locator(".valley-candidates button:enabled").first().tap();
      await button("Trocar governador").waitFor();
      action="Visitei a Capital e nomeei um governador.";
      if(active){
        const before=await read();
        const plans=page.getByRole("region",{name:"Próximas obras",exact:true});
        assert.equal(await plans.getByRole("button").count(),2);
        await plans.scrollIntoViewIfNeeded();
        await capture("m15-escolha","Comparei os custos e benefícios das duas obras.");
        const option=(await plans.getByRole("button").first().innerText()).split("\n")[0];
        await plans.getByRole("button").first().tap();
        await page.getByText(option+" · ",{exact:false}).first().waitFor();
        assert.equal((await read()).pieces.length,before.pieces.length);
        action+=" Abri a prévia de "+option+" sem gastar recursos.";
      }
    }else if(active&&index==="d02"){
      await openCouncil();
      await councilTab("Ascensão").tap();
      await page.getByRole("dialog",{name:"Ascensão",exact:true}).getByRole("button",{name:"Planejar nova cidade",exact:true}).tap();
      const charter=page.getByRole("region",{name:"Fundar cidade",exact:true});
      const valid=charter.locator('[data-valid="true"]');
      let attempts=0;
      for(const y of [146,116,176,206,236,266,96]){
        for(const x of [435,483,530,365,318,565,610,270,223]){
          await tapMap(x,y);
          attempts++;
          if(await valid.count())break;
        }
        if(await valid.count())break;
      }
      await valid.waitFor();
      await charter.getByLabel("Nome da cidade", {exact:true}).fill("Ponte Nova");
      await button("Confirmar fundação").tap();
      await page.getByRole("region",{name:"Cidade selecionada",exact:true}).getByRole("heading",{name:"Ponte Nova",exact:true}).waitFor();
      assert.equal((await read()).campaign.foundations.length,1);
      action="Fundei Ponte Nova pelo mapa com a reserva acumulada. Pontos tentados: "+attempts+".";
    }else if(active&&index==="d07"){
      await openCouncil();
      await councilTab("Ascensão").tap();
      const ascend=button("Celebrar ascensão");
      action="Comparei cidades qualificadas na Ascensão.";
      assert.equal(await ascend.isEnabled(),false);
      await openCityFromAscension("Ponte Nova");
      const plans=page.getByRole("region",{name:"Próximas obras",exact:true});
      const before=await read();
      await plans.getByRole("button",{name:/Casa rural/}).tap();
      await placeOnMap();
      const building=(await read()).pieces.find(piece=>!before.pieces.some(old=>old.x===piece.x&&old.y===piece.y&&old.kind===piece.kind));
      assert.equal(building?.kind,"house");
      await button("Sair").tap();
      await openCouncil();
      await councilTab("Ascensão").tap();
      await openCityFromAscension("Ponte Nova");
      const preGarden=await read();
      await plans.getByRole("button",{name:/Jardim/}).tap();
      await placeOnMap();
      assert.equal((await read()).pieces.filter(piece=>piece.kind==="garden").length,
        preGarden.pieces.filter(piece=>piece.kind==="garden").length+1);
      action+=" Visitei Ponte Nova e construí uma casa para abrir vagas e um jardim para elevar o bem-estar.";
    }else{
      await openCouncil();
      const section={m30:"Propostas",m60:"Ascensão",d02:"Crônica",d07:"Rede de cidades",d15:"Propostas",d30:"Ascensão"}[index];
      await councilTab(section).tap();
      action="Abri "+section+" no Conselho.";
      if(active&&index==="m30"){
        await button("Aceitar proposta").tap();
        action+=" Troquei ouro por materiais para as próximas obras.";
      }
      if(active&&index==="d15"){
        await councilTab("Ascensão").tap();
        if(await button("Celebrar ascensão").isEnabled()){
          await button("Celebrar ascensão").tap();
          assert.equal((await read()).campaign.rank,"prosperous");
        }
        await button("Conselho").tap();
        await councilTab("Crônica").tap();
        await page.getByRole("button",{name:/Uma travessia esquecida/}).tap();
        const expedition=page.getByRole("region",{name:"Expedições do Quartel",exact:true});
        await expedition.getByText(/No patamar Nobre/).waitFor();
        action="Segui do Conselho às ruínas e conferi os requisitos da expedição.";
      }
    }
    await capture(index,action);
    await writeFile(output+"/jornada.json",JSON.stringify(notes,null,2));
  }
  if(integrated){
    const record=async (index,action)=>{
      await capture(index,action);
      await writeFile(output+"/jornada.json",JSON.stringify(notes,null,2));
      console.log(index+" · "+action);
    };
    await button("Fechar Ascensão").tap();
    await build("Capital","Vida diária","Enfermaria","infirmary");
    await build("Capital","Economia","Forja","forge");
    await build("Capital","Vida diária","Fazenda","crop");
    await build("Capital","Vida diária","Fazenda","crop");
    await build("Ponte Nova","Vida diária","Enfermaria","infirmary");
    await build("Ponte Nova","Economia","Mercado","market");
    await build("Ponte Nova","Economia","Banca de mercado","stall");
    await build("Ponte Nova","Economia","Banca de mercado","stall");
    await visitCity("Ponte Nova");
    await button("Nomear governador").tap();
    await page.getByRole("button",{name:/^Victor Caelmont/}).tap();
    await button("Comércio").tap();
    await button("Fechar governança").tap();
    await openCouncil();
    await councilTab("Rede de cidades").tap();
    await button("Ver ligação de Ponte Nova").tap();
    const road=page.getByRole("region",{name:"Estradas territoriais"});
    const gravel=road.getByRole("button",{name:/^Cascalho/});
    await gravel.tap();
    assert.ok((await read()).roads.some(route=>route.material==="gravel"));
    await record("d30-ligacao","Liguei o mercado de Ponte Nova ao caminho comercial e nomeei Victor para o comércio.");
    await button("Fechar estradas").tap();
    await button("Reinado").tap();
    const citiesHome=page.getByRole("dialog",{name:"Reinado",exact:true});
    await citiesHome.getByRole("button",{name:"Cidades",exact:true}).tap();
    await citiesHome.getByRole("button",{name:/^Ponte Nova /}).tap();
    const supply=citiesHome.getByRole("list",{name:"Abastecimento entre cidades",exact:true});
    await supply.getByRole("button",{name:/^Recebe .* alimentos\/h de Capital$/}).waitFor();
    await page.screenshot({path:output+"/abastecimento-cidades.png"});
    await supply.getByRole("button",{name:/de Capital$/}).tap();
    const cityAfterSupply=page.getByRole("region",{name:"Cidade selecionada"});
    await cityAfterSupply.getByRole("heading",{name:"Capital",exact:true}).waitFor();
    await cityAfterSupply.getByRole("button",{name:"Fechar governança",exact:true}).tap();
    await openCouncil();
    await councilTab("Rede de cidades").tap();
    await record("d30-rede","Consultei a origem do excedente, o pavimento e a renda das cidades.");
    await councilTab("Propostas").tap();
    const sale=page.getByRole("button",{name:/aprovar mercado de colheita/i});
    if(!await sale.count()){
      const market=page.locator(".reign-dispatch").filter({hasText:/Mercado de colheita/i});
      if(await market.count())await market.getByRole("button",{name:"Ler proposta",exact:true}).tap();
    }
    const available=await sale.isVisible()&&await sale.isEnabled();
    if(available){
      await page.getByText(/Após a venda, restam/).waitFor();
      await record("d30-proposta","Conferi o excedente e a reserva antes de autorizar a venda.");
      const treasury=(await read()).campaign.stock;
      await sale.tap();
      const sold=(await read()).campaign;
      assert.ok(sold.decisions.some(event=>event.kind==="market"));
      assert.equal(sold.stock.food,treasury.food-18);
      assert.equal(sold.stock.gold,treasury.gold+10);
    }else{
      await page.getByRole("button",{name:"Aprovar venda de excedentes",exact:true}).tap();
      assert.ok((await read()).campaign.decisions.some(event=>event.kind==="barter"));
    }
    await record("d30-comercio",available?"Autorizei o mercado a vender parte da reserva.":"Autorizei a venda geral de excedentes. A proposta específica do mercado não apareceu.");
    await advance(32*1440);
    await ascend("noble");
    await record("d33-nobre","As cidades qualificadas e a economia permitiram celebrar o Nobre.");
    await build("Capital","Governo e infraestrutura","Quartel","barracks");
    let expedition=await openExpedition();
    await expedition.getByRole("button",{name:"Ir à Corte",exact:true}).tap();
    const court=page.getByRole("region",{name:"Corte do império"});
    await court.getByRole("button",{name:"Tomas Ferrocorte",exact:true}).tap();
    await court.getByRole("button",{name:"Convidar para a corte",exact:true}).tap();
    await court.getByRole("button",{name:"Voltar à expedição",exact:true}).tap();
    await expedition.getByRole("button",{name:/^Preparar guardas/}).tap();
    await expedition.getByRole("group",{name:"Objetivo"}).getByRole("button",{name:"Recuperar o marco antigo",exact:true}).tap();
    await expedition.getByRole("button",{name:/^Partir/}).tap();
    assert.equal((await read()).campaign.adventure.order?.hero,"tomas");
    await record("d33-expedicao","Enviei Tomas e os guardas para recuperar o marco.");
    await advance(32*1440+7*60);
    await button("Reinado").tap();
    const decisionHome=page.getByRole("dialog",{name:"Reinado",exact:true});
    await decisionHome.getByRole("button",{name:"Decisões",exact:true}).tap();
    await decisionHome.getByRole("heading",{name:"Uma decisão nas ruínas",exact:true}).waitFor();
    await decisionHome.locator('.reign-opportunity img[src*="vida-expedicao"]').evaluate(image=>image.decode());
    await page.screenshot({path:output+"/decisao-nas-ruinas.png"});
    await decisionHome.getByRole("button",{name:"Decidir na expedição",exact:true}).tap();
    expedition=page.getByRole("region",{name:"Expedições do Quartel",exact:true});
    await expedition.getByRole("img",{name:/Exploradores estudam o marco/}).evaluate(image=>image.decode());
    await page.screenshot({path:output+"/expedicao-em-campo.png"});
    await expedition.getByRole("button",{name:"Recuperar o marco",exact:true}).tap();
    await advance(32*1440+11*60);
    expedition=await openExpedition();
    await expedition.getByRole("heading",{name:"Marco dos antigos viajantes",exact:true}).waitFor();
    await expedition.getByRole("button",{name:"Abrir Livro do Reinado",exact:true}).tap();
    assert.equal((await read()).campaign.adventure.discoveries.bridge.object,"relic");
    await record("d33-marco","Recuperei o marco, aguardei o retorno e abri o Livro do Reinado.");
    await advance(34*1440);
    await build("Capital","Cultura e beleza","Monumento","monument");
    await build("Capital","Cultura e beleza","Praça","plaza");
    await button("Reinado").tap();
    const home=page.getByRole("dialog",{name:"Reinado",exact:true});
    await home.getByRole("button",{name:"Legado",exact:true}).tap();
    await home.getByRole("button",{name:"Abrir Livro",exact:true}).tap();
    const book=page.getByRole("region",{name:"Livro do Reinado",exact:true});
    await book.getByRole("button",{name:"Descobertas",exact:true}).tap();
    await book.getByRole("group",{name:"Cidade da exposição"}).getByRole("button",{name:"Capital",exact:true}).tap();
    await book.getByRole("button",{name:"Dedicar monumento",exact:true}).tap();
    await book.getByRole("button",{name:"Ver exposição em Capital no mapa",exact:true}).waitFor();
    await record("d35-exposicao","Ergui um monumento e organizei na Capital a exposição da peça recuperada.");
    for(const [offset,name,role] of [[36,"Campos do Oeste","crop"],[38,"Figueira","forge"],[40,"Vila dos Lagos","crop"]]){
      console.log("Fundar · "+name);
      await advance(offset*1440);
      await found(name);
      await build(name,"Vida diária","Casa rural","house");
      await build(name,"Vida diária","Enfermaria","infirmary");
      await build(name,"Cultura e beleza","Jardim","garden");
      await build(name,role==="crop"?"Vida diária":"Economia",role==="crop"?"Fazenda":"Forja",role);
    }
    await advance(43*1440);
    await ascend("royal");
    await record("d44-real","Celebrei o Real depois de consolidar a rede produtiva.");
    await ascend("imperial");
    await record("d44-imperial","Celebrei o Imperial com cinco cidades e a praça e o memorial da Capital.");
    await openCouncil();
    await councilTab("Ascensão").tap();
    await button("Dedicar obra em Capital").tap();
    const final=(await read()).campaign;
    assert.deepEqual(final.legacyCities,["capital"]);
    assert.equal(final.foundations.length,4);
    assert.ok(final.foundations.every(city=>city.territory==="full"));
    await advance(43*1440+60);
    const restored=(await read()).campaign;
    assert.equal(restored.rank,"imperial");
    assert.deepEqual(restored.legacyCities,final.legacyCities);
    assert.deepEqual(restored.adventure.discoveries,final.adventure.discoveries);
    await openCouncil();
    await councilTab("Ascensão").tap();
    await page.getByText("Obra dedicada em Capital",{exact:true}).waitFor();
    await record("d44-legado","Dediquei a obra de legado e conferi o registro na Ascensão.");
  }else if(active){
    await button("Fechar Ascensão").tap();
    await page.emulateMedia({reducedMotion:"no-preference"});
    for(let i=0;i<3;i++)await button("Aproximar").tap();
    const overlay=await page.locator("canvas.valley-ambient").elementHandle();
    const hasActors=canvas=>canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data
      .some((value,index)=>index%4===3&&value>200);
    await page.waitForFunction(hasActors,overlay,{timeout:12000});
    await page.screenshot({path:output+"/atividade.png"});
    await button("Visão geral do Vale").tap();
    await page.waitForFunction(canvas=>!canvas.getContext("2d")
      .getImageData(0,0,canvas.width,canvas.height).data.some(value=>value>0),overlay,{timeout:6000});
    await page.emulateMedia({reducedMotion:"reduce"});
    for(let i=0;i<4;i++)await button("Aproximar").tap();
    assert.equal(await overlay.evaluate(hasActors),false);
  }
}finally{
  await browser.close();
}
