import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [dependencies, nearPath, farPath, destination, mediumPath] = process.argv.slice(2);
const requireTool = createRequire(join(dependencies, "read.js"));
const { NodeIO } = await import(pathToFileURL(requireTool.resolve("@gltf-transform/core")));
const { dedup, mergeDocuments, prune, unpartition } = await import(
    pathToFileURL(requireTool.resolve("@gltf-transform/functions"))
);

const io = new NodeIO();
const near = await io.read(nearPath);
const far = await io.read(farPath);
const originalMaterials = near.getRoot().listMaterials().length;
const originalTextures = near.getRoot().listTextures().length;
const nearScene = near.getRoot().listScenes()[0];
const farScene = far.getRoot().listScenes()[0];
nearScene.listChildren()[0].setName("Proximo");
farScene.listChildren()[0].setName("Distante");
const merged = mergeDocuments(near, far);
const copiedScene = merged.get(farScene);
for (const node of copiedScene.listChildren()) nearScene.addChild(node);
copiedScene.dispose();
if (mediumPath) {
    const medium = await io.read(mediumPath);
    const mediumScene = medium.getRoot().listScenes()[0];
    mediumScene.listChildren()[0].setName("Medio");
    const copied = mergeDocuments(near, medium).get(mediumScene);
    for (const node of copied.listChildren()) nearScene.addChild(node);
    copied.dispose();
}
await near.transform(dedup(), unpartition(), prune());
if (near.getRoot().listMaterials().length > originalMaterials || near.getRoot().listTextures().length > originalTextures) {
    throw new Error("All LODs must share the original material and textures");
}
await io.write(destination, near);

