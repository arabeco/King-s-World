import { cp, mkdir, mkdtemp, readFile, symlink, writeFile, copyFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { build } from "vite";
import pilotConfig from "../native-app/vite.pilot.config.mjs";
import { candidate25DConfig } from "../native-app/vite.candidata-25d.config.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const artifacts = join(root, ".android-qa");
await mkdir(artifacts, { recursive: true });
const staging = await mkdtemp(join(artifacts, "imperio-"));
const android = join(staging, "android");
const web = join(android, "app/src/main/assets/public");

const release = process.argv.includes("--release");
const diagnostics = process.argv.includes("--diagnostic");
const candidate = process.argv.includes("--candidate-25d");
if (release && diagnostics) throw new Error("O diagnóstico só pode ser empacotado para depuração.");
if (candidate && !release) throw new Error("A candidata 2.5D deve ser empacotada em AAB com --release.");
const packageId = release ? "com.kingsworld.app" : diagnostics ? "com.kingsworld.app.valediagnostic" : "com.kingsworld.app.valeplaytest";
const appName = release ? "King’s World" : diagnostics ? "King’s World · Diagnóstico" : "King’s World · Playtest";
const versionCode = candidate ? 35 : release ? 25 : 23;
const versionName = candidate ? "1.1.17" : release ? "1.1.7" : diagnostics ? "1.1.7-diag.1" : "1.1.6-mobile.8";

const excluded = new Set(["build", ".gradle", "public", "capacitor.config.json", "google-services.json", "keystore.properties", "upload-keystore.jks"]);
await cp(join(root, "android"), android, { recursive: true, filter: path => !excluded.has(basename(path)) });
await symlink(join(root, "node_modules"), join(staging, "node_modules"), "junction");
const environment={command:"build",mode:"production"};
const pilot = candidate ? candidate25DConfig(environment,true) : pilotConfig(environment);
if(candidate){
  const env=JSON.parse(pilot.define["process.env"]);
  if(env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")!=="https://wdmrdovkkrgzalnpqdxe.supabase.co" ||
    !(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    new URL(env.KW_APP_API_URL).protocol!=="https:"){
    throw new Error("A candidata exige a configuração pública online do King's World Game10.");
  }
}
const rollup = pilot.build.rollupOptions;
const input = diagnostics ? {...rollup.input, diagnostic:join(root,"native-app/diagnostico-vale.html"), villa:join(root,"native-app/vila-lab.html")} : rollup.input;
await build({
  ...pilot,
  configFile:false,
  define:{...pilot.define,...(candidate?{}:{__KW_VALE_PLAYTEST__:"true"}),__KW_VALE_DIAGNOSTIC__:JSON.stringify(diagnostics)},
  build:{...pilot.build,outDir:web,rollupOptions:{...rollup,input}},
});
await copyFile(join(web,candidate?"reinado.html":diagnostics?"diagnostico-vale.html":"imperio.html"),join(web,"index.html"));
await writeFile(join(dirname(web), "capacitor.config.json"), JSON.stringify({
  appId: packageId, appName, webDir: "public",
  server: { androidScheme: "https", hostname: "localhost" },
  plugins: { SystemBars: { hidden: true, style: "DARK" }, SocialLogin:{providers:{google:true,facebook:false,apple:false,twitter:false}} },
}));
const gradle = join(android, "app/build.gradle");
let gradleSource = await readFile(gradle, "utf8");
if (release) {
  const signingProject = JSON.stringify(join(root, "android").replaceAll("\\", "/"));
  gradleSource = gradleSource
    .replace('rootProject.file("keystore.properties")', 'new File('+signingProject+', "keystore.properties")')
    .replace("storeFile rootProject.file(keystoreProperties['storeFile'])",
      "storeFile project.file(keystorePropertiesFile.parentFile.toPath().resolve(keystoreProperties['storeFile']).toFile())");
}
await writeFile(gradle, gradleSource
  .replace('applicationId "com.kingsworld.app"', 'applicationId "'+packageId+'"')
  .replace(/versionCode \d+/, "versionCode "+versionCode)
  .replace(/versionName "[^"]+"/, 'versionName "'+versionName+'"'));
const stagedGradle = await readFile(gradle, "utf8");
if (!stagedGradle.includes("versionCode "+versionCode) ||
    !stagedGradle.includes('versionName "'+versionName+'"')) {
  throw new Error("O projeto Android preparado não contém a versão solicitada.");
}
const manifest = join(android, "app/src/main/AndroidManifest.xml");
await writeFile(manifest, (await readFile(manifest, "utf8"))
  .replaceAll('android:label="@string/app_name"', 'android:label="'+appName+'"')
  .replace('android:label="@string/title_activity_main"', 'android:label="'+appName+'"')
  .replace('android:name=".MainActivity"', 'android:name=".MainActivity" android:screenOrientation="sensorLandscape"')
  .replace('android:scheme="com.kingsworld.app"', 'android:scheme="'+packageId+'"'));
const activity = join(android, "app/src/main/java/com/kingsworld/app/MainActivity.java");
await writeFile(activity,(await readFile(activity,"utf8")).replace("CouncilAdsRegistration.register(this);", ""));

const windows = process.platform === "win32";
const command = windows ? process.env.ComSpec ?? "cmd.exe" : "./gradlew";
const task = release ? "bundleRelease" : "assembleDebug";
const args = windows ? ["/d","/c","gradlew.bat",task] : [task];
await new Promise((resolve,reject) => {
  const child = spawn(command, args, { cwd:android, stdio:"inherit" });
  child.once("error",reject);
  child.once("exit",code => code === 0 ? resolve() : reject(new Error("Gradle saiu com código "+code)));
});
const output = join(artifacts, release ? `KingsWorld-${versionName}-code${versionCode}.aab` : `KingsWorld-${versionName}.apk`);
const gradleOutput = release ? "bundle/release/app-release.aab" : "apk/debug/app-debug.apk";
await copyFile(join(android,"app/build/outputs",gradleOutput),output);
console.log(output);
