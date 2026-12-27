import { Capacitor } from "@capacitor/core";
import {getSupabaseBrowserClient} from "@/lib/supabase-browser";
import {NATIVE_AUTH_REDIRECT} from "@/lib/native-auth";

export const android=Capacitor.getPlatform()==="android";
export const callback=android?NATIVE_AUTH_REDIRECT:new URL("./conta.html",location.href).href;
// Public OAuth audience used by the King's World Supabase provider.
const webClientId=process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID||
  (process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("wdmrdovkkrgzalnpqdxe.supabase.co")?
    "433623991566-9n9phpn4c4d1oq9fq87ibi73k2rknq0m.apps.googleusercontent.com":"");

export async function googleLogin(browser=false){
  const auth=getSupabaseBrowserClient().auth;
  if(android&&!browser&&webClientId&&Capacitor.isPluginAvailable("SocialLogin")){
    const {SocialLogin}=await import("@capgo/capacitor-social-login");
    const nonce=crypto.randomUUID();
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(nonce));
    const hashed=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
    await SocialLogin.initialize({google:{webClientId,mode:"online",skipAuthOnlyAuthorizationAfterSignIn:true}});
    const {result}=await SocialLogin.login({provider:"google",options:{nonce:hashed,filterByAuthorizedAccounts:false,autoSelectEnabled:false}});
    if(!("idToken" in result)||!result.idToken)throw Error("GOOGLE");
    const {error}=await auth.signInWithIdToken({provider:"google",token:result.idToken,nonce});
    if(error)throw error;
    return;
  }
  const {data,error}=await auth.signInWithOAuth({provider:"google",options:{redirectTo:callback,skipBrowserRedirect:true}});
  if(error||!data.url)throw Error("GOOGLE");
  if(android){
    const {Browser}=await import("@capacitor/browser");
    await Browser.open({url:data.url});
  }else location.assign(data.url);
}
export async function finishLogin(raw:string){
  const url=new URL(raw);
  if(android&&(url.protocol!=="com.kingsworld.app:"||url.hostname!=="auth"||url.pathname!=="/callback"))return;
  const code=url.searchParams.get("code");
  const error=url.searchParams.get("error");
  if(!android&&(code||error))history.replaceState(null,"",url.pathname);
  if(error)throw Error("CANCEL");
  if(!code)return;
  if(android)await (await import("@capacitor/browser")).Browser.close().catch(()=>{});
  const result=await getSupabaseBrowserClient().auth.exchangeCodeForSession(code);
  if(result.error)throw result.error;
}
