import {useEffect} from "react";
import {Capacitor} from "@capacitor/core";
import {App} from "@capacitor/app";

// Use the same cancel handlers as Escape so React owns the navigation state.
export function backOneLayer(){
  const active=document.activeElement;
  if(active instanceof HTMLInputElement||active instanceof HTMLTextAreaElement){
    active.blur();return true;
  }
  const dialogs=[...document.querySelectorAll<HTMLDialogElement>("dialog[open]")];
  const dialog=active?.closest("dialog[open]") as HTMLDialogElement|null??dialogs.at(-1);
  if(dialog){
    const cancel=new Event("cancel",{cancelable:true,bubbles:false});
    dialog.dispatchEvent(cancel);
    if(!cancel.defaultPrevented)dialog.close();
    return true;
  }
  const target=document.querySelector("main.valley");
  if(!target)return false;
  const event=new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true});
  target.dispatchEvent(event);
  return event.defaultPrevented;
}
export function useNativeBack(){
  useEffect(()=>{
    if(!Capacitor.isNativePlatform())return;
    const subscription=App.addListener("backButton",()=>{
      if(!backOneLayer())void App.minimizeApp();
    });
    return ()=>{void subscription.then(listener=>listener.remove());};
  },[]);
}
