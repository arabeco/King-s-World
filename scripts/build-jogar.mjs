import {build} from "vite";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import sharp from "sharp";
import {candidate25DConfig} from "../native-app/vite.candidata-25d.config.mjs";

const root=fileURLToPath(new URL("../",import.meta.url));
const base="/jogar/";
const outDir=join(root,"public","jogar");
const config=candidate25DConfig({command:"build",mode:"production"},true);
const env=JSON.parse(config.define["process.env"]);
delete env.NEXT_PUBLIC_KW_NATIVE_SHELL;
const {campaign,...inputs}=config.build.rollupOptions.input;
await build({...config,base,configFile:false,define:{...config.define,"process.env":JSON.stringify(env)},
  plugins:[...config.plugins,{
    name:"kw-site-paths",
    enforce:"pre",
    transform(source,id){
      if(!id.includes("/native-app/")||!id.endsWith(".ts")&&!id.endsWith(".tsx"))return;
      return source.replace(/(["'])\/(prototype\/art|comparacao-vila|lab-maquete-3d\/materials|herois)\//g,"$1"+base+"$2/");
    },
    transformIndexHtml: {order:"post",handler:()=>[
      {tag:"link",attrs:{rel:"manifest",href:base+"manifest.webmanifest"}},
      {tag:"link",attrs:{rel:"apple-touch-icon",href:base+"apple-touch-icon.png"}},
      {tag:"link",attrs:{rel:"icon",href:base+"icon-192.png"}},
    ]},
  }],
  build:{...config.build,outDir,emptyOutDir:true,rollupOptions:{...config.build.rollupOptions,input:inputs}},
});
await mkdir(outDir,{recursive:true});
const crown=await readFile(join(root,"native-app/prototype/art/interface/influence.svg"),"utf8");
const icons=[];
for(const [size,file,maskable] of [[192,"icon-192.png"],[512,"icon-512.png"],[512,"maskable-512.png",true],[180,"apple-touch-icon.png"]]){
  const iconSize=Math.round(size*(maskable ? .62 : .77));
  const image=await sharp(Buffer.from(crown),{density:768}).resize(iconSize,iconSize,{fit:"contain"}).png().toBuffer();
  const background=Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="glow"><stop stop-color="#367255"/><stop offset="1" stop-color="#0c261f"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#glow)"/></svg>`);
  await sharp(background).composite([{input:image,gravity:"center"}]).png().toFile(join(outDir,file));
  if(size!==180)icons.push({src:base+file,sizes:size+"x"+size,type:"image/png",purpose:maskable?"maskable":"any"});
}
await writeFile(join(outDir,"manifest.webmanifest"),JSON.stringify({
  name:"King’s World",short_name:"King’s World",id:base,lang:"pt-BR",scope:base,
  start_url:base+"reinado.html",display:"standalone",theme_color:"#132b25",background_color:"#132b25",icons,
},null,2));
