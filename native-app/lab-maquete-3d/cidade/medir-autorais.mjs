import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const [base = "http://127.0.0.1:5232", output = "reports", experiment = "comparar"] = process.argv.slice(2);
const errors = [];
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"] });
const result = {};
const viewport = { width: 1280, height: 800 };
const round = x => Math.round(x * 10) / 10;
await mkdir(output, { recursive: true });

const scaling = experiment === "escala" || experiment === "escala-camadas";
const landscapeTest = experiment === "escala-camadas";
const isolating = landscapeTest || experiment.startsWith("isolar");
const optimizing = experiment === "otimizar";
const realmCities = [100, 300, 500].map(count => ["reino-" + count, "reino-" + count + "-medir.html", count]);
const cities = landscapeTest ? [realmCities.at(-1)] : scaling ? realmCities : optimizing ? [["bairro", "bairro-medir.html", 65], ["otimizado", "bairro-otimizado-medir.html", 65]] : isolating ? [["bairro", "bairro-medir.html", 65]]
  : [["cidade", "medir.html", 42], ["bairro", "bairro-medir.html", 65]];
const modes = landscapeTest ? ["integral","sem_floresta","sem_chao","sem_contato","integral"] : experiment === "isolar-ritmo" ? ["integral", "piso_continuo", "continuo"] : isolating ? [
  "integral", "sem_casas", "sem_floresta", "sem_chao", "sem_agua",
  "sem_contato", "material_plano", "lod_fixo", "sem_regioes", "sem_interface",
  "piso_motor", "piso_continuo", "continuo", "integral",
] : ["integral", "integral", "integral"];
try {
  for (const [name, path, minimum] of cities) {
    const page = await browser.newPage({viewport});
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
    await page.addInitScript(isolate => {
      window.remansoFrameProbe = {
        timestamps: null,
        mode: "integral",
        isolate,
        drawn() { this.timestamps?.push(performance.now()); },
      };
    }, isolating);
    await page.goto(new URL(path, base).href);
    const metrics = () => page.evaluate(() => JSON.parse(window.remansoCityMetrics));
    const selectCamera = async name => page.mouse.click(...(await metrics()).camera_buttons[name]);
    await page.waitForFunction(() => {
      const sample = JSON.parse(window.remansoCityMetrics || "{}");
      return sample.complete_ms > 0 && !document.querySelector("#status");
    }, null, { timeout: 90000 });
    if (!scaling) await page.mouse.click(1222, 40);
    await page.waitForFunction(zoom => {
      const sample = JSON.parse(window.remansoCityMetrics);
      return sample.zoom === zoom && sample.pending === 0;
    }, scaling ? 18.5 : 23, {timeout: 5000});
    const initial = await metrics();
    assert.ok(initial.total_buildings >= minimum);
    if (scaling) {
      assert.equal(initial.total_buildings, minimum);
    }
    if (scaling && !landscapeTest) {
      await page.screenshot({path: output + "/remanso-" + name + "-largo.png"});
    }
    if (name === "bairro" || name === "otimizado") {
      assert.ok(initial.blue_houses_by_lod[1] >= 20);
      assert.ok(initial.inns_by_lod[1] > 0);
      await page.screenshot({path: output + (optimizing ? "/remanso-" + name + "-medio.png" : "/remanso-bairro-autoral.png")});
    }
    result[name] = {total: initial.total_buildings, initial, passes: []};
    for (const mode of modes) {
      if (scaling) await selectCamera("realm");
      else await page.mouse.click(1222, 40);
      await page.evaluate(value => { window.remansoFrameProbe.mode = value; }, mode);
      await page.waitForFunction(value => {
        const sample = JSON.parse(window.remansoCityMetrics);
        return sample.modo === value && sample.pending === 0;
      }, mode);
      const before = await metrics();
      if (isolating && mode === "piso_motor") {
        await page.screenshot({path: output + "/remanso-piso-motor.png"});
      }
      await page.evaluate(() => {
        window.remansoFrameProbe.timestamps = [];
        window.remansoCapture = {frames: [], samples: [], active: true};
        function frame(time) {
          const capture = window.remansoCapture;
          if (!capture.active) return;
          if (capture.previous !== undefined) capture.frames.push(time - capture.previous);
          if (capture.frames.length % 7 === 0) capture.samples.push(JSON.parse(window.remansoCityMetrics));
          capture.previous = time;
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      await page.mouse.move(640, 410);
      await page.mouse.down({button:"middle"});
      const start = Date.now();
      while (Date.now() - start < 4800) {
        const progress = (Date.now() - start) / 4800;
        await page.mouse.move(640 + 360 * Math.sin(progress * Math.PI * 4), 410 + 95 * Math.sin(progress * Math.PI * 2));
        await new Promise(resolve => setTimeout(resolve, 19));
      }
      await page.mouse.up({button:"middle"});
      const {frames, samples, drawnFrames} = await page.evaluate(() => {
        window.remansoCapture.active = false;
        const drawnFrames = window.remansoFrameProbe.timestamps;
        window.remansoFrameProbe.timestamps = null;
        return { ...window.remansoCapture, drawnFrames };
      });
      const drawIntervals = drawnFrames.slice(1).map((time, index) => time - drawnFrames[index]);
      if (mode !== "piso_motor") {
        assert.ok(drawIntervals.length > 10, "O Godot deve reportar quadros em " + mode);
      }
      const orderedDraws = [...drawIntervals].sort((a,b) => a-b);
      const camera = samples.map(sample => sample.region_camera_x);
      const movement = Math.max(...camera) - Math.min(...camera);
      assert.ok(movement > 4, "A camera deve atravessar o bairro durante a medicao.");
      const after = await metrics();
      const telemetry = samples.slice(Math.floor(samples.length / 4));
      const drawCalls = telemetry.map(s => s.draw_calls).sort((a, b) => a - b);
      const primitives = telemetry.map(s => s.primitives).sort((a, b) => a - b);
      result[name].passes.push({
        mode,
        regionCpuMs: round((after.region_cpu_us - before.region_cpu_us) / 1000),
        regionUpdates: after.region_cpu_calls - before.region_cpu_calls,
        drawnFps: drawIntervals.length ? round(1000 * drawIntervals.length / (drawnFrames.at(-1) - drawnFrames[0])) : 0,
        drawnP95Ms: orderedDraws.length ? round(orderedDraws[Math.ceil(orderedDraws.length * .95) - 1]) : null,
        browserCallbacks: frames.length,
        drawnFrames: drawnFrames.length,
        movement: round(movement),
        primitivesMedian: primitives[Math.floor(primitives.length / 2)],
        drawCallsMedian: drawCalls[Math.floor(drawCalls.length / 2)],
        primitivesPeak: primitives.at(-1),
        drawCallsPeak: drawCalls.at(-1),
      });
    }
    if (name === "cidade") {
      await page.mouse.click(1144, 40);
      await page.waitForFunction(() => JSON.parse(window.remansoCityMetrics).zoom === 9.4);
      await page.screenshot({path: output + "/remanso-estalagem-autoral.png"});
    }
    if (optimizing || (scaling && !landscapeTest)) {
      // Sample after the 150 ms interaction window and regional work have settled.
      result[name].idle = await page.evaluate(async () => {
        await new Promise(resolve => setTimeout(resolve, 550));
        window.remansoFrameProbe.timestamps = [];
        await new Promise(resolve => setTimeout(resolve, 2000));
        const frames = window.remansoFrameProbe.timestamps.length;
        window.remansoFrameProbe.timestamps = null;
        return { frames, ms: 2000 };
      });
      if (scaling) await selectCamera("vale");
      else await page.mouse.click(765, 40);
      await page.waitForFunction(zoom => {
        const state = JSON.parse(window.remansoCityMetrics);
        return state.zoom === zoom && state.pending === 0;
      }, scaling ? 74 : 46);
      const overview = await metrics();
      assert.equal(overview.optimized, scaling || name === "otimizado");
      result[name].overview = overview;
      await page.screenshot({path: output + "/remanso-" + name + "-vale.png"});
      if (scaling) {
        await page.evaluate(() => { window.remansoFrameProbe.timestamps = []; });
        const before = await metrics();
        await page.mouse.move(640, 410);
        await page.mouse.down({button: "middle"});
        const started = Date.now();
        let leftmost = before.region_camera_x;
        let rightmost = leftmost;
        while (Date.now() - started < 3200) {
          const elapsed = Date.now() - started;
          await page.mouse.move(640 + 135 * Math.sin(elapsed / 510), 410 + 46 * Math.sin(elapsed / 630));
          const state = await metrics();
          leftmost = Math.min(leftmost, state.region_camera_x);
          rightmost = Math.max(rightmost, state.region_camera_x);
          await new Promise(resolve => setTimeout(resolve, 24));
        }
        await page.mouse.up({button: "middle"});
        const draws = await page.evaluate(() => {
          const frames = window.remansoFrameProbe.timestamps;
          window.remansoFrameProbe.timestamps = null;
          return frames;
        });
        const intervals = draws.slice(1).map((timestamp, i) => timestamp - draws[i]).sort((a,b) => a-b);
        assert.ok(intervals.length > 10 && rightmost - leftmost > 4);
        result[name].overviewPass = {frames: draws.length, fps: round(1000 * intervals.length / (draws.at(-1) - draws[0])),
          p95Ms: round(intervals[Math.ceil(intervals.length * .95)-1]), movement: round(rightmost-leftmost)};
      }
    }
    if (!result.adapter) {
      result.adapter = await page.evaluate(() => {
        const gl = document.createElement("canvas").getContext("webgl2");
        const ext = gl?.getExtension("WEBGL_debug_renderer_info");
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
      });
    }
    if (scaling) {
      result[name].startup = await page.evaluate(() => {
        const marks = Object.fromEntries(performance.getEntriesByType("mark").map(mark => [mark.name, mark.startTime]));
        return { firstDrawMs: Math.round(marks.remanso_first_draw), visibleMs: Math.round(marks.remanso_visible),
          engineStartMs: Math.round(marks.remanso_engine_started), completeMs: Math.round(marks.remanso_complete) };
      });
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(output + (landscapeTest ? "/remanso-escala-camadas.json" : scaling ? "/remanso-escala.json" : experiment === "isolar-ritmo" ? "/remanso-ritmo.json" : isolating ? "/remanso-camadas.json" : optimizing ? "/remanso-otimizacao.json" : "/remanso-autorais-perfil.json"), JSON.stringify({ ...result, viewport, errors }, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
