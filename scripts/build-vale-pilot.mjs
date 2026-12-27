import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const path=relative=>fileURLToPath(new URL(relative,import.meta.url));
await build({
  stdin:{contents:`export * from "./native-app/prototype/sharedValleyGeography";
    export * from "./native-app/prototype/sharedValleyReign";
    export {settleEconomy,economyCapacity} from "./native-app/prototype/valeEconomy";`,
    resolveDir:path("../"),loader:"ts"},
  outfile:path("../supabase/functions/vale-pilot/pilot.generated.mjs"),
  bundle:true,format:"esm",platform:"neutral",target:"es2022",define:{window:"undefined","import.meta.env":"{}"},
});

