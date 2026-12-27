import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
const origin=process.argv[3]??"http://127.0.0.1:6206";
const phase=process.argv[2]??"depois";
const manualReturn=phase==="posicionamento";
const continuity=phase==="continuidade"||manualReturn;
const refined=phase==="lapidacao"||continuity;
const edition=phase==="edicao"||refined;
const artPreview=phase==="arte"||edition;
const output="reports/kw-ux-integrada/"+phase;
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const established=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try {
  const context=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  await context.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
  await context.addInitScript(({key,established})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(established));
  },{key,established});
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date(established.campaign.settledAt));
  await page.goto(origin+"/reinado.html"+(manualReturn?"":continuity?"?arte=continuidade":refined?"?arte=lapidacao":edition?"?arte=edicao":artPreview?"?arte=previa":"?arte=anterior"));
  await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const hub=page.getByRole("dialog",{name:"Reinado",exact:true});
  await hub.waitFor();
  assert.equal(await hub.getAttribute("data-art-preview"),artPreview?"true":null);
  assert.equal(await hub.getAttribute("data-art-edition"),edition?"true":null);
  assert.equal(await hub.getAttribute("data-refined"),refined?"true":null);
  assert.equal(await hub.getAttribute("data-continuity"),continuity?"true":null);
  const baseline=await read();
  const tab=name=>hub.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button",{name,exact:true});
  for(const [name,file] of [["Reinado","reinado"],["Cidades","cidades"],["Corte","corte"],["Economia","economia"],["Expedições","expedicoes"],["Ascensão","ascensao"]]){
    await tab(name).tap();
    await page.locator(".reign-home-content").evaluate(element=>element.scrollWidth<=element.clientWidth).then(value=>assert.ok(value,name));
    await page.locator(".reign-home-content img").evaluateAll(images=>Promise.all(images.map(image=>image.decode().catch(()=>{}))));
    await page.screenshot({path:output+"/"+file+".png"});
  }
  await hub.getByRole("button",{name:"Explorar meu reino"}).tap();
  await page.screenshot({path:output+"/mapa.png"});
  if(phase==="depois"||artPreview){
    assert.equal(await page.getByRole("button",{name:"Salas do reino"}).count(),0);
    assert.equal(await page.getByRole("navigation",{name:"Navegação da Coroa"}).count(),0);
    const mapHud=page.locator(".reign-header");
    for(const viewport of [{width:667,height:375},{width:568,height:320}]){
      await page.setViewportSize(viewport);
      assert.ok(await mapHud.evaluate(header=>{
        const stock=header.querySelector(".reign-stock").getBoundingClientRect();
        const controls=header.querySelector(".reign-view").getBoundingClientRect();
        return stock.right<=controls.left&&controls.right<=innerWidth;
      }),"Tesouro do mapa e ferramentas devem caber sem sobreposição");
    }
    await page.locator(".reign-home-trigger").tap();
    if(artPreview)for(const [label,file] of [["Cidades","cidades"],["Corte","corte"],["Economia","economia"],["Expedições","expedicoes"],["Ascensão","ascensao"]]){
      await tab(label).tap();
      const content=hub.locator(".reign-home-content");
      assert.ok(await content.evaluate(element=>element.scrollWidth<=element.clientWidth),label+" deve caber em 568 px");
      await content.locator("img").evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
      await page.screenshot({path:output+"/"+file+"-568.png"});
    }
    await tab("Corte").tap();
    if(artPreview)await hub.getByRole("button",{name:"Victor Caelmont",exact:true}).tap();
    await hub.getByRole("button",{name:"Ver perfil de Victor Caelmont"}).tap();
    const court=page.getByRole("region",{name:"Corte do império"});
    await court.getByRole("img",{name:"Victor Caelmont"}).waitFor();
    await page.screenshot({path:output+"/mandato-victor-568.png"});
    await court.getByRole("button",{name:"Gerir Ponte dos Freixos"}).tap();
    const city=hub.getByRole("listitem").filter({has:page.getByRole("button",{name:"Construir em Ponte dos Freixos",exact:true})});
    assert.equal(await city.locator("button[aria-expanded]").getAttribute("aria-expanded"),"true");
    await city.getByLabel("Produção por hora de Ponte dos Freixos").waitFor();
    await tab("Economia").tap();
    if(edition){
      const network=hub.getByRole("group",{name:"Escolher cidade da rede"});
      await network.getByRole("button",{name:/Campos do Oeste/}).tap();
      await hub.getByRole("button",{name:"Gerir Campos do Oeste"}).tap();
    }else await hub.getByRole("list",{name:"Produção das cidades"}).getByRole("button",{name:/Campos do Oeste/}).tap();
    const fields=hub.getByRole("listitem").filter({has:page.getByRole("button",{name:"Construir em Campos do Oeste",exact:true})});
    assert.equal(await fields.locator("button[aria-expanded]").getAttribute("aria-expanded"),"true");
    if(artPreview){
      const capture=async (name,region)=>{
        await region.waitFor();
        await region.locator("img").evaluateAll(images=>Promise.all(images.map(image=>image.decode().catch(()=>{}))));
        await page.screenshot({path:output+"/"+name+".png"});
      };
      await tab("Economia").tap();
      await hub.getByRole("button",{name:"Tesouro e reservas",exact:true}).tap();
      const treasury=page.getByRole("region",{name:"Tesouro do Reinado"});
      await capture("tesouro",treasury);
      await treasury.getByRole("button",{name:"Ajustar reserva",exact:true}).tap();
      await treasury.getByRole("button",{name:"Cancelar",exact:true}).tap();
      await treasury.getByRole("button",{name:"Fechar tesouro",exact:true}).tap();
      await hub.getByRole("button",{name:edition?"Conselho e comércio":"Propostas comerciais",exact:true}).tap();
      const council=page.getByRole("region",{name:"Conselho do império"});
      await capture("conselho",council);
      await council.getByRole("button",{name:"Fechar conselho",exact:true}).tap();
      await hub.getByRole("button",{name:"Diplomacia",exact:true}).tap();
      const embassy=page.getByRole("region",{name:"Diplomacia",exact:true});
      await capture("diplomacia",embassy);
      await embassy.getByRole("button",{name:"Fechar Diplomacia",exact:true}).tap();
      await tab("Expedições").tap();
      await hub.getByRole("button",{name:"Ver descoberta",exact:true}).tap();
      const book=page.getByRole("region",{name:"Livro do Reinado",exact:true});
      await capture("livro",book);
      await book.getByRole("button",{name:"Fechar livro",exact:true}).tap();
      await tab("Ascensão").tap();
      await hub.getByRole("button",{name:"Ver obras de legado",exact:true}).tap();
      const ascension=page.getByRole("dialog",{name:"Ascensão",exact:true});
      await capture("legado",ascension);
      await ascension.getByRole("button",{name:"Fechar Ascensão",exact:true}).tap();
    }
    if(artPreview){
      await tab("Expedições").tap();
      await hub.getByRole("button",{name:edition?/^Abadia dos Copistas/: "Abadia dos Copistas"}).tap();
      await page.getByRole("heading",{name:edition?/^Abadia dos Copistas/: "Abadia dos Copistas"}).waitFor();
      await page.getByRole("button",{name:"Fechar expedições",exact:true}).tap();
      await tab("Ascensão").tap();
      assert.equal(await hub.getByRole("list",{name:"Patamares do reino"}).locator('[aria-current="step"]').innerText(),"Imperial\nAtual");
      await tab("Cidades").tap();
    }
    await hub.getByRole("button",{name:"Construir em Ponte dos Freixos",exact:true}).tap();
    const catalogTitle=page.getByRole("heading",{name:"Construir em Ponte dos Freixos",exact:true});
    await catalogTitle.waitFor();
    if(edition){
      assert.ok(await catalogTitle.evaluate(title=>{
        const rect=title.getBoundingClientRect();
        return title.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
      }),"Título do catálogo deve ficar livre do HUD");
      const categories=page.getByRole("group",{name:"Finalidade da construção"});
      assert.ok(await categories.evaluate(element=>element.scrollWidth<=element.clientWidth),"Categorias devem caber em 568 px");
    }
    await page.screenshot({path:output+"/catalogo-568.png"});
    if(continuity){
      // A catalog opened from the directory closes back to that city, including on Escape.
      await page.getByRole("button",{name:"Voltar a Cidades",exact:true}).tap();
      assert.equal(await city.locator(".reign-home-city-name").getAttribute("aria-expanded"),"true");
      await tab("Economia").tap();
      await hub.getByRole("group",{name:"Escolher cidade da rede"}).getByRole("button",{name:/Campos do Oeste/}).tap();
      await hub.getByRole("button",{name:"Gerir Campos do Oeste"}).tap();
      await hub.getByRole("button",{name:"Construir em Campos do Oeste",exact:true}).tap();
      await page.getByRole("heading",{name:"Construir em Campos do Oeste",exact:true}).waitFor();
      const catalog=page.getByRole("region",{name:"Catálogo",exact:true});
      await catalog.getByRole("button",{name:/^Casa rural/}).tap();
      await page.getByRole("dialog",{name:"Construir Casa rural",exact:true}).waitFor();
      await page.keyboard.press("Escape");
      await catalog.waitFor();
      if(manualReturn){
        await catalog.getByRole("button",{name:/^Casa rural/}).tap();
        await page.getByRole("button",{name:"Posicionar manualmente",exact:true}).tap();
        const placement=page.getByRole("region",{name:"Posicionamento",exact:true});
        await placement.getByText("Escolha um lote em Campos do Oeste",{exact:true}).waitFor();
        const back=placement.getByRole("button",{name:"Voltar ao catálogo",exact:true});
        await back.waitFor();
        await placement.getByRole("button",{name:"Encaixe fino",exact:true}).waitFor();
        assert.equal(await page.getByRole("navigation",{name:"Ferramentas de construção"}).count(),0);
        assert.ok(await placement.locator(".reign-placement-copy strong").evaluate(title=>
          title.getBoundingClientRect().height<=2*parseFloat(getComputedStyle(title).lineHeight)+1
        ),"Nome e custo da obra devem caber em até duas linhas");
        await page.screenshot({path:output+"/voltar-catalogo-568.png"});
        for(const [x,y] of [135,160,185,210].flatMap(y=>[255,285,315,345].map(x=>[x,y]))){
          if(!await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches("canvas[data-map25d]"),{x,y}))continue;
          await page.touchscreen.tap(x,y);
          if(await placement.getByRole("button",{name:"Cancelar posicionamento"}).isVisible())break;
        }
        await placement.getByRole("button",{name:"Cancelar posicionamento"}).tap();
        await back.tap();
        await page.getByRole("heading",{name:"Construir em Campos do Oeste",exact:true}).waitFor();
        const directoryBack=catalog.getByRole("button",{name:"Voltar a Cidades",exact:true});
        assert.ok(await directoryBack.evaluate(element=>element===document.activeElement),"O foco deve voltar ao catálogo");
        assert.deepEqual(await read(),baseline,"Cancelar a prévia manual deve preservar a cidade, o saldo e as peças");
      }
      await page.keyboard.press("Escape");
      assert.equal(await fields.locator(".reign-home-city-name").getAttribute("aria-expanded"),"true");
      await page.screenshot({path:output+"/retorno-cidade-568.png"});
      await hub.getByRole("button",{name:"Voltar à Economia",exact:true}).tap();
      await hub.getByRole("button",{name:"Gerir Campos do Oeste",exact:true}).waitFor();
      console.log(manualReturn?
        "PASS · Economia → cidade → catálogo → prévia manual cancelada → mesmo catálogo e mesma produção":
        "PASS · Economia → cidade → catálogo → escolha cancelada → mesma cidade → mesma produção");
    }
    assert.deepEqual(await read(),baseline,"Navegar, consultar e abrir o catálogo não altera o reinado");
    console.log("PASS · seis áreas, HUD em 667 e 568 px, governador → produção → catálogo e save intacto");
  }
  assert.deepEqual(errors,[]);
  if(edition){
    const supplyContext=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
    const deficit=structuredClone(established);
    // Remove one farm from the disposable fixture so the existing campaign calculates food transfers.
    deficit.pieces=deficit.pieces.filter(piece=>!(piece.kind==="crop"&&piece.x===71&&piece.y===6));
    await supplyContext.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
    await supplyContext.addInitScript(({key,deficit})=>localStorage.setItem(key,JSON.stringify(deficit)),{key,deficit});
    const supply=await supplyContext.newPage();
    await supply.clock.setFixedTime(new Date(deficit.campaign.settledAt));
    await supply.goto(origin+"/reinado.html");
    await supply.getByRole("link",{name:/Continuar meu reinado/}).tap();
    await supply.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button",{name:"Economia",exact:true}).tap();
    await supply.getByRole("group",{name:"Escolher cidade da rede"}).getByRole("button",{name:/Ponte dos Freixos/}).tap();
    const transfers=supply.getByRole("list",{name:"Transferências de alimentos"});
    const provider=transfers.getByRole("button",{name:/Recebe de Campos do Oeste/});
    await provider.waitFor();
    await supply.screenshot({path:output+"/economia-transferencias.png"});
    await provider.tap();
    await supply.getByRole("button",{name:"Gerir Campos do Oeste"}).waitFor();
    await transfers.getByRole("button",{name:/Envia a Ponte dos Freixos/}).waitFor();
    console.log("PASS · a rede mostra a transferência em ambos os sentidos de navegação");
    await supplyContext.close();
  }
  if(artPreview){
    const fresh=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true});
    await fresh.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
    await fresh.goto(origin+"/reinado.html"+(manualReturn?"":continuity?"?arte=continuidade":refined?"?arte=lapidacao":edition?"?arte=edicao":"?arte=previa"));
    await fresh.getByRole("link",{name:/Começar um reinado/}).tap();
    await fresh.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button",{name:"Ascensão",exact:true}).tap();
    const ranks=fresh.getByRole("list",{name:"Patamares do reino"});
    await ranks.locator('[aria-current="step"]').getByText("Rústico",{exact:true}).waitFor();
    await ranks.locator("[data-next]").getByText("Próspero",{exact:true}).waitFor();
    await ranks.locator("img").evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
    await fresh.screenshot({path:output+"/ascensao-rustico-568.png"});
  }
} finally {await browser.close();}
