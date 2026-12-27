import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [dependencies, input, output] = process.argv.slice(2);
const requireTool = createRequire(join(dependencies, 'read.js'));
const { Document, NodeIO } = await import(pathToFileURL(requireTool.resolve('@gltf-transform/core')));
const { dedup, flatten, join: joinMeshes, mergeDocuments, prune, unpartition } =
  await import(pathToFileURL(requireTool.resolve('@gltf-transform/functions')));
const io = new NodeIO();
const home = new Document();
const street = home.createScene('Casa de ardósia');
home.getRoot().setDefaultScene(street);
const modules = new Map();
const source = {
  roof: 'Roof_RoundTiles_4x6',
  attic: 'Roof_Dormer_RoundTile',
  gable: 'Roof_Front_Brick4',
  wall: 'Wall_Plaster_Straight',
  aperture: 'Wall_Plaster_Window_Wide_Flat',
  window: 'Window_Wide_Flat1',
  doorway: 'Wall_Plaster_Door_Round',
  door: 'Door_1_Round',
};

async function place(part, x, y, z, yaw = 0, scale = 1) {
  if (!modules.has(part)) {
    const asset = await io.read(join(input, source[part] + '.gltf'));
    const prototype = asset.getRoot().listScenes()[0].listChildren()[0];
    const mapping = mergeDocuments(home, asset);
    const mesh = mapping.get(prototype).getMesh();
    mapping.get(asset.getRoot().listScenes()[0]).dispose();
    modules.set(part, mesh);
  }
  const pose = home.createNode(part).setMesh(modules.get(part));
  pose.setTranslation([x, y, z]);
  pose.setRotation([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]);
  pose.setScale([scale, scale, scale]);
  street.addChild(pose);
}

const floor = 0.52;
for (const face of [-1, 1]) {
  const z = face * 3;
  const angle = face === 1 ? Math.PI : 0;
  for (const x of [-1, 1]) {
    const entry = face === 1 && x === -1;
    await place(entry ? 'doorway' : 'aperture', x, floor, z, angle);
    if (entry) await place('door', x + 0.48, floor - 0.025, z + 0.045, angle, 0.94);
    else await place('window', x, floor, z, angle, .93);
  }
  await place('gable', 0, floor + 2.89, z - face * 0.09, angle);
}
for (const face of [-1, 1]) {
  const yaw = -face * Math.PI / 2;
  for (const z of [-2, 0, 2]) {
    const aperture = z !== 0 || face === 1;
    await place(aperture ? 'aperture' : 'wall', face * 2, floor, z, yaw);
    if (aperture) await place('window', face * 2.02, floor, z, yaw, .93);
  }
}
await place('roof', 0, floor + 3.05, 0);
await place('attic', 0.64, 4.29, 0.29, 0, .81);
for (const mat of home.getRoot().listMaterials()) {
  if (mat.getName().includes('WindowGlass')) {
    mat.setBaseColorFactor([0.51, 0.31, 0.13, 1]).setMetallicFactor(0).setRoughnessFactor(0.62)
      .setAlphaMode('OPAQUE').setEmissiveFactor([0.11, 0.06, 0.018]);
  }
}
await home.transform(flatten(), joinMeshes(), dedup(), unpartition(), prune());
await io.write(output, home);
