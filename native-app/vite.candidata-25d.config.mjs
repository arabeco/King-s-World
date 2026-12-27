import { copyFile, mkdir, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import pilotConfig from "./vite.pilot.config.mjs";

const local=path=>fileURLToPath(new URL(path,import.meta.url));
const publicSprites=[
  ["prototype/art",name=>name.endsWith(".webp")],
  ["prototype/art/environment",name=>name.endsWith(".webp")],
  ["comparacao-vila/sprites",name=>/^(azul|estalagem)-[0-3]\.webp$/.test(name)],
  ["lab-maquete-3d/materials",name=>["cais-solo.webp","bairro-pavimento.webp","bairro-margem.webp","water.png"].includes(name)],
];
export function candidate25DConfig(environment,online=false){
  const pilot=pilotConfig(environment);
  // This candidate is served locally. The live backend is outside this verification.
  const localEnv={NODE_ENV:"production",NEXT_PUBLIC_KW_NATIVE_SHELL:"1",
    KW_APP_API_URL:"http://127.0.0.1:6202",NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:6204",
    NEXT_PUBLIC_SUPABASE_ANON_KEY:"local-candidate"};
  return {...pilot,base:online?"./":"/",
    define:{...pilot.define,...(online?{}:{"process.env":JSON.stringify(localEnv)}),__KW_WEB_25D_CANDIDATE__:"true"},
    plugins:[...pilot.plugins,{
      name:"vale-25d-runtime-sprites",
      async writeBundle({dir},bundle){
        // The orientation catalog also addresses sprites by stable URL.
        for(const [path,matches] of publicSprites){
          const source=local("./"+path);
          for(const entry of await readdir(source,{withFileTypes:true})){
            if(!entry.isFile()||!matches(entry.name)||bundle[path+"/"+entry.name])continue;
            const target=join(dir,path,entry.name);
            await mkdir(dirname(target),{recursive:true});
            await copyFile(join(source,entry.name),target);
          }
        }
      },
    }],
    build:{...pilot.build,emptyOutDir:false,outDir:resolve(local("../reports/kw-25d-candidata/web")),
      rollupOptions:{...pilot.build.rollupOptions,
        input:{...pilot.build.rollupOptions.input,reign:local("./reinado.html"),account:local("./conta.html"),artisan:local("./campanha-25d.html")},
        output:{assetFileNames:asset=>{
          const original=asset.originalFileNames?.[0]?.replaceAll("\\","/")??"";
          const source=original.match(/(?:^|\/)(prototype\/art\/(?:environment\/)?[^/]+\.webp)$/);
          return source?.[1]??"assets/[name]-[hash][extname]";
        }},
      }},
    preview:{host:"127.0.0.1",port:6206,strictPort:true},
  };
}

export default defineConfig(environment=>candidate25DConfig(environment));

