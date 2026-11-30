// Presentation only: ownership, deposits and city positions live in mapa.js.
const mineArt=new Image(),townArt=new Image();
mineArt.src='../../../public/buildings/minas.png';
townArt.src='../../../public/cities/metropole-icon.png';
const ownerColor=id=>id===own.owner?'#badd91':empireColors[(id-1)%empireColors.length];
const resourceColor=area=>area.kind==='gold'?'#ebc779':'#8bbdb0';
let territoryShapes=[];
const resourceShapes=new Map();
let occupiedLabels=[],mapHitTargets=[];

// Join cell edges into closed outlines. Rounded corners are cosmetic only.
function outline(members){
 const ids=new Set(members.map(c=>c.id)),edges=new Map();
 const pointKey=p=>`${Math.round(p.x*100)},${Math.round(p.y*100)}`;
 for(const c of members)for(let i=0;i<6;i++){
  const [dq,dr]=dirs[i];if(ids.has(key(c.q+dq,c.r+dr)))continue;
  const a=(i*60-30)*Math.PI/180,b=((i+1)*60-30)*Math.PI/180;
  const from={x:c.x+S*Math.cos(a),y:c.y+S*Math.sin(a)},to={x:c.x+S*Math.cos(b),y:c.y+S*Math.sin(b)};
  edges.set(pointKey(from),{from,to});
 }
 const path=new Path2D();
 while(edges.size){
  const first=edges.keys().next().value,points=[];let cursor=first;
  while(edges.has(cursor)){const e=edges.get(cursor);edges.delete(cursor);points.push(e.from);cursor=pointKey(e.to);if(cursor===first)break;}
  if(points.length<3)continue;
  const mid=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const start=mid(points.at(-1),points[0],.78);path.moveTo(start.x,start.y);
  for(let i=0;i<points.length;i++){
   const p=points[i],next=points[(i+1)%points.length],out=mid(p,next,.22),incoming=mid(p,next,.78);
   path.quadraticCurveTo(p.x,p.y,out.x,out.y);path.lineTo(incoming.x,incoming.y);
  }
  path.closePath();
 }
 return path;
}
function rebuildBorders(){
 territoryShapes=starts.map(start=>({owner:start.owner,path:outline(cells.filter(c=>claims.get(c.id)===start.owner))}));
 for(const area of areas)if(!resourceShapes.has(area.id))resourceShapes.set(area.id,outline(area.members));
}
function screenPoint(c){return{x:(c.x-camera.x)*zoom+width/2,y:(c.y-camera.y)*zoom+height/2};}
function visible(c,padding=50){const p=screenPoint(c);return p.x>-padding&&p.x<width+padding&&p.y>-padding&&p.y<height+padding;}
function strokeShape(path,color,pixels){ctx.strokeStyle=color;ctx.lineWidth=pixels/zoom;ctx.stroke(path);}
function label(text,x,y,options={}){
 const {color='#e1dbc0',size=10,force=false,fill='#10261ef0',target=null,area=false}=options;
 const point=screenPoint({x,y});
 ctx.save();ctx.font=`600 ${size/zoom}px Segoe UI`;const tw=ctx.measureText(text).width*zoom;
 const box={x:point.x-tw/2-7,y:point.y-9,w:tw+14,h:20};
 const blocked=occupiedLabels.some(b=>box.x<b.x+b.w+3&&box.x+box.w+3>b.x&&box.y<b.y+b.h+3&&box.y+box.h+3>b.y);
 if(!force&&(blocked||box.x<6||box.x+box.w>width-6||box.y<62||box.y+box.h>height-90)){ctx.restore();return false;}
 occupiedLabels.push(box);if(target)mapHitTargets.push({...box,cell:target,area});
 ctx.beginPath();ctx.roundRect(x-(tw/2+7)/zoom,y-9/zoom,(tw+14)/zoom,20/zoom,5/zoom);
 ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=.7/zoom;ctx.strokeStyle=color+'75';ctx.stroke();ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y+1/zoom);ctx.restore();return true;
}
function tree(x,y,size,seed){
 ctx.fillStyle='#0d2b2540';ctx.beginPath();ctx.ellipse(x+size*.2,y+size*.35,size*.7,size*.35,0,0,7);ctx.fill();
 ctx.strokeStyle='#756951';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+size*.5);ctx.lineTo(x,y-size*.35);ctx.stroke();
 for(let j=0;j<3;j++){
  const top=y-size*(.9-j*.28),r=size*(.42+j*.12);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x+r,top+size*.7);ctx.quadraticCurveTo(x,top+size*.86,x-r,top+size*.7);ctx.closePath();ctx.fillStyle=j%2?'#315c46':'#264e3c';ctx.fill();
  ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,top+size*.69);ctx.lineTo(x-r,top+size*.7);ctx.closePath();ctx.fillStyle=seed%2?'#64806080':'#7d916354';ctx.fill();
 }
}
function rock(x,y,size){
 ctx.fillStyle='#202a2655';ctx.beginPath();ctx.ellipse(x+4,y+size*.3,size,size*.4,0,0,7);ctx.fill();
 ctx.beginPath();ctx.moveTo(x-size,y);ctx.lineTo(x-size*.5,y-size*.65);ctx.lineTo(x+size*.3,y-size*.85);ctx.lineTo(x+size,y);ctx.lineTo(x+size*.3,y+size*.35);ctx.closePath();ctx.fillStyle='#8a8064';ctx.fill();
 ctx.beginPath();ctx.moveTo(x-size*.5,y-size*.65);ctx.lineTo(x+size*.3,y-size*.85);ctx.lineTo(x,y);ctx.lineTo(x-size,y);ctx.closePath();ctx.fillStyle='#bab08a';ctx.fill();
 ctx.beginPath();ctx.moveTo(x+size*.3,y-size*.85);ctx.lineTo(x,y);ctx.lineTo(x+size*.3,y+size*.35);ctx.strokeStyle='#efcc7990';ctx.lineWidth=1.5;ctx.stroke();
}
function drawResource(area){
 const path=resourceShapes.get(area.id),isGold=area.kind==='gold',c=area.center;
 const selectedArea=selected&&tile(selected).area?.id===area.id;
 const gradient=ctx.createRadialGradient(c.x,c.y,20,c.x,c.y,300);
 gradient.addColorStop(0,isGold?'#b491477d':'#3e776ba6');gradient.addColorStop(1,isGold?'#9b814329':'#234e4038');
 ctx.fillStyle=gradient;ctx.fill(path);
 ctx.save();ctx.clip(path);
 for(const cell of area.members){
  if(!visible(cell,25)||cities.has(cell.id)||distance(cell,c)<1)continue;
  const seed=Math.abs(cell.q*37+cell.r*73+area.id*11),dx=(seed%15)-7,dy=(seed%11)-5;
  if(isGold){if(seed%3!==0)rock(cell.x+dx,cell.y+dy,12+seed%8);}
  else{tree(cell.x+dx,cell.y+dy,17+seed%7,seed);if(seed%3)tree(cell.x+12-dx,cell.y+12,12+seed%5,seed+1);}
 }
 ctx.restore();
 ctx.save();ctx.lineCap='round';ctx.setLineDash([3/zoom,4/zoom]);strokeShape(path,selectedArea?'#ffe3a0':resourceColor(area),selectedArea?2:1);ctx.restore();
}
function drawCity(c){
 const p=screenPoint(c),color=ownerColor(c.owner),capital=c.index===0;
 if(zoom<.22){
  if(!capital){ctx.beginPath();ctx.arc(c.x,c.y,1.4/zoom,0,7);ctx.fillStyle='#ecedce';ctx.fill();return;}
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(1/zoom,1/zoom);
  ctx.beginPath();ctx.moveTo(-8,-9);ctx.lineTo(8,-9);ctx.lineTo(8,4);ctx.quadraticCurveTo(6,8,0,11);ctx.quadraticCurveTo(-6,8,-8,4);ctx.closePath();ctx.fillStyle='#142d27';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle=color;ctx.font='700 9px Segoe UI';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c.owner===own.owner?'★':String(c.owner),0,0);ctx.restore();
  const box={x:p.x-11,y:p.y-12,w:22,h:25};mapHitTargets.push({...box,cell:c});occupiedLabels.push(box);return;
 }
 const size=(capital?34:22)/zoom,img=capital?cityArt:townArt;
 ctx.beginPath();ctx.ellipse(c.x,c.y+size*.2,size*.35,size*.14,0,0,7);ctx.fillStyle='#071c1955';ctx.fill();
 ctx.strokeStyle=color;ctx.lineWidth=1/zoom;ctx.stroke();
 if(img.complete&&img.naturalWidth)ctx.drawImage(img,c.x-size/2,c.y-size*.65,size,size);
 mapHitTargets.push({x:p.x-18,y:p.y-24,w:36,h:38,cell:c});
}
function draw(){
 if(!width||!territoryShapes.length)return;
 occupiedLabels=[];mapHitTargets=[];
 ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
 const sea=ctx.createRadialGradient(width*.5,height*.45,10,width*.5,height*.5,height*.65);sea.addColorStop(0,'#233d35');sea.addColorStop(1,'#0c211f');ctx.fillStyle=sea;ctx.fillRect(0,0,width,height);
 ctx.save();ctx.translate(width/2,height/2);ctx.scale(zoom,zoom);ctx.translate(-camera.x,-camera.y);
 const world=new Path2D();for(const [q,r] of [[R+.7,0],[0,R+.7],[-R-.7,R+.7],[-R-.7,0],[0,-R-.7],[R+.7,-R-.7]]){const p=pos(q,r);world.lineTo(p.x,p.y);}world.closePath();
 strokeShape(world,'#06191670',12);strokeShape(world,'#9da67a50',2);ctx.clip(world);
 ctx.fillStyle='#445641';ctx.fill(world);
 if(terrain.complete&&terrain.naturalWidth){ctx.save();ctx.globalAlpha=.5;ctx.drawImage(terrain,-W*35,-42*35,W*70,42*70);ctx.restore();}
 // All resource decoration is below political borders and settlements.
 for(const area of areas)if(!area.depleted)drawResource(area);
 for(const {owner,path} of territoryShapes){ctx.fillStyle=ownerColor(owner)+(owner===own.owner?'1c':'0d');ctx.fill(path);}
 if(zoom>=.22)for(const c of cells){if(!visible(c))continue;hex(c);ctx.strokeStyle=claims.get(c.id)?'#eee4b517':'#cdd7ab0d';ctx.lineWidth=.45/zoom;ctx.stroke();}
 for(const {owner,path} of territoryShapes){
  const chosen=selected&&claims.get(selected.id)===owner;
  strokeShape(path,'#0b2425c9',chosen?4:3.2);strokeShape(path,ownerColor(owner)+(chosen?'ff':'d0'),chosen?2:owner===own.owner?1.7:1.1);
 }
 for(const c of cells){
  if(!visible(c))continue;const t=tile(c);
  if(t.npc){ctx.fillStyle='#c7987e';ctx.beginPath();ctx.moveTo(c.x,c.y-3/zoom);ctx.lineTo(c.x+2/zoom,c.y+1/zoom);ctx.lineTo(c.x-2/zoom,c.y+1/zoom);ctx.closePath();ctx.fill();}
  else if(stage===1&&allCities.some(v=>v.id===c.id&&v.index===1)&&zoom>=.22&&villageArt.complete&&villageArt.naturalWidth)ctx.drawImage(villageArt,c.x-14/zoom,c.y-17/zoom,28/zoom,28/zoom);
 }
 for(const site of monumentSites){
  if(!visible(site,210))continue;const footprint=cells.filter(c=>distance(c,site)<=3),path=outline(footprint),art=site.id?landmarkArt:centralArt;
  ctx.fillStyle='#d3b76a22';ctx.fill(path);ctx.save();ctx.setLineDash([3/zoom,4/zoom]);strokeShape(path,'#d9bd78',1);ctx.restore();
  if(art.complete&&art.naturalWidth)ctx.drawImage(art,site.x-155,site.y-180,310,310);
  if(zoom>=.22)label(site.id?`Santuário ${site.id}`:'Coração do Mundo',site.x,site.y+145,{color:'#ebd298'});
 }
 for(const c of cities.values())if(visible(c))drawCity(c);
 // Claim labels are explicit; repeated palette colours never stand in for identity.
 for(const start of [own,...starts.filter(s=>s.owner!==own.owner)])if(visible(start)){
  if(zoom>=.22)label(start.owner===own.owner?'★ Seu império':`Império ${start.owner}`,start.x,start.y+30/zoom,{color:ownerColor(start.owner),target:start});
  else if(start.owner===own.owner)label('Seu império',start.x,start.y+23/zoom,{size:9,color:ownerColor(start.owner),target:start,force:true});
 }
 for(const area of areas){
  if(area.depleted||!visible(area.center))continue;const c=area.center;
  if(zoom<.22){
   const title=area.kind==='gold'?'◆ Ouro':'▧ Materiais';
   for(const [dx,dy] of [[0,0],[0,-22],[0,22],[-28,0],[28,0],[-24,-26],[24,-26],[-24,26],[24,26],[0,-43],[0,43],[-46,0],[46,0]]){
    if(label(title,c.x+dx/zoom,c.y+dy/zoom,{size:9,color:resourceColor(area),target:c,area:true})){
     if(dx||dy){ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+dx/zoom,c.y+(dy-Math.sign(dy)*10)/zoom);ctx.strokeStyle=resourceColor(area)+'90';ctx.lineWidth=.7/zoom;ctx.stroke();ctx.beginPath();ctx.arc(c.x,c.y,1.8/zoom,0,7);ctx.fillStyle=resourceColor(area);ctx.fill();}break;
    }
   }continue;
  }
  const size=38/zoom,img=area.kind==='gold'?mineArt:materialsArt;
  if(img.complete&&img.naturalWidth){ctx.save();ctx.shadowColor='#071b1980';ctx.shadowBlur=5;ctx.drawImage(img,c.x-size/2,c.y-size*.55,size,size);ctx.restore();}
  const sp=screenPoint(c);mapHitTargets.push({x:sp.x-20,y:sp.y-23,w:40,h:42,cell:c,area:true});
  label(area.name,c.x,c.y+29/zoom,{color:resourceColor(area),target:c,area:true});
 }
 if(selected){hex(selected);ctx.strokeStyle='#fff0bb';ctx.lineWidth=2/zoom;ctx.stroke();}
 ctx.restore();
 document.querySelector('#scale').textContent=`${cities.size} cidades`;
 document.querySelector('#minus').disabled=zoom<=min+.001;document.querySelector('#plus').disabled=zoom>=1.35;
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
 const active=areas.filter(a=>!a.depleted).length;
 document.querySelector('.hint strong').textContent=`20 impérios · ${active} grandes áreas`;
 document.querySelector('.hint small').textContent=active?'Brasões identificam reinos · toque para conhecer':'Recursos esgotados · as fronteiras permanecem';
}
for(const img of [terrain,cityArt,villageArt,materialsArt,mineArt,townArt])img.onload=draw;
const landmarkArt=new Image(),centralArt=new Image();landmarkArt.src='../../../public/landmarks/sanctuary-district-v1.png';centralArt.src='../../../public/landmarks/observatory-study-v1.png';landmarkArt.onload=centralArt.onload=draw;
const monumentSites=[[22,0],[0,22],[-22,22],[-22,0],[0,-22],[22,-22]].map(([q,r],i)=>({id:i+1,q,r,...pos(q,r)}));
monumentSites.push({id:0,q:0,r:0,...pos(0,0)});
rebuild();resize();
new ResizeObserver(resize).observe(main);
