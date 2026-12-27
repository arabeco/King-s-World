import { geographyKey,project,riverBank,SIZE,type Cell,type Piece } from "./valley";

export const finishBlock={minX:19,maxX:25,minY:16,maxY:22};
export const isFinishBlock=({x,y}:Cell)=>x>=finishBlock.minX&&x<=finishBlock.maxX&&y>=finishBlock.minY&&y<=finishBlock.maxY;
const houses=new Set<Piece["kind"]>(["house","townhouse","noblehouse","tavern","forge","market","stall","guildhall"]);
export const receivesPaintedLight=(piece:Piece)=>isFinishBlock(piece)&&houses.has(piece.kind);

function shape(points:Cell[]){
  const path=new Path2D();
  points.forEach(({x,y},i)=>i?path.lineTo(x,y):path.moveTo(x,y));
  path.closePath();
  return path;
}

type Bank={bounds:{left:number;right:number;top:number;bottom:number};foot:Path2D;bank:Path2D;edge:Path2D;stone:Path2D;ground:Path2D;glint:Path2D;rubble:Path2D};
let banks:{key:string;strips:Bank[]}|undefined;

function buildBanks(){
  const strips:Bank[]=[];
  for(let y0=-24;y0<SIZE+16;y0+=6)for(const side of [-1,1] as const){
    const samples=Array.from({length:49},(_,i)=>y0+i/8);
    const power=(y:number)=>.43+.31*Math.sin(y*.51+side)+.19*Math.cos(y*1.57)+.09*Math.sin(y*3.17);
    const edge=(y:number,d:number,h=0)=>{
      const p=project(riverBank(y,side)+side*d,y);
      return {x:p.x,y:p.y-h};
    };
    const base=samples.map(y=>edge(y,0));
    const ridge=samples.map(y=>edge(y,.16+power(y)*.42,3+power(y)*8));
    const turf=samples.map(y=>edge(y,.40+power(y)*.65,5+power(y)*10));
    const ground=samples.map(y=>edge(y,.66+power(y)*1.23));
    const points=[...base,...ridge,...ground];
    const shadow=new Path2D(),stones=new Path2D(),glint=new Path2D(),rubble=new Path2D();
    for(let y=y0+.1;y<y0+6;y+=.17){
      const wave=Math.sin(y*18.6+side);
      const shelf=power(y);
      if(wave<.13||shelf<.19)continue;
      const x=.08+(1+Math.cos(y*9))*(.09+shelf*.11);
      const p=edge(y,x,1.5+shelf*4);
      const radius=1.2+(1+wave)*(1.2+shelf*2.5);
      if(wave>.7&&shelf>.52){
        const q=edge(y+.07,x+.14,2+shelf*7);
        rubble.moveTo(q.x-radius*.52,q.y+1);rubble.lineTo(q.x-radius*.12,q.y-radius*.56);
        rubble.lineTo(q.x+radius*.73,q.y-radius*.14);rubble.lineTo(q.x+radius*.53,q.y+radius*.36);rubble.closePath();
      }
      stones.moveTo(p.x+radius,p.y);stones.ellipse(p.x,p.y,radius,radius*.39,-.26,0,2*Math.PI);
      shadow.moveTo(p.x+radius,p.y+1);shadow.ellipse(p.x,p.y+1,radius,radius*.49,-.26,0,2*Math.PI);
      const shimmer=edge(y,-.10-Math.abs(Math.cos(y*5.1))*.15);
      glint.moveTo(shimmer.x-2,shimmer.y);glint.lineTo(shimmer.x+1.6+wave*3,shimmer.y+.7);
    }
    strips.push({bounds:{left:Math.min(...points.map(p=>p.x))-9,right:Math.max(...points.map(p=>p.x))+9,
      top:Math.min(...points.map(p=>p.y))-9,bottom:Math.max(...points.map(p=>p.y))+9},
      foot:shape([...base,...ground.slice().reverse()]),bank:shape([...base,...ridge.slice().reverse()]),
      edge:shape([...ridge,...turf.slice().reverse()]),stone:stones,ground:shadow,glint,rubble});
  }
  return strips;
}

export function drawCarvedBanks(ctx:CanvasRenderingContext2D,left:number,top:number,right:number,bottom:number,dirt:CanvasPattern|string){
  if(banks?.key!==geographyKey)banks={key:geographyKey,strips:buildBanks()};
  const visible=banks.strips.filter(({bounds:b})=>b.left<right&&b.right>left&&b.top<bottom&&b.bottom>top);
  ctx.fillStyle="#3f623e80";for(const b of visible)ctx.fill(b.foot);
  ctx.fillStyle="#77674d";for(const b of visible)ctx.fill(b.bank);
  ctx.save();
  ctx.globalAlpha=.32;ctx.fillStyle=dirt;for(const b of visible)ctx.fill(b.bank);
  ctx.restore();
  ctx.fillStyle="#849363c8";for(const b of visible)ctx.fill(b.edge);
  ctx.fillStyle="#433f2e9e";for(const b of visible)ctx.fill(b.ground);
  ctx.fillStyle="#b5a281a6";for(const b of visible)ctx.fill(b.stone);
  ctx.fillStyle="#c4af87cb";for(const b of visible)ctx.fill(b.rubble);
  ctx.strokeStyle="#d6ead268";ctx.lineWidth=.9;for(const b of visible)ctx.stroke(b.glint);
}
