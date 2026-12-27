import type { City } from "./cities";
import type { CityAtlas } from "./sharedValleyReign";
import { project } from "./valley";

export type AtlasCity={city:City;atlas?:CityAtlas;opacity:number};
const tones=["#ae7048","#b66748","#69848a","#4a606e","#e4bb67"];
const wallTones=["#8c7851","#9b8964","#c9b89a","#cbbfa6","#e8d5a2"];
const limit=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

function drawAtlasCity(ctx:CanvasRenderingContext2D,{city,atlas,opacity}:AtlasCity,scale:number) {
  if(opacity<=0)return;
  const center=project(city.center.x,city.center.y);
  const count=atlas?.count??0;
  const index=Math.max(0,["rustic","prosperous","noble","royal","imperial"].indexOf(atlas?.luxury??"rustic"));
  const radius=city.wall.radius;
  const floor=Math.sqrt(Math.min(1,.18+count/220));
  ctx.save();
  ctx.globalAlpha*=opacity;
  ctx.fillStyle="#263c2648";
  ctx.beginPath();ctx.ellipse(center.x+32,center.y+30,radius*51,radius*25,0,0,2*Math.PI);ctx.fill();
  ctx.fillStyle="#74875c";
  ctx.beginPath();ctx.ellipse(center.x,center.y,radius*50,radius*25,0,0,2*Math.PI);ctx.fill();
  ctx.fillStyle=count>65?"#dbca9c":"#abac78";
  ctx.beginPath();ctx.ellipse(center.x,center.y,radius*48*floor,radius*23.5*floor,0,0,2*Math.PI);ctx.fill();
  ctx.strokeStyle=index?"#6f624b":"#61583d";ctx.lineWidth=limit(.85/scale,7,26);
  ctx.beginPath();ctx.ellipse(center.x,center.y+10,radius*49,radius*24.5,0,0,2*Math.PI);ctx.stroke();
  ctx.strokeStyle=wallTones[index];ctx.lineWidth=limit(.7/scale,5,22);ctx.stroke();

  if(atlas){
    const roofs=atlas.roofs.slice().sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
    for(const [x,y,width,depth,material,landmark] of roofs){
      const p=project(city.center.x+x+width/2,city.center.y+y+depth/2);
      const half=limit((width+depth)*13,landmark?27:17,110);
      const rise=(landmark===2?94:landmark?44:22)+material*4;
      ctx.fillStyle=wallTones[material]??wallTones[0];
      ctx.fillRect(p.x-half*.72,p.y-rise,half*1.44,rise);
      ctx.fillStyle=tones[material]??tones[0];
      ctx.beginPath();ctx.moveTo(p.x-half,p.y-rise);ctx.lineTo(p.x,p.y-rise-half*.46);
      ctx.lineTo(p.x+half,p.y-rise);ctx.lineTo(p.x,p.y-rise+half*.42);ctx.closePath();ctx.fill();
      if(landmark===2){
        ctx.fillStyle=wallTones[material]??wallTones[0];
        for(const offset of [-.61,.54]){
          ctx.fillRect(p.x+half*offset-12,p.y-rise*1.25,24,rise*.98);
          ctx.fillStyle=tones[material]??tones[0];
          ctx.beginPath();ctx.moveTo(p.x+half*offset-17,p.y-rise*1.22);
          ctx.lineTo(p.x+half*offset,p.y-rise*1.53);ctx.lineTo(p.x+half*offset+17,p.y-rise*1.22);ctx.fill();
          ctx.fillStyle=wallTones[material]??wallTones[0];
        }
      }
    }
  }
  ctx.restore();
}

const stamps=new WeakMap<CityAtlas,HTMLCanvasElement>();
export function paintAtlasCity(ctx:CanvasRenderingContext2D,item:AtlasCity,scale:number) {
  if(!item.atlas||scale>.19){drawAtlasCity(ctx,item,scale);return;}
  let stamp=stamps.get(item.atlas);
  const center=project(item.city.center.x,item.city.center.y);
  const extent={left:-780,top:-570,width:1560,height:960};
  if(!stamp){
    stamp=document.createElement("canvas");
    stamp.width=203;stamp.height=125;
    const paint=stamp.getContext("2d");
    if(!paint){drawAtlasCity(ctx,item,scale);return;}
    const sx=stamp.width/extent.width,sy=stamp.height/extent.height;
    paint.setTransform(sx,0,0,sy,-(center.x+extent.left)*sx,-(center.y+extent.top)*sy);
    drawAtlasCity(paint,{...item,opacity:1},.047);
    stamps.set(item.atlas,stamp);
  }
  ctx.save();ctx.globalAlpha*=item.opacity;
  ctx.drawImage(stamp,center.x+extent.left,center.y+extent.top,extent.width,extent.height);
  ctx.restore();
}
