import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6206";
const output="reports/kw-25d-candidata/central-reinado";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const established=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
  for(const mode of ["coroa","galeria","sala","agenda"]){
    const premium=mode==="coroa"||mode==="galeria";
    const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
    await context.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
    await context.addInitScript(({key,established})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(established));
    },{key,established});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.clock.setFixedTime(new Date(established.campaign.settledAt));
    await page.goto(origin+"/reinado.html"+(mode==="coroa"?"?arte=anterior":"?interface="+mode));
    await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
    const hub=page.getByRole("dialog",{name:"Reinado",exact:true});
    const button=name=>hub.getByRole("button",{name,exact:true});
    await button("Ascensão").waitFor();
    assert.equal(await hub.getAttribute("data-interface"),mode);
    const actions=hub.getByRole("region",{name:"Ações disponíveis",exact:true});
    assert.ok(await actions.getByRole("button").count()<=(mode==="agenda"?1:2));
    await actions.getByText(/moradias/).waitFor();
    await page.screenshot({path:output+"/"+mode+".png"});
    if(mode==="coroa")for(const viewport of [{width:667,height:375},{width:568,height:320}]){
      await page.setViewportSize(viewport);
      for(const name of ["Reinado","Cidades","Corte","Economia","Expedições","Ascensão","Explorar meu reino"]){
        assert.ok(await button(name).evaluate(element=>{
          const rect=element.getBoundingClientRect();
          return rect.top>=0&&rect.bottom<=innerHeight&&rect.left>=0&&rect.right<=innerWidth;
        }),name+" deve caber na primeira tela horizontal");
      }
      for(const title of await hub.getByRole("navigation",{name:"Áreas do reino"}).locator("strong").all()){
        assert.ok(await title.evaluate(element=>element.scrollWidth<=element.clientWidth),"O nome da área deve caber sem reticências.");
      }
      assert.ok(await hub.locator(".reign-crown-identity h2").evaluate(element=>element.scrollWidth<=element.clientWidth),
        "O nome do Vale de teste deve caber na Coroa horizontal.");
      await page.screenshot({path:output+"/coroa-horizontal-"+(viewport.width===667?"compacto":"568")+".png"});
    }
    await page.setViewportSize({width:390,height:844});
    assert.ok(await hub.evaluate(element=>element.scrollWidth===element.clientWidth));
    await page.screenshot({path:output+"/"+mode+"-vertical.png"});
    await page.setViewportSize({width:844,height:390});
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const baseline=await read();
    if(mode==="coroa"){
      await button("Gerir Capital").tap();
      const city=page.getByRole("region",{name:"Cidade selecionada"});
      await city.getByRole("heading",{name:"Capital",exact:true}).waitFor();
      const shortcuts=page.getByRole("navigation",{name:"Navegação da Coroa"});
      await shortcuts.getByRole("button",{name:"Economia",exact:true}).tap();
      await hub.getByRole("region",{name:"Economia",exact:true}).waitFor();
      await button("Reinado").tap();
    }
    if(premium){
      await hub.getByRole("img",{name:"Castelo · Imperial",exact:true}).waitFor();
      assert.equal(await hub.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button").count(),6);
    }else{
      await button("Reinado").tap();
      await page.getByRole("button",{name:"Fechar conselho",exact:true}).tap();
    }
    await button("Corte").tap();
    if(premium){
      await button("Ajustar mandato de Capital").tap();
      await hub.getByText(/Prioridade de /).waitFor();
      const capital=hub.getByRole("listitem").filter({has:page.getByRole("button",{name:"Construir em Capital",exact:true})});
      await capital.getByRole("button",{name:"Abastecimento",exact:true}).tap();
      const forecast=capital.getByRole("region",{name:"Prévia do mandato",exact:true});
      const [before,after]=(await forecast.locator("dd").first().innerText()).split(" → ").map(value=>Number(value.replace(",",".")));
      assert.ok(after>before,"Abastecimento deve mostrar sua consequência na produção.");
      assert.deepEqual(await read(),baseline);
      await page.screenshot({path:output+"/"+mode+"-mandato.png"});
      await forecast.getByRole("button",{name:"Cancelar",exact:true}).tap();
      await button("Corte").tap();
      await button(mode==="coroa"?"Todos os personagens":"Abrir Corte").tap();
    }
    await page.getByRole("button",{name:"Tomas Ferrocorte",exact:true}).tap();
    await page.getByRole("button",{name:"Trajetória",exact:true}).tap();
    await page.getByRole("region",{name:"Trajetória e personalidade"}).waitFor();
    await page.screenshot({path:output+"/"+mode+"-corte.png"});
    await page.getByRole("button",{name:"Fechar corte",exact:true}).tap();
    await button("Economia").tap();
    await hub.getByRole("region",{name:"Economia"}).waitFor();
    await page.screenshot({path:output+"/"+mode+"-economia.png"});
    await button("Tesouro e reservas").tap();
    const treasury=page.getByRole("region",{name:"Tesouro do Reinado"});
    await treasury.getByRole("button",{name:"Ajustar reserva",exact:true}).tap();
    await treasury.getByRole("button",{name:"Cancelar",exact:true}).tap();
    await page.screenshot({path:output+"/"+mode+"-tesouro.png"});
    if(mode==="coroa")await page.getByRole("navigation",{name:"Navegação da Coroa"}).getByRole("button",{name:"Corte",exact:true}).waitFor();
    await treasury.getByRole("button",{name:"Fechar tesouro",exact:true}).tap();
    if(!premium)await button("Painel").tap();
    await button("Expedições").tap();
    if(premium){
      await page.screenshot({path:output+"/"+mode+"-expedicoes.png"});
      await button("Ver descoberta").tap();
      await page.getByRole("button",{name:"Fechar livro",exact:true}).tap();
    }else await page.getByRole("button",{name:"Fechar expedições",exact:true}).tap();
    await button("Ascensão").tap();
    if(premium)await button("Ver obras de legado").tap();
    if(mode==="coroa")await page.getByRole("dialog",{name:"Ascensão",exact:true}).getByRole("navigation",{name:"Navegação da Coroa"}).waitFor();
    await page.getByRole("button",{name:"Fechar Ascensão",exact:true}).tap();
    await button("Cidades").tap();
    const destination=baseline.campaign.foundations.at(-1).name;
    await button("Construir em "+destination).tap();
    await page.getByRole("heading",{name:"Construir em "+destination,exact:true}).waitFor();
    await page.getByRole("button",{name:"Fechar catálogo",exact:true}).tap();
    await page.getByRole("button",{name:"Fechar governança",exact:true}).tap();
    assert.deepEqual(await read(),baseline);
    if(mode==="coroa"){
      await page.locator(".reign-home-trigger").tap();
      const navigation=hub.getByRole("navigation",{name:"Áreas do reino"});
      await navigation.getByRole("button",{name:"Corte",exact:true}).tap();
      await button("Ajustar mandato de Capital").tap();
      const capital=hub.getByRole("listitem").filter({has:page.getByRole("button",{name:"Construir em Capital",exact:true})});
      await capital.getByRole("button",{name:"Abastecimento",exact:true}).tap();
      const forecast=capital.getByRole("region",{name:"Prévia do mandato",exact:true});
      const forecastFood=(await forecast.locator("dd").first().innerText()).split(" → ")[1];
      await forecast.getByRole("button",{name:"Confirmar mandato",exact:true}).tap();
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).council.capital.priority==="supply",key);
      assert.equal(await capital.locator(".reign-home-city-output dd").first().innerText(),forecastFood);
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log("PASS "+mode+" · salas, retorno ao painel, ações e save");
  }
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  await page.goto(origin+"/reinado.html");
  await page.getByRole("link",{name:/Começar um reinado/}).tap();
  await page.getByRole("img",{name:"Castelo · Rústico",exact:true}).waitFor();
  await page.screenshot({path:output+"/coroa-rustico.png"});
  await page.getByRole("button",{name:/Construir a primeira casa/}).tap();
  await page.getByRole("button",{name:"Posicionar manualmente",exact:true}).tap();
  await page.getByRole("region",{name:"Posicionamento"}).getByText("+4 vagas de moradia",{exact:true}).waitFor();
  await page.goto(origin+"/reinado.html?interface=sala");
  await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});
  await home.getByRole("button",{name:"Cidades",exact:true}).tap();
  await home.getByRole("button",{name:"Fundar cidade",exact:true}).tap();
  const charter=page.getByRole("region",{name:"Fundar cidade",exact:true});
  const suggestions=charter.getByRole("list",{name:"Terrenos sugeridos",exact:true});
  await suggestions.waitFor();
  const choices=await suggestions.getByRole("button").all();
  assert.ok(choices.length>=2);
  for(const choice of choices)assert.match(await choice.getAttribute("aria-label"),/^Margem (oeste|leste).*Ligação a /);
  await suggestions.getByRole("button").first().tap();
  await charter.locator('[data-valid="true"]').waitFor();
  await page.screenshot({path:output+"/fundacao.png"});
  await charter.getByRole("button",{name:"Voltar ao Reinado",exact:true}).tap();
  await home.getByRole("region",{name:"Cidades",exact:true}).waitFor();
  assert.equal(await home.getByRole("listitem").count(),1);
  console.log("PASS · primeira casa, descoberta de terreno e retorno sem fundar");

  const tradePage=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const tradeSave=structuredClone(established);
  tradeSave.campaign.decisions=[];
  tradeSave.campaign.stock={food:120,materials:12,gold:20};
  tradeSave.campaign.reserve={food:24,materials:0,gold:5};
  tradeSave.council.capital={governor:"tomas",priority:"balanced",budget:0};
  await tradePage.clock.setFixedTime(new Date(tradeSave.campaign.settledAt));
  await tradePage.addInitScript(({key,tradeSave})=>localStorage.setItem(key,JSON.stringify(tradeSave)),{key,tradeSave});
  await tradePage.goto(origin+"/reinado.html");
  await tradePage.getByRole("link",{name:/Continuar meu reinado/}).tap();
  const priorities=tradePage.getByRole("region",{name:"Ações disponíveis",exact:true});
  await priorities.getByText(/encontrou um comprador/).waitFor();
  await priorities.getByText(/18 alimentos por 10 ouro/).waitFor();
  const offer=priorities.getByRole("button",{name:"Avaliar proposta",exact:true});
  assert.equal(await offer.getAttribute("data-attention"),"opportunity");
  await offer.getByText("102 alimentos ficam no tesouro",{exact:true}).waitFor();
  await offer.getByRole("img",{name:/Victor/}).waitFor();
  await priorities.getByText("Sem novas vagas, a população não cresce.",{exact:true}).waitFor();
  await tradePage.screenshot({path:output+"/coroa-oportunidade.png"});
  const tradeHub=tradePage.getByRole("dialog",{name:"Reinado",exact:true});
  await tradeHub.getByRole("button",{name:"Economia",exact:true}).tap();
  assert.equal(await tradeHub.locator('dl[aria-label="Reservas do reino"]').count(),0);
  const choice=tradeHub.getByRole("region",{name:"Escolha comercial"});
  await choice.getByText(/Reserva protegida de 24 alimentos/).waitFor();
  await tradePage.screenshot({path:output+"/economia-oferta-e-reserva.png"});
  await choice.getByRole("button",{name:"Avaliar venda",exact:true}).tap();
  const council=tradePage.getByRole("region",{name:"Conselho do império",exact:true});
  const approve=council.getByRole("button",{name:/^Aprovar mercado de colheita/i});
  await approve.waitFor();
  assert.ok(await approve.evaluate(element=>{
    const rect=element.getBoundingClientRect();
    return rect.bottom<=element.closest(".reign-council-paper").getBoundingClientRect().bottom
      &&element.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
  }),"A aprovação deve estar visível no Conselho sem rolar");
  await tradePage.screenshot({path:output+"/coroa-decisao-568.png"});
  await council.getByRole("button",{name:"Victor Caelmont",exact:true}).tap();
  const sponsor=tradePage.getByRole("region",{name:"Corte do império"});
  await sponsor.getByRole("img",{name:"Victor Caelmont",exact:true}).waitFor();
  await sponsor.getByRole("button",{name:"Voltar ao Conselho"}).tap();
  await approve.tap();
  await tradePage.waitForFunction(key=>{
    const save=JSON.parse(localStorage.getItem(key));
    return save.campaign.stock.food===102&&save.campaign.stock.gold===30&&save.campaign.decisions.some(item=>item.kind==="market");
  },key);
  await council.getByRole("button",{name:"Fechar conselho",exact:true}).tap();
  await tradeHub.getByRole("button",{name:"Reinado",exact:true}).tap();
  await priorities.waitFor();
  assert.equal(await priorities.getByText(/encontrou um comprador/).count(),0);
  await tradePage.getByRole("button",{name:/Ponte dos Freixos concluiu a venda/}).waitFor();
  await tradePage.screenshot({path:output+"/coroa-consequencia.png"});
  console.log("PASS · a oportunidade abre a proposta certa, altera o tesouro e sai da central");
  const expeditionPage=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const expeditionSave=structuredClone(tradeSave);
  const hour=expeditionSave.campaign.simulatedHours;
  expeditionSave.campaign.adventure.discoveries={};
  expeditionSave.campaign.adventure.order={mission:"bridge",origin:"capital",hero:"tomas",crew:"guard",objective:"relic",departed:hour-7,arrives:hour-1};
  await expeditionPage.clock.setFixedTime(new Date(expeditionSave.campaign.settledAt));
  await expeditionPage.addInitScript(({key,expeditionSave})=>localStorage.setItem(key,JSON.stringify(expeditionSave)),{key,expeditionSave});
  await expeditionPage.goto(origin+"/reinado.html");
  await expeditionPage.getByRole("link",{name:/Continuar meu reinado/}).tap();
  const active=expeditionPage.getByRole("region",{name:"Ações disponíveis",exact:true}).getByRole("button");
  await active.first().waitFor();
  assert.equal(await active.first().getAttribute("data-attention"),"decision");
  assert.equal(await active.nth(1).getAttribute("data-attention"),"opportunity");
  await expeditionPage.screenshot({path:output+"/coroa-escolha-em-campo.png"});
  await active.first().tap();
  const fieldChoice=expeditionPage.getByRole("button",{name:"Registrar a inscrição e voltar",exact:true});
  await fieldChoice.waitFor();
  assert.ok(await fieldChoice.evaluate(element=>{
    const rect=element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
  }),"A escolha de campo deve aparecer sem rolar");
  await expeditionPage.screenshot({path:output+"/coroa-decisao-campo-568.png"});
  await fieldChoice.tap();
  await expeditionPage.getByRole("button",{name:"Fechar expedições",exact:true}).tap();
  await expeditionPage.getByRole("navigation",{name:"Áreas do reino"}).getByText("Em retorno",{exact:true}).waitFor();
  assert.equal(await active.getByText("O destacamento chegou às ruínas",{exact:true}).count(),0);
  console.log("PASS · escolha em campo precede a venda e sai da fila na volta do destacamento");

  const royalPage=await browser.newPage({viewport:{width:667,height:375},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const royalSave=structuredClone(established);
  royalSave.campaign.rank="royal";
  await royalPage.clock.setFixedTime(new Date(royalSave.campaign.settledAt));
  await royalPage.addInitScript(({key,royalSave})=>localStorage.setItem(key,JSON.stringify(royalSave)),{key,royalSave});
  await royalPage.goto(origin+"/reinado.html");
  await royalPage.getByRole("link",{name:/Continuar meu reinado/}).tap();
  const royalHome=royalPage.getByRole("dialog",{name:"Reinado",exact:true});
  await royalHome.getByRole("button",{name:"Ascensão",exact:true}).tap();
  await royalHome.getByText(/Reino especializado ·/).waitFor();
  await royalHome.getByText(/Reino de três cidades ·/).waitFor();
  await royalPage.screenshot({path:output+"/coroa-rotas-imperiais.png"});
  await royalHome.getByRole("button",{name:/Celebrar ascensão|Ver caminhos de ascensão/}).tap();
  const requirements=royalPage.getByRole("dialog",{name:"Ascensão",exact:true});
  await requirements.getByRole("heading",{name:"Reino especializado",exact:true}).waitFor();
  await requirements.getByRole("heading",{name:"Reino de três cidades",exact:true}).waitFor();
  await requirements.getByText("Rede mercantil",{exact:true}).tap();
  assert.ok(await requirements.getByText(/Ligue dois mercados secundários/).isVisible());
  assert.equal(await royalPage.evaluate(key=>JSON.parse(localStorage.getItem(key)).campaign.rank,key),"royal");
  console.log("PASS · caminhos imperiais visíveis na Coroa em tela horizontal compacta");
}finally{
  await browser.close();
}
