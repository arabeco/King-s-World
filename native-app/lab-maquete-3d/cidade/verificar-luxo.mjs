import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const origin = process.argv[2] || "http://127.0.0.1:5234";
const browser = await chromium.launch({ channel:"chromium",
  args:["--use-angle=d3d11","--ignore-gpu-blocklist","--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", item => {if(item.type()==="error") errors.push(item.text());});
  const connected = await page.goto(origin + "/medir.html");
  assert.equal(connected.status(),200);
  const state = () => page.evaluate(() => JSON.parse(window.remansoCityMetrics));
  await page.waitForFunction(() => {
    const current = JSON.parse(window.remansoCityMetrics || "{}");
    return current.tier === 0 && current.complete_ms > 0 && !document.querySelector("#status");
  },null,{timeout:110000});
  const baseline = await state();
  const tiers=[];
  const names=["rustico","prospero","nobre","real","imperial"];
  for(let stage=0;stage<5;stage++) {
    if(stage>0) {
      await page.mouse.click(...baseline.tier_buttons[stage]);
      await page.waitForFunction(rank => JSON.parse(window.remansoCityMetrics).tier === rank,stage,{timeout:7000});
    }
    await page.waitForTimeout(300);
    const current=await state();
    assert.equal(current.plot_count, baseline.plot_count);
    assert.equal(current.zoom, baseline.zoom);
    assert.equal(current.region_camera_x, baseline.region_camera_x);
    tiers.push({stage, count:current.plot_count, drawCalls:current.draw_calls, primitives:current.primitives});
    await page.screenshot({path:"reports/remanso-luxo-"+names[stage]+".png"});
  }
  await page.mouse.click(...baseline.tier_buttons[0]);
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).tier === 0);
  let selected;
  for (const point of [[879, 470], [432, 423], [836, 562], [463, 560]]) {
    await page.mouse.click(...point);
    await page.waitForTimeout(330);
    const current = await state();
    if (current.selected_footprint) {
      selected = current;
      break;
    }
  }
  assert.ok(selected?.selected_footprint, "Uma peça em terreno editável deve ser selecionável.");
  const [pickX, pickY] = selected.piece_luxury_button;
  await page.mouse.click(pickX, pickY);
  await page.waitForTimeout(250);
  await page.mouse.click(pickX, 782);
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).selected_luxury === 4, null, {timeout:7000});
  const mixed=await state();
  assert.equal(mixed.plot_count, baseline.plot_count);
  assert.equal(mixed.tier, 0);
  assert.equal(mixed.individual_luxuries, 1);
  assert.equal(mixed.selected_footprint, selected.selected_footprint);
  await page.screenshot({path:"reports/remanso-luxo-misto.png"});
  await page.keyboard.press("Control+z");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).individual_luxuries === 0);
  await page.mouse.click(...baseline.tier_buttons[4]);
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).tier === 4);
  await page.mouse.click(...baseline.palace_button);
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).zoom === 14.75);
  await page.waitForTimeout(350);
  const full = await state();
  assert.equal(full.imperial_full_material, true);
  await page.screenshot({path:"reports/kw-imperial-portal-depois.png"});
  await page.keyboard.press("m");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_full_material === false);
  await page.waitForTimeout(350);
  const simple=await state();
  assert.equal(full.primitives, simple.primitives);
  assert.equal(full.zoom,simple.zoom);
  await page.screenshot({path:"reports/kw-imperial-portal-antes.png"});
  const material={fullPrimitives:full.primitives,simplePrimitives:simple.primitives,zoom:full.zoom};
  await page.keyboard.press("v");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).zoom === 7.6);
  await page.waitForTimeout(450);
  const villaAtlas = await state();
  await page.screenshot({path:"reports/kw-villa-imperial-antes.png"});
  await page.keyboard.press("m");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_full_material === true);
  await page.waitForTimeout(450);
  const villaFinish = await state();
  assert.equal(villaFinish.primitives, villaAtlas.primitives);
  assert.equal(villaFinish.zoom, villaAtlas.zoom);
  await page.screenshot({path:"reports/kw-villa-imperial-depois.png"});
  material.villa = {finishPrimitives:villaFinish.primitives, atlasPrimitives:villaAtlas.primitives};
  await page.keyboard.press("n");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_villa_trial === true);
  await page.waitForTimeout(450);
  const villaTrial = await state();
  assert.equal(villaTrial.zoom, villaFinish.zoom);
  assert.equal(villaTrial.plot_count, villaFinish.plot_count);
  assert.ok(villaTrial.primitives > villaFinish.primitives, "A malha da prova deve aparecer no enquadramento.");
  material.productionTrial = {original:villaFinish.primitives, trial:villaTrial.primitives};
  await page.screenshot({path:"reports/kw-residencia-imperial-jogo.png"});
  await page.keyboard.press("t");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_villa_generated === true);
  await page.waitForTimeout(450);
  const generated = await state();
  assert.equal(generated.primitives, villaTrial.primitives);
  assert.equal(generated.draw_calls, villaTrial.draw_calls);
  assert.equal(generated.zoom, villaTrial.zoom);
  assert.equal(generated.region_camera_x, villaTrial.region_camera_x);
  await page.screenshot({path:"reports/kw-residencia-imperial-atlas-gerado-jogo.png"});
  material.generatedAtlas = {primitives:generated.primitives, drawCalls:generated.draw_calls};
  await page.keyboard.press("b");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_villa_bay === true);
  await page.waitForTimeout(450);
  const bay = await state();
  assert.equal(bay.zoom, generated.zoom);
  assert.equal(bay.plot_count, generated.plot_count);
  assert.equal(bay.draw_calls, generated.draw_calls);
  assert.ok(bay.primitives < generated.primitives);
  await page.screenshot({path:"reports/kw-residencia-imperial-corpo-avancado-jogo.png"});
  material.projectedBay = {primitives:bay.primitives, drawCalls:bay.draw_calls};
  await page.keyboard.press("b");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_villa_bay === false);
  await page.keyboard.press("t");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_villa_generated === false);
  await page.keyboard.press("n");
  await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).imperial_villa_trial === false);
  const timing=await page.evaluate(()=>Object.fromEntries(performance.getEntriesByType("mark")
    .filter(mark=>mark.name.startsWith("remanso_")).map(mark=>[mark.name,Math.round(mark.startTime)])));
  assert.deepEqual(errors,[]);
  await writeFile("reports/remanso-luxo-web.json",JSON.stringify({tiers,mixed:{tier:mixed.tier,selected:mixed.selected_luxury,count:mixed.individual_luxuries},material,timing,errors},null,2));
  console.log(JSON.stringify({tiers,timing}));
} finally {
  await browser.close();
}
