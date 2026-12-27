import type { Cell } from "./valley";

export type ValleyStream={start:number;end:number;axis:(x:number)=>number;half:(x:number)=>number};
export type ValleyLake=Cell & {rx:number;ry:number;phase:number;ragged:number};
export function lakeEdge(lake:ValleyLake,angle:number){
  return 1+lake.ragged*(.6*Math.sin(3*angle+lake.phase)+.28*Math.cos(5*angle-lake.phase)+.12*Math.sin(8*angle));
}

export function sharedWater(version:number,phase:number,width:number,unit:(x:number,y:number,salt:number)=>number) {
  const layout=Math.floor(phase*3/(Math.PI*2));
  const river=version===1?(x:number)=>150+19*Math.sin(x/27+phase)+17*Math.sin(x/59+phase*.8)+8*Math.cos(x/30-phase):
    (x:number)=>150+(layout===1?.095:-.06)*(x-width/2)+25*Math.sin(x/(34+layout*8)+phase)+12*Math.sin(x/21+phase*.8);
  const half=(x:number)=>5.7+1.7*Math.cos(x/24+phase)+.7*Math.sin(x/10);
  const streams:ValleyStream[]=[{start:-2,end:width+2,axis:river,half}];
  if(version>=2)for(let i=0;i<(layout===2?2:1);i++){
    const mouth=(i?385:145)+Math.round((unit(0,i,80)-.5)*68);
    const distance=86+i*15;
    const side=(layout+i)%2?-1:1;
    const start=i?mouth:mouth-distance,end=i?mouth+distance:mouth;
    streams.push({start,end,axis:x=>{
      const t=Math.abs(x-mouth)/distance;
      return river(mouth)+(river(x)-river(mouth))*.28*t+side*t*(94+12*Math.sin(t*9+phase));
    },half:x=>1.55+1.05*(1-Math.abs(x-mouth)/distance)+.36*Math.cos(x/7+phase)});
  }
  const lakes:ValleyLake[]=version===1?[71,246,427].map((x,i)=>({x,y:river(x)+(i%2?1:-1)*5,
    rx:13+i*2,ry:10+i*1.5,phase:0,ragged:0})):[];
  if(version>=2)for(let i=0;i<3;i++){
    for(let attempt=0;attempt<12;attempt++){
      const x=65+i*186+Math.round((unit(i,attempt,84)-.5)*83);
      const upper=(i+layout)%2===0;
      const y=(upper?49:251)+Math.round((unit(i,attempt,85)-.5)*44);
      const rx=10+unit(i,attempt,86)*10,ry=7+unit(i,attempt,87)*7;
      const nearStream=streams.some(stream=>{
        const start=Math.max(x-rx*1.3-4,stream.start),end=Math.min(x+rx*1.3+4,stream.end);
        for(let sample=start;sample<=end;sample+=2)if(Math.abs(y-stream.axis(sample))<ry*1.3+stream.half(sample)+6)return true;
        return false;
      });
      if(nearStream)continue;
      lakes.push({x,y,rx,ry,phase:unit(x,y,82)*6.28,ragged:.22+unit(x,y,83)*.1});break;
    }
  }
  const wet=(x:number,y:number,buffer=0)=>streams.some(stream=>x>=stream.start-buffer&&x<=stream.end+buffer&&
    Math.abs(y-stream.axis(Math.min(stream.end,Math.max(stream.start,x))))<=stream.half(x)+buffer)||
    lakes.some(lake=>{
      const dx=(x-lake.x)/(lake.rx+buffer),dy=(y-lake.y)/(lake.ry+buffer);
      return Math.hypot(dx,dy)<=lakeEdge(lake,Math.atan2(dy,dx));
    });
  return {river,width:half,streams,lakes,wet};
}

