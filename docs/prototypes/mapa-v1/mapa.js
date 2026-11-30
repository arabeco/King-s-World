// Design study. Fixtures and transitions never contact the game API.
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),main=document.querySelector('main'),panel=document.querySelector('.detail'),toast=document.querySelector('.toast');
const R=34,S=28,W=Math.sqrt(3)*S,dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
const key=(q,r)=>`${q},${r}`,distance=(a,b={q:0,r:0})=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r)),pos=(q,r)=>({x:W*(q+r/2),y:42*r});
const terrain=new Image(),cityArt=new Image(),villageArt=new Image(),materialsArt=new Image();terrain.src='../../../public/world/terrain-clean-v1.png';cityArt.src='../../../public/cities/royal-capital-v1.png';villageArt.src='../../../public/cities/neutra-icon.png';materialsArt.src='../../../public/icons/producao.png';
const cells=[];for(let r=-R;r<=R;r++)for(let q=-R;q<=R;q++)if(distance({q,r})<=R)cells.push({q,r,...pos(q,r),id:key(q,r)});
function ring(radius){return cells.filter(c=>distance(c)===radius).sort((a,b)=>Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x));}
// Interior settlements: several neighbours, without a privileged destination.
const starts=Array.from({length:20},(_,i)=>{const row=Math.floor(i/4),col=i%4,r=(row-2)*8+(col%2?1:-1),q=Math.round((col-1.5)*12-r/2+(row%2?2:-1));return {...cells.find(c=>c.q===q&&c.r===r),owner:i+1};}),own=starts[9];
function territoryOwner(c){return starts.reduce((best,s)=>{const d=Math.hypot(c.x-s.x,c.y-s.y);return d<best.d?{d,owner:s.owner}:best;},{d:Infinity,owner:1}).owner;}
for(const c of cells)c.region=territoryOwner(c);
const reservedSites=[[0,0],[22,0],[0,22],[-22,22],[-22,0],[0,-22],[22,-22]].map(([q,r])=>({q,r}));
const usedCities=new Set(),allCities=[];
for(const start of starts){const local=[];for(let j=0;j<10;j++){
 const angle=j*2.39996+start.owner*.7,radius=j?2+Math.floor((j-1)/3)*1.35:0,target={x:start.x+Math.cos(angle)*W*radius,y:start.y+Math.sin(angle)*W*radius};
 const options=cells.filter(c=>c.region===start.owner&&!usedCities.has(c.id)&&reservedSites.every(s=>distance(c,s)>3)&&local.every(p=>distance(c,p)>=2)).sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y));
 const c=j===0?cells.find(c=>c.id===start.id):options[0];if(!c)throw Error('Missing city location');usedCities.add(c.id);local.push(c);allCities.push({...c,owner:start.owner,index:j,name:j===0?(start.owner===own.owner?'Sua capital':`Capital ${start.owner}`):`Cidade ${j+1} · Império ${start.owner}`});
}}
const areaCells=new Map(),areas=[];const resourceCenters=[[-12,-13],[6,-18],[18,-10],[-22,5],[-3,-4],[10,5],[-14,18],[2,20]];
for(let i=0;i<8;i++){
 const [cq,cr]=resourceCenters[i],radius=i%3===0?5:4,target=pos(cq,cr);
 const center=cells.filter(c=>distance(c)<=R-radius-1&&reservedSites.every(s=>distance(c,s)>radius+3)&&areas.every(a=>distance(c,a.center)>radius+5)).sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y))[0];
 if(!center)throw Error('No resource location outside monument districts');
 const members=cells.filter(c=>{const d=distance(c,center);return (d<radius||(d===radius&&Math.abs(c.q*17+c.r*31+i)%4!==0))&&!areaCells.has(c.id);});
 const near=[...starts].sort((a,b)=>distance(a,center)-distance(b,center));
 const area={id:i,kind:i%2?'materials':'gold',name:['Campos de Ouro','Bosque dos Cedros','Veios do Norte','Pedreiras do Vale','Colinas Douradas','Floresta de Âmbar','Minas do Poente','Bosque de Pedra'][i],center,members,participants:near.slice(0,i%2?2:1).map(s=>s.owner),depleted:false};
 areas.push(area);for(const c of members)areaCells.set(c.id,area);
}
const npcs=new Set(cells.filter(c=>distance(c)>5&&distance(c)<29&&!usedCities.has(c.id)&&reservedSites.every(s=>distance(c,s)>3)&&!areaCells.has(c.id)&&Math.abs(c.q*71+c.r*137)%53===0).map(c=>c.id));
let stage=7,claims=new Map(),cities=new Map(),selected=null,view='world',zoom=.1,min=.05,camera={x:0,y:0},width=390,height=600;
const empireColors=['#8bc4c5','#d2aa8b','#93adce','#c4b878','#baa0c8','#b4c596'];
function rebuild(){cities=new Map(allCities.filter(c=>c.index<stage).map(c=>[c.id,c]));claims=new Map();for(const c of cities.values())for(const t of cells){if(distance(t,c)<=1&&t.region===c.owner)claims.set(t.id,c.owner);} // border territory belongs to the empire, separately from resources
 for(const end of cities.values()){const start=starts[end.owner-1];for(const c of cells){const vx=end.x-start.x,vy=end.y-start.y,t=Math.max(0,Math.min(1,((c.x-start.x)*vx+(c.y-start.y)*vy)/(vx*vx+vy*vy||1)));if(Math.hypot(c.x-start.x-t*vx,c.y-start.y-t*vy)<W*.55&&c.region===start.owner)claims.set(c.id,start.owner);}}
 rebuildBorders();for(const button of document.querySelectorAll('[data-stage]'))button.setAttribute('aria-pressed',Number(button.dataset.stage)===stage);draw();}
function tile(c){const city=cities.get(c.id),area=areaCells.get(c.id);return {city,owner:claims.get(c.id),area:area&&!area.depleted?area:null,npc:npcs.has(c.id)&&!claims.has(c.id)};}
function hex(p){ctx.beginPath();for(let i=0;i<6;i++){const a=(i*60-30)*Math.PI/180;ctx.lineTo(p.x+S*Math.cos(a),p.y+S*Math.sin(a));}ctx.closePath();}
function fit(){min=Math.min((width-16)/(W*(R*2+2)),(height-160)/(42*(R*2+2)));if(view==='world'){zoom=min;camera={x:0,y:0};}}
function resize(){const b=main.getBoundingClientRect();width=b.width;height=b.height;canvas.width=width*devicePixelRatio;canvas.height=height*devicePixelRatio;fit();draw();}
function close(){toast.textContent='';panel.hidden=true;document.querySelector('.hint').style.display='flex';document.querySelector('.legend').style.display='flex';selected=null;draw();}
function setView(v){view=v;if(v==='world')fit();else{camera=selected?{x:selected.x,y:selected.y}:pos(own.q,own.r);zoom=v==='region'?.4:.85;}draw();}
function zoomAt(value,x=width/2,y=height/2){const next=Math.max(min,Math.min(1.35,value));camera.x+=(x-width/2)*(1/zoom-1/next);camera.y+=(y-height/2)*(1/zoom-1/next);zoom=next;view=zoom<.22?'world':zoom<.7?'region':'detail';draw();}
function access(area){if(stage===1)return 'Ainda não anexada. Aproximar e explorar abre o acesso.';return area.participants.length===1?`Anexada pelo Império ${area.participants[0]}.`:`Compartilhada pelos impérios ${area.participants.join(' e ')} — aliados neste exemplo.`;}
function show(c,preferArea=false){
 selected=c;if(zoom>=.22)camera={x:c.x,y:c.y+height*.2/zoom};
 const t=tile(c),isCity=t.city&&!preferArea,area=t.area;
 panel.hidden=false;document.querySelector('.hint').style.display='none';document.querySelector('.legend').style.display='none';
 document.querySelector('#coord').textContent=`${isCity?'Cidade':area?(area.kind==='gold'?'Reserva de ouro':'Reserva de materiais'):'Território'} · ${c.q}, ${c.r}`;
 document.querySelector('#title').textContent=isCity?t.city.name:area?area.name:t.npc?'Aldeia de NPC':t.owner?`Terras do Império ${t.owner}`:'Campos livres';
 const badges=document.querySelector('#badges');badges.replaceChildren();
 const badge=(text,color)=>{const el=document.createElement('span');el.textContent=text;if(color)el.style.setProperty('--badge-color',color);badges.append(el);};
 badge(t.owner?(t.owner===own.owner?'Seu território':`Território · Império ${t.owner}`):'Território livre',t.owner?ownerColor(t.owner):'#b0b7a2');
 if(area){badge(`${area.members.length} hexágonos`,resourceColor(area));badge(stage===1?'Área não anexada':area.participants.length>1?`Aliança · ${area.participants.join(' + ')}`:`Acesso · Império ${area.participants[0]}`,resourceColor(area));}
 document.querySelector('#copy').textContent=area?`${isCity?area.name+'. ':''}${access(area)} O recurso se esgota; o território permanece.`:t.npc?'Aldeia de NPC para explorar.':t.owner?`${stage} cidades neste império. A fronteira contínua identifica suas terras.`:'Terras abertas entre os impérios.';
 const action=document.querySelector('.action');action.textContent=area?'Simular esgotamento desta área':'Fechar';action.onclick=area?()=>{area.depleted=true;close();toast.textContent='Recurso esgotado. Territórios preservados.';syncDeplete();}:close;draw();
}
function select(x,y){const hit=[...mapHitTargets].reverse().find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h);if(hit){show(hit.cell,!!hit.area);return;}const wx=camera.x+(x-width/2)/zoom,wy=camera.y+(y-height/2)/zoom;const c=cells.reduce((best,c)=>Math.hypot(c.x-wx,c.y-wy)<best.d?{c,d:Math.hypot(c.x-wx,c.y-wy)}:best,{c:null,d:Infinity});if(c.d<=S*1.2)show(c.c);}
function syncDeplete(){const all=areas.every(a=>a.depleted),b=document.querySelector('#deplete');b.setAttribute('aria-pressed',all);b.textContent=all?'Restaurar áreas':'Esgotar áreas';draw();}
document.querySelector('#deplete').onclick=()=>{const all=areas.every(a=>a.depleted);areas.forEach(a=>a.depleted=!all);close();syncDeplete();};
for(const b of document.querySelectorAll('[data-stage]'))b.onclick=()=>{stage=Number(b.dataset.stage);toast.textContent='';close();rebuild();};
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
document.querySelector('.close').onclick=close;document.querySelector('#plus').onclick=()=>zoomAt(zoom*1.4);document.querySelector('#minus').onclick=()=>zoomAt(zoom/1.4);document.querySelector('#home').onclick=()=>{close();setView('region');camera=pos(own.q,own.r);draw();};
canvas.addEventListener('wheel',e=>{e.preventDefault();const b=canvas.getBoundingClientRect();zoomAt(zoom*Math.exp(-e.deltaY*.002),e.clientX-b.left,e.clientY-b.top);},{passive:false});
let pointers=new Map(),lastDistance=0,drag=false,startPoint=null;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});startPoint={x:e.clientX,y:e.clientY};if(pointers.size===1)drag=false;if(pointers.size===2){const a=[...pointers.values()];lastDistance=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);drag=true;}};
canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(lastDistance)zoomAt(zoom*d/lastDistance);lastDistance=d;drag=true;}else{camera.x-=(e.clientX-old.x)/zoom;camera.y-=(e.clientY-old.y)/zoom;camera.x=Math.max(-W*R,Math.min(W*R,camera.x));camera.y=Math.max(-42*R,Math.min(42*R,camera.y));if(Math.hypot(e.clientX-startPoint.x,e.clientY-startPoint.y)>6)drag=true;draw();}};
canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(!drag&&pointers.size===0){const b=canvas.getBoundingClientRect();select(e.clientX-b.left,e.clientY-b.top);}lastDistance=0;};canvas.onpointercancel=()=>{pointers.clear();lastDistance=0;drag=true;};
window.prototypeState=()=>({starts:starts.length,tiles:cells.length,stage,cities:cities.size,claims:[...claims.entries()].sort(),cityIds:[...cities.keys()].sort(),areas:areas.map(a=>({id:a.id,kind:a.kind,size:a.members.length,depleted:a.depleted,participants:a.participants,center:{q:a.center.q,r:a.center.r}})),min,zoom,selected});
window.prototypeSelectArea=(id)=>{const a=areas[id];setView('region');camera={x:a.center.x,y:a.center.y};show(a.center,true);};
