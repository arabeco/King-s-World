import {build} from "esbuild";
import {readdir, writeFile} from "node:fs/promises";
const folder = "native-app/prototype/art";
const out = "native-app/lab-maquete-3d/atelier";
const lookup = new Set((await readdir(folder)).filter(file => file.endsWith(".webp")).map(file => file.slice(0,-5)));
const {outputFiles} = await build({stdin:{contents:
  'export {buildingFamilies,extraBuildings} from "./native-app/prototype/buildingCatalog";'
  + 'export {pieceArtKey} from "./native-app/prototype/landscape";',
  resolveDir:process.cwd()}, bundle:true,write:false,platform:"node",format:"esm", define:{"import.meta.glob":"__assetGlobs"}, banner:{js:'import {createRequire} from "node:module"; const require = createRequire(process.cwd()+"/package.json"); const __assetGlobs=()=>({});'}});
const {buildingFamilies,extraBuildings,pieceArtKey} = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const ranks = {rustic:"Rústico",prosperous:"Próspero",noble:"Nobre",royal:"Real",imperial:"Imperial"};
const art = Object.fromEntries([...lookup].map(name=>[name,{url:name+".webp"}]));
const known = {"citadel":"Castelo Real","hall":"Prefeitura","house":"Casa","townhouse":"Casa urbana",
  "noblehouse":"Residência nobre e Palácio","crop":"Lavoura e Pomar","mill":"Moinho",
  "forge":"Forja e Guilda","granary":"Celeiro","market":"Mercado e Barraca","fountain":"Fonte",
  "garden":"Jardim","monument":"Monumento","bridge":"Ponte"};
function choose(variants, luxury) {
  for (const kind of variants) {
    const base = luxury === "royal" && kind === "citadel" ? "citadel" : kind+"-luxury-"+luxury;
    const exact = [base+"-front",base+"-0",base,
      ...(["rustic","prosperous"].includes(luxury) ? [kind+"-"+luxury+"-0"] : []),
      ...(kind==="mill" ? ["mill-body-"+luxury] : [])].find(key=>lookup.has(key));
    if (exact) return {kind, front:exact+".webp",
      rear:[exact.replace(/-front$/,"-rear"),exact.replace(/-0$/,"-1")].find(key=>key!==exact&&lookup.has(key))?.concat(".webp"),
      status:"original do patamar"};
  }
  const [kind]=variants;
  const fallback = pieceArtKey({kind,luxury,x:0,y:0,facing:0},art);
  return {kind,front:lookup.has(fallback)?fallback+".webp":null,status:"referência de apoio"};
}
const families = buildingFamilies.map(({variants,category}) => ({
  id:variants[0], name:known[variants[0]] ?? extraBuildings[variants[0]]?.name ?? variants[0],
  variants,category,levels:Object.fromEntries(Object.keys(ranks).map(rank=>[rank,choose(variants,rank)])),
}));
const summary = families.flatMap(f=>Object.values(f.levels)).reduce((a,entry)=>{
  a[entry.status]=(a[entry.status]??0)+1;
  return a;
},{});
const rows=families.map(f=>[
  f.name,...Object.entries(f.levels).map(([rank,ref])=>ref.front ?
    "["+(ref.status==="original do patamar" ? "Frente":"Apoio")+"](<../../prototype/art/"+ref.front+">)" +
    (ref.rear?" · [Verso](<../../prototype/art/"+ref.rear+">)":"") : "Lacuna")
].join(" | "));
const heading=["Família",...Object.values(ranks)];
await writeFile(out+"/REFERENCIAS-2D.md",[
 "# Catálogo conceitual 2D para a produção 3D","",
 "Os links apontam para os arquivos originais da campanha. **Frente** indica arte própria do patamar. **Apoio** indica uma referência existente da família ou a alternativa que o jogo já usa. As lacunas ficam explícitas.",
 "", "| "+heading.join(" | ")+" |", "| "+heading.map(()=>"---").join(" | ")+" |",
 ...rows.map(row=>"| "+row+" |"), ""
].join("\n"));
await writeFile("reports/remanso-referencias-2d.json",JSON.stringify({summary,families},null,2));
console.log({families:families.length,summary,missing:families.flatMap(f=>Object.entries(f.levels).filter(([,v])=>!v.front).map(([r])=>f.id+"/"+r))});
