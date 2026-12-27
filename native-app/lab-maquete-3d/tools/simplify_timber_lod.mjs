import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [dependencies, source, destination] = process.argv.slice(2);
const req = createRequire(join(dependencies, "read.js"));
const { NodeIO } = await import(pathToFileURL(req.resolve("@gltf-transform/core")));
const { prune } = await import(pathToFileURL(req.resolve("@gltf-transform/functions")));
const { MeshoptSimplifier } = req("meshoptimizer");
await MeshoptSimplifier.ready;

const io = new NodeIO();
const document = await io.read(source);
const primitive = document.getRoot().listMeshes()[0].listPrimitives()[0];
const position = primitive.getAttribute("POSITION").getArray();
const uv = primitive.getAttribute("TEXCOORD_0").getArray();
const indices = Uint32Array.from(primitive.getIndices().getArray());
const [reduced, error] = MeshoptSimplifier.simplifyWithAttributes(
    indices, position, 3, uv, 2, [0.50, 0.50], null,
    3000 * 3, 0.035, ["Permissive", "Prune"],
);
const [remap, count] = MeshoptSimplifier.compactMesh(reduced);
for (const semantic of primitive.listSemantics()) {
    const attribute = primitive.getAttribute(semantic);
    const values = attribute.getArray();
    const width = attribute.getElementSize();
    const compact = new values.constructor(count * width);
    for (let i = 0; i < remap.length; i++) {
        if (remap[i] < count) compact.set(values.subarray(i * width, (i + 1) * width), remap[i] * width);
    }
    attribute.setArray(compact);
}
primitive.getIndices().setArray(Uint16Array.from(reduced));
await document.transform(prune());
await io.write(destination, document);
console.log(`${reduced.length / 3} triangles, simplification error ${error}`);
