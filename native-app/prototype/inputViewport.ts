import "./inputViewport.css";

// WebView can resize the layout. Safari and Chrome can shrink only the visual viewport.
const root=document.documentElement;
const viewport=window.visualViewport;
let restingHeight=window.innerHeight;
let frame=0;
function updateEditor(){
  const input=document.activeElement;
  const height=Math.round(viewport?.height??innerHeight);
  const editing=input instanceof HTMLInputElement&&!input.readOnly&&
    ["text","email","password","search","tel","url","number"].includes(input.type);
  const compact=editing&&(height<300||Math.max(restingHeight,innerHeight)-height>90);
  root.toggleAttribute("data-editing-space",compact);
  if(!compact){
    root.style.removeProperty("--edit-height");
    root.style.removeProperty("--edit-top");
    if(!editing)restingHeight=innerHeight;
    return;
  }
  root.style.setProperty("--edit-height",height+"px");
  const top=Math.round(viewport?.offsetTop??0);
  root.style.setProperty("--edit-top",top+"px");
  const box=input.getBoundingClientRect();
  if(box.top<top+6||box.bottom>top+height-6)
    input.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
}
function schedule(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(updateEditor);
}
document.addEventListener("focusin",schedule);
document.addEventListener("focusout",schedule);
window.addEventListener("resize",schedule);
viewport?.addEventListener("resize",schedule);
viewport?.addEventListener("scroll",schedule);
