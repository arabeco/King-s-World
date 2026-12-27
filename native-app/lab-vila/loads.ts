import setup from "./cargas.json";
import type { Kind, Piece } from "./layout";

type View={x:number;y:number;zoom:number};
type Region={x:number;y:number;pieces:Piece[]};
export const loadConfig=setup;
const {regionWidth,regionHeight,columns,perRegion,residentLimit}=setup;

export class VillageLoad {
  private regions=new Map<number,Region>();
  private reads=0;
  private builds=0;
  peak=0;
  constructor(readonly size:number) {}

  camera(frame:number):View{
    const p=frame/(setup.frames-1);
    if(!this.size)return {x:640+120*Math.sin(p*2*Math.PI),y:450+70*Math.cos(p*2*Math.PI),zoom:1.06+.36*Math.sin(p*Math.PI)};
    const regions=Math.ceil(this.size/perRegion);
    return {x:340+regionWidth*(Math.min(columns,regions)-.92)*p,
      y:220+Math.max(0,Math.ceil(regions/columns)-1)*regionHeight*p+130*Math.sin(p*Math.PI),
      zoom:.53+.83*Math.sin(p*Math.PI)};
  }

  visible(view:View,width:number,height:number){
    const left=Math.max(0,Math.floor((view.x-width/(2*view.zoom)-130)/regionWidth));
    const right=Math.min(columns-1,Math.floor((view.x+width/(2*view.zoom)+130)/regionWidth));
    const top=Math.max(0,Math.floor((view.y-height/(2*view.zoom)-170)/regionHeight));
    const bottom=Math.floor((view.y+height/(2*view.zoom)+170)/regionHeight);
    const visible:Region[]=[];
    for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
      const id=row*columns+col;
      if(id*perRegion>=this.size)continue;
      const cached=this.regions.get(id);
      if(cached){
        this.reads++;
        this.regions.delete(id);this.regions.set(id,cached);
        visible.push(cached);continue;
      }
      const region={x:col*regionWidth,y:row*regionHeight,pieces:[] as Piece[]};
      const length=Math.min(perRegion,this.size-id*perRegion);
      for(let i=0;i<length;i++){
        const x=region.x+42+(i%10)*69+((i*11+id*13)%22)-11;
        const y=region.y+31+Math.floor(i/10)*54+((i*7+id*3)%14)-7;
        region.pieces.push({x,y,id:id+":"+i,kind:setup.kinds[(i+id)%setup.kinds.length] as Kind,
          scale:.64+(i%5)*.055,facing:0});
      }
      this.builds++;
      this.regions.set(id,region);
      while(this.regions.size>residentLimit)this.regions.delete(this.regions.keys().next().value!);
      this.peak=Math.max(this.peak,this.regions.size);
      visible.push(region);
    }
    return visible;
  }
  stats(){return {hits:this.reads,builds:this.builds,peakRegions:this.peak,residentRegions:this.regions.size};}
}
