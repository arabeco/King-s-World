import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const path = relative => fileURLToPath(new URL(relative, import.meta.url));
await build({
  entryPoints:[path("../native-app/prototype/valeEconomy.ts")],
  outfile:path("../supabase/functions/vale-cooperation/economy.generated.mjs"),
  format:"esm",platform:"neutral",target:"es2022",bundle:true,
  // The Edge runtime has no browser location, even when it exposes a window alias.
  define:{window:"undefined","import.meta.env":"{}"},
});

