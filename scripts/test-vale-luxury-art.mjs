import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = process.argv[2] ?? "http://127.0.0.1:5181";
const output = process.argv[3];
const browser = await chromium.launch({channel: "chromium"});
const page = await browser.newPage({viewport: {width: 1440, height: 850}, reducedMotion: "reduce"});
const faults = [];
page.on("pageerror", error => faults.push(error.message));
const showcase = origin + "/imperio.html?mostra=vale-vivo";

async function capture(label, filename) {
  if (label) await page.getByRole("button", {name: label, exact: true}).click();
  await page.getByRole("button", {name: "Contemplar", exact: true}).click();
  await page.waitForTimeout(900);
  await page.screenshot({path: join(output, filename + ".png"), style: ".valley-top {visibility: hidden}"});
  await page.getByRole("button", {name: "Mostrar interface", exact: true}).click();
}

try {
  await page.goto(showcase);
  await page.getByRole("heading", {name: "Vale Vivo", exact: true}).waitFor();
  const result = await page.evaluate(async () => {
    const [{buildingFamilies, buildingRule}, {loadArt, pieceArtKey}, {luxuryLevels, placementError}, {cities, cityAt},
      {territoryStudyLayout}, {roadAnchors, roadError}] = await Promise.all(
      ["buildingCatalog", "landscape", "valley", "cities", "showcase", "territorialRoads"]
        .map(module => import("/prototype/" + module + ".ts")),
    );
    const art = await loadArt();
    const rows = buildingFamilies.map(({variants}) => variants.map(kind => {
      const appearances = Object.keys(luxuryLevels).map(luxury => {
        const front = pieceArtKey({kind, luxury, x: 0, y: 0, facing: 0}, art);
        const turn = pieceArtKey({kind, luxury, x: 0, y: 0, facing: 1}, art);
        return {luxury, front, turn, loadable: Boolean(art[front] && art[turn])};
      });
      return {kind, appearances, distinct: new Set(appearances.map(item => item.front)).size};
    }));
    const {pieces, roads} = territoryStudyLayout(true);
    const anchors = roadAnchors(pieces, cities);
    return {
      rows,
      pieces: pieces.length,
      counts: cities.map(city => ({
        name: city.name, buildings: pieces.filter(piece => cityAt(piece, cities)?.id === city.id && buildingRule(piece.kind)).length,
      })),
      invalidLots: pieces.filter((piece, index) => placementError(piece, pieces.slice(0, index))).map(piece => piece.kind),
      invalidRoads: roads.filter(route => roadError(route, pieces, anchors, cities)).map(route => route.id),
    };
  });
  const variants = result.rows.flat();
  const missing = variants.filter(row => row.distinct < 5 || row.appearances.some(appearance => !appearance.loadable));
  const rear = variants.flatMap(row => row.appearances.filter(appearance => appearance.turn.endsWith("-rear")));
  console.log(JSON.stringify({families: result.rows.length, variants: variants.length, dedicatedRearViews: rear.length,
    incomplete: missing.map(row => [row.kind, row.distinct]), pieces: result.pieces, counts: result.counts,
    invalidLots: result.invalidLots, invalidRoads: result.invalidRoads}));
  assert.equal(result.rows.length, 30);
  assert.deepEqual(result.invalidLots, []);
  assert.deepEqual(result.invalidRoads, []);

  if (output) {
    await mkdir(output, {recursive: true});
    await writeFile(join(output, "cobertura.json"), JSON.stringify(result, null, 2) + "\n");
    await capture(null, "01-vale");
    await capture("Fundação", "02-fundacao");
    await capture("Prosperidade", "03-prosperidade");
    await capture("Esplendor · Dia 100", "04-esplendor");
    for (const [tier, label] of [
      ["rustic", "Rústico"], ["prosperous", "Próspero"], ["noble", "Nobre"], ["royal", "Real"], ["imperial", "Imperial"],
    ]) {
      await page.goto(showcase + "&luxo=" + tier);
      await capture(label, "capital-" + tier);
    }
  }

  assert.deepEqual(faults, []);
  assert.deepEqual(missing.map(row => row.kind), [], "Cada variante jogável precisa de cinco aparências distintas");
} finally {
  await browser.close();
}

