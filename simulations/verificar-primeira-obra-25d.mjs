import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const root=process.argv[2]??'http://127.0.0.1:6197';
const saveOutput=process.argv.find(arg=>arg.startsWith('--salvar='))?.slice(9);
const browser=await chromium.launch({channel:'chromium'});
const key='kw:vale-campanha-25d:v1:novo';
try{
  for(const [width,height] of [[667,375],[915,412]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const startTime=new Date();
    await page.clock.setFixedTime(startTime);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(this.globalAlpha===.66&&this.canvas.matches('canvas[data-map25d]')&&image instanceof HTMLImageElement&&image.src.includes('house-'))
          window.firstHouseGhost=true;
        return draw.call(this,image,...args);
      };
    });
    const button=name=>page.getByRole('button',{name,exact:true});
    const showMap=()=>page.locator('.valley-opening').waitFor({state:'hidden'});
    const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    await page.goto(root+'/campanha-25d.html?playtest=novo&perfil=1');
    await showMap();
    const before=await save();
    await button('Construir uma casa').tap();
    assert.ok(await button('Posicionar').isDisabled());
    assert.equal(await page.getByRole('region',{name:'Catálogo'}).count(),0);
    await page.reload();
    await showMap();
    await button('Construir uma casa').tap();
    const target=await page.evaluate(async state=>{
      const {withValleyGeography,project,focus}=await import('/prototype/valley.ts');
      const {territoryError}=await import('/prototype/cities.ts');
      const {campaignPlaces}=await import('/prototype/foundation.ts');
      return withValleyGeography(state.valleySeed,()=>{
        const places=campaignPlaces([]);
        const view=focus(places[0].center,.48);
        window.__valeRenderAudit.camera(view);
        for(let y=11.25;y<24;y++)for(let x=10.25;x<25;x++){
          const piece={x,y,kind:'house',facing:0};
          if(territoryError(piece,state.pieces,places))continue;
          const p=project(x+.5,y+.5);
          const at={x:innerWidth/2+(p.x-view.x)*view.zoom,y:innerHeight/2+(p.y-view.y)*view.zoom};
          if(document.elementFromPoint(at.x,at.y)?.matches('canvas[data-map25d]'))return {piece,at};
        }
      });
    },before);
    assert.ok(target);
    await page.touchscreen.tap(target.at.x,target.at.y);
    const placement=page.getByRole('region',{name:'Posicionamento'});
    const status=await placement.getByRole('status').innerText();
    assert.match(status,/Lote em Capital/,JSON.stringify({width,target,status}));
    await button('Girar prévia').tap();
    await page.waitForFunction(()=>window.firstHouseGhost===true);
    const bounds=await placement.boundingBox();
    assert.ok(bounds&&bounds.height<=82&&bounds.width<width*.67,JSON.stringify(bounds));
    const confirm=await button('Posicionar').boundingBox();
    assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width&&confirm&&confirm.x+confirm.width<=bounds.x+bounds.width,
      JSON.stringify({width,bounds,confirm}));
    const realmName=await page.locator('.reign-brand strong').evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth}));
    assert.equal(realmName.client,realmName.scroll);
    await page.screenshot({path:`reports/kw-25d-primeira-obra-${width}.png`});
    await button('Posicionar').tap();
    await page.waitForFunction(({key,piece})=>JSON.parse(localStorage.getItem(key)).pieces.some(p=>p.x===piece.x&&p.y===piece.y&&p.kind===piece.kind),{key,piece:target.piece});
    const after=await save();
    assert.equal(after.pieces.length,before.pieces.length+1);
    if(saveOutput&&width===667)await writeFile(saveOutput,JSON.stringify(after));
    assert.equal(after.pieces.at(-1).facing,1);
    assert.ok(after.campaign.stock.materials<before.campaign.stock.materials);
    assert.ok(await button('Posicionar').isDisabled());
    await button('Sair').tap();
    await button('Ver como a Capital cresceu').waitFor();
    await page.reload();
    await showMap();
    await button('Ver como a Capital cresceu').tap();
    await page.getByRole('button',{name:'Governo da cidade',exact:true}).waitFor();
    const [city,build]=await Promise.all([
      page.getByRole('region',{name:'Cidade selecionada'}).boundingBox(),
      button('Construir na cidade').boundingBox(),
    ]);
    assert.ok(city&&build&&city.y>=53&&city.x+city.width<=width&&build.x+build.width<=city.x+city.width,
      JSON.stringify({width,city,build}));
    await page.screenshot({path:`reports/kw-25d-primeira-capital-${width}.png`});
    await page.reload();
    await showMap();
    assert.equal(await page.getByRole('region',{name:'Primeiros passos'}).count(),0);
    await button('Contemplar').tap();
    assert.equal(await page.locator('.reign-header').count(),0);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.reign-contemplation-return')).opacity==='0');
    await page.screenshot({path:`reports/kw-25d-contemplar-${width}.png`});
    await page.touchscreen.tap(width*.5,height*.5);
    await button('Contemplar').waitFor();
    if(width===667){
      await button('Construir').tap();
      await page.getByRole('region',{name:'Catálogo'}).getByRole('button',{name:/^Casa rural/}).tap();
      const previous=await save();
      const route=await page.evaluate(async state=>{
        const {withValleyGeography,project,focus}=await import('/prototype/valley.ts');
        const {territoryError}=await import('/prototype/cities.ts');
        const {campaignPlaces}=await import('/prototype/foundation.ts');
        return withValleyGeography(state.valleySeed,()=>{
          const places=campaignPlaces([]);
          const view=focus(places[0].center,.58);
          window.__valeRenderAudit.camera(view);
          for(let y=11.25;y<21;y++)for(let x=10.25;x<22;x++){
            const pair=[x,x+1.5].map(x=>({x,y,kind:'house',facing:0}));
            if(pair.some(piece=>territoryError(piece,state.pieces,places)))continue;
            const points=pair.map(({x,y})=>{
              const at=project(x+.5,y+.5);
              return {x:innerWidth/2+(at.x-view.x)*view.zoom,y:innerHeight/2+(at.y-view.y)*view.zoom,id:1};
            });
            if(points.every(({x,y})=>y>64&&y<215&&document.elementFromPoint(x,y)?.matches('canvas[data-map25d]')))return points;
          }
        });
      },previous);
      assert.ok(route);
      const [start,end]=route;
      await page.touchscreen.tap(start.x,start.y);
      await button('Posicionar').waitFor();
      const cdp=await page.context().newCDPSession(page);
      const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      async function drag(finish) {
        await touch('touchStart',[start]);
        for(const t of [.33,.66,1])await touch('touchMove',[{x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,id:1}]);
        await touch(finish,[]);
      }
      await drag('touchCancel');
      assert.equal((await save()).pieces.length,previous.pieces.length);
      await drag('touchEnd');
      await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).pieces.length===count+1,
        {key,count:previous.pieces.length});
      const placed=await save();
      assert.equal(previous.campaign.stock.materials-placed.campaign.stock.materials,12);
      await button('Desfazer').tap();
      await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).pieces.length===count,
        {key,count:previous.pieces.length});
      assert.equal((await save()).campaign.stock.materials,previous.campaign.stock.materials);
      await page.clock.setFixedTime(new Date(startTime.getTime()+24*60*60*1000));
      await page.reload();
      await showMap();
      await page.getByRole('button',{name:/^(Reino|Salas do reino)$/}).tap();
      await page.getByLabel('Atalhos do reino').getByRole('button',{name:'Conselho',exact:true}).tap();
      const council=page.getByRole('region',{name:'Conselho do império'});
      await council.getByRole('heading',{name:/Desde a última visita · 24 h/}).waitFor();
      await page.screenshot({path:'reports/kw-25d-conselho-retorno.png'});
      await council.getByRole('button',{name:/^Visitar Capital/}).tap();
      await page.getByRole('region',{name:'Cidade selecionada'}).getByRole('heading',{name:'Capital',exact:true}).waitFor();
      await page.evaluate(key=>{
        const save=JSON.parse(localStorage.getItem(key));
        save.campaign.residents.capital.satisfaction=62;
        localStorage.setItem(key,JSON.stringify(save));
      },key);
      await page.reload();
      await showMap();
      await page.getByRole('button',{name:/^(Reino|Salas do reino)$/}).tap();
      await page.getByLabel('Atalhos do reino').getByRole('button',{name:'Conselho',exact:true}).tap();
      await council.getByRole('button',{name:'Ascensão',exact:true}).tap();
      const ascent=page.getByRole('dialog',{name:'Ascensão'});
      await ascent.getByText('Onde melhorar',{exact:true}).tap();
      await ascent.getByRole('button',{name:/Capital.*62% de 70%/}).scrollIntoViewIfNeeded();
      await page.screenshot({path:'reports/kw-25d-ascensao-onde-melhorar.png'});
      await ascent.getByRole('button',{name:/Capital.*62% de 70%/}).tap();
      await ascent.waitFor({state:'hidden'});
      await page.getByRole('region',{name:'Cidade selecionada'}).getByRole('heading',{name:'Capital',exact:true}).waitFor();
    }
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(JSON.stringify({width,height,house:true,rotation:true,city:true,reload:true}));
  }
  const lobby=await browser.newPage({viewport:{width:844,height:390}});
  await lobby.goto(root+'/playtest.html');
  assert.equal(await lobby.locator('[data-reinado]').count(),3);
  await lobby.screenshot({path:'reports/kw-25d-escolha-reinado.png'});
  await lobby.getByRole('link',{name:/Novo reinado/}).click();
  await lobby.waitForURL(url=>url.pathname.endsWith('/campanha-25d.html')&&url.searchParams.get('playtest')==='novo');
  await lobby.goto(root+'/reinado.html');
  const entry=lobby.getByRole('navigation',{name:'Modalidades de jogo'});
  await entry.waitFor();
  assert.equal(await entry.getByRole('link').count(),2);
  assert.equal(await lobby.getByRole('link',{name:/Nobre|Imperial|playtest/i}).count(),0);
  await lobby.screenshot({path:'reports/kw-25d-entrada-do-jogador.png'});
  await entry.getByRole('link',{name:'Vale privado'}).click();
  await lobby.getByRole('link',{name:'Voltar à entrada'}).click();
  await lobby.waitForURL(url=>url.pathname.endsWith('/reinado.html'));
  await entry.getByRole('link',{name:/Começar um reinado/}).click();
  await lobby.waitForURL(url=>url.searchParams.get('vale')==='ampliado'&&!url.searchParams.has('playtest'));
  await lobby.locator('.valley-opening').waitFor({state:'hidden'});
  await lobby.getByRole('link',{name:'Vales compartilhados',exact:true}).click();
  await lobby.getByRole('heading',{name:'Vale Compartilhado',exact:true}).waitFor();
  await lobby.getByText(/Conexão do Vale está indisponível|Entrar no Vale|Seus mundos/i).first().waitFor();
  await lobby.screenshot({path:'reports/kw-25d-entrada-vale-compartilhado.png'});
  const invite=lobby.getByRole('button',{name:'Tenho um convite'});
  if(await invite.isVisible()){
    assert.equal(await lobby.getByRole('textbox',{name:'E-mail'}).count(),0);
    await invite.click();
    await lobby.getByRole('textbox',{name:'E-mail'}).waitFor();
    await lobby.getByRole('button',{name:'Voltar ao portão'}).click();
    await invite.waitFor();
  }
  await lobby.getByRole('link',{name:'Voltar ao meu reinado'}).click();
  await lobby.waitForURL(url=>url.pathname.endsWith('/campanha-25d.html')&&url.searchParams.get('vale')==='ampliado');
  await lobby.goto(root+'/reinado.html');
  await entry.getByRole('link',{name:/Continuar meu reinado/}).waitFor();
  console.log('PASS · entrada do Vale compartilhado e retorno ao save ampliado');
}finally{await browser.close();}
