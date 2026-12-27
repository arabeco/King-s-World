import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import appConfig from "./vite.config.mjs";

const local=path=>fileURLToPath(new URL(path,import.meta.url));
export default defineConfig(environment=>{
  const config=appConfig(environment);
  return {...config,
    base:"./",
    plugins:[{
      name:"vale-court-and-city-art",
      async generateBundle(){
        for(const directory of ["herois","cities","images/pessoas"]){
          const folder=local("../public/"+directory+"/");
          const suffix=directory==="herois"?".jpg":directory==="images/pessoas"?".webp":"-icon.png";
          const assets=(await readdir(folder)).filter(name=>name.endsWith(suffix));
          await Promise.all(assets.map(async name=>{
            this.emitFile({type:"asset",fileName:directory+"/"+name,source:await readFile(folder+name)});
          }));
        }
      },
    }],
    build:{...config.build,outDir:local("./dist-vale-pilot"),
      rollupOptions:{...config.build.rollupOptions,input:{campaign:local("./imperio.html"),worlds:local("./vale-piloto.html")}}},
  };
});
