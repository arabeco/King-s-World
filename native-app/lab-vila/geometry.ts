export type Point = {x:number;y:number};
export type Vec = [number,number,number?];
export type Kind = "house"|"shop"|"tree"|"fountain"|"stairs"|"bridge"|"shrub";
export type Piece = Point & {id:string;kind:Kind};
export type Terrain = {a:Point;b:Point;garden:boolean};
export const footprints:Record<Kind,[number,number]> = {
  house:[2.25,2.05],shop:[2.5,2.05],tree:[.55,.55],fountain:[1.2,1.2],
  stairs:[1.5,1.7],bridge:[4.4,1.45],shrub:[.55,.55],
};
export const riverAt=(y:number)=>25+Math.sin(y*.22)*1.1;
export const wet=(p:Point)=>Math.abs(p.x-riverAt(p.y))<1.65;
export function projection(angle:number,zoom:number,center:Point){
  const radians=angle*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians),q=Math.SQRT1_2;
  return {
    project([x,y,z=0]:Vec):Point{
      return {x:center.x+(x-y)*q*zoom,y:center.y+((x+y)*q*s-z*c)*zoom};
    },
    ground(p:Point):Point{
      const across=(p.x-center.x)/(q*zoom),depth=(p.y-center.y)/(q*s*zoom);
      return {x:(depth+across)/2,y:(depth-across)/2};
    },
  };
}
type Camera=ReturnType<typeof projection>;
export type Hit={piece:Piece;faces:Path2D[]};

export function paintVillage(ctx:CanvasRenderingContext2D,camera:Camera,pieces:Piece[],roads:Point[][],plots:Terrain[],
  active:string|undefined,ghost:Piece|undefined,valid:boolean,review:boolean){
  const {project}=camera;
  let faces:Path2D[]|undefined;
  function polygon(vertices:Vec[],fill:string,edge?:string){
    const path=new Path2D();
    vertices.forEach((point,i)=>{
      const {x,y}=project(point);
      if(i)path.lineTo(x,y);else path.moveTo(x,y);
    });
    path.closePath();
    ctx.fillStyle=fill;ctx.fill(path);
    if(edge){ctx.lineWidth=.85;ctx.strokeStyle=edge;ctx.stroke(path);}
    faces?.push(path);
  }
  function flat(x:number,y:number,w:number,d:number,z:number,color:string,edge?:string){
    polygon([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],color,edge);
  }
  function block(x:number,y:number,w:number,d:number,z:number,h:number,colors:[string,string,string]){
    const top=z+h;
    polygon([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,top],[x+w,y,top]],colors[1]);
    polygon([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,top],[x,y+d,top]],colors[2]);
    flat(x,y,w,d,top,colors[0]);
  }
  const level=(x:number,y:number)=>x>0&&x<36&&y>0&&y<28;
  const landscape=new Path2D();
  for(const [i,point] of ([[0,0],[36,0],[36,28],[0,28]] as Vec[]).entries()){
    const {x,y}=project(point);
    if(i)landscape.lineTo(x,y);else landscape.moveTo(x,y);
  }
  landscape.closePath();
  const sun=project([10,7]),shade=project([35,27]);
  const meadow=ctx.createLinearGradient(sun.x,sun.y,shade.x,shade.y);
  meadow.addColorStop(0,"#889e63");meadow.addColorStop(.48,"#7d955e");meadow.addColorStop(1,"#6a8759");
  ctx.fillStyle=meadow;ctx.fill(landscape);
  function river(width:number,color:string,z=0){
    const left:Vec[]=[],right:Vec[]=[];
    for(let i=0;i<=112;i++){
      const y=i/4,x=riverAt(y);
      left.push([x-width/2,y,z]);right.push([x+width/2,y,z]);
    }
    polygon([...left,...right.reverse()],color);
  }
  river(4.13,"#9e936d");river(3.35,"#437d71",.014);river(2.72,"#2b7169",.022);
  let seed=17300;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  for(let i=0;i<1450;i++){
    const x=rand()*36,y=rand()*28;
    const fromBank=Math.abs(x-riverAt(y));
    if(fromBank>2)flat(x,y,.07+rand()*.17,.09+rand()*.2,.005,i%3===0?"#8ca66a":"#6d8953");
    else if(fromBank<1.3&&i%5===0)flat(x,y,.24+rand()*.38,.035,.027,"#558d7c");
  }
  function pathGround(points:Point[],width:number,color:string,z:number){
    if(points.length<2)return;
    const joints=points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const size=Math.hypot(b.x-a.x,b.y-a.y)||1;
      return {x:(b.y-a.y)/size*width/2,y:-(b.x-a.x)/size*width/2,p};
    });
    const side=(sign:number):Vec[]=>joints.map(({p,x,y})=>[p.x+x*sign,p.y+y*sign,z]);
    polygon([...side(1),...side(-1).reverse()],color);
  }
  for(const road of roads){pathGround(road,.92,"#827853",.03);pathGround(road,.73,"#c5ad7f",.037);}
  for(const plot of plots){
    const x=Math.min(plot.a.x,plot.b.x),y=Math.min(plot.a.y,plot.b.y);
    const w=Math.abs(plot.a.x-plot.b.x),d=Math.abs(plot.a.y-plot.b.y);
    if(w<.12||d<.12)continue;
    block(x,y,w,d,0,.07,plot.garden?["#647c48","#4b593a","#554a33"]:["#bba482","#7d6b4e","#9b8460"]);
    if(plot.garden){
      for(let u=x+.2;u<x+w-.15;u+=.36)for(let v=y+.16;v<y+d-.13;v+=.4){
        flat(u,v,.16,.15,.11,"#90a563");
        if(rand()>.45)flat(u+.07,v+.04,.08,.08,.15,rand()>.5?"#dfae91":"#f2d39b");
      }
    }else{
      for(let u=x+.06;u<x+w-.05;u+=.38)for(let v=y+.06;v<y+d-.05;v+=.31){
        const shade=rand();
        flat(u,v,Math.min(w+x-u,.33),Math.min(d+y-v,.27),.078,shade>.7?"#d2b790":shade<.25?"#9f8969":"#bea483");
      }
    }
  }
  function house(p:Piece,isShop:boolean){
    const [w,d]=footprints[p.kind],x=p.x-w/2,y=p.y-d/2,eave=isShop?1.41:1.83;
    const z=.17;
    block(x-.12,y-.12,w+.24,d+.24,.01,z,["#a39070","#6e604f","#997d5c"]);
    block(x,y,w,d,z,eave,["#bca386","#9d8667","#dfc2a0"]);
    const high=z+eave+.8, rim=z+eave-.01,back=y-.16,front=y+d+.17;
    const l=x-.2,r=x+w+.2,m=x+w/2;
    polygon([[x,y+d,rim],[x+w,y+d,rim],[m,y+d,high]],"#dfc2a0");
    const tiles=isShop?["#7d6c58","#9b8062"]:p.id.endsWith("3")?["#496275","#607986"]:["#864e3d","#a96148"];
    polygon([[l,back,rim],[m,back,high],[m,front,high],[l,front,rim]],tiles[1],"#6f5246");
    polygon([[m,back,high],[r,back,rim],[r,front,rim],[m,front,high]],tiles[0],"#583e35");
    for(let i=1;i<7;i++){
      const t=i/7,u=m+(r-m)*t,v=m+(l-m)*t,zline=high+(rim-high)*t;
      const bands=[[u,"#69534ba6"],[v,"#573c2c75"]] as const;
      for(const [a,color] of bands)polygon([[a,back,zline],[a+.014,back,zline],[a+.014,front,zline],[a,front,zline]],color);
    }
    const facade=y+d+.012;
    for(const u of [x+.04,x+w*.43,x+w-.09])polygon([[u,facade,z],[u+.06,facade,z],[u+.06,facade,rim],[u,facade,rim]],"#735943");
    polygon([[x+.24,facade,z],[x+.69,facade,z],[x+.69,facade,z+.78],[x+.24,facade,z+.78]],"#684d39");
    for(const u of [x+w*.55,x+w*.79]){
      polygon([[u,facade,z+.62],[u+.23,facade,z+.62],[u+.23,facade,z+.98],[u,facade,z+.98]],"#f0b16a","#7d6045");
    }
    if(isShop)for(let i=0;i<7;i++){
      const u=x+.14+i*w*.102;
      polygon([[u,facade,z+1.11],[u+w*.103,facade,z+1.11],[u+w*.103,facade+.46,z+.89],[u,facade+.46,z+.89]],i%2?"#e8c9a0":"#98554e");
    }
    block(x+.23,y+d,.54,.23,.01,.13,["#c3ab86","#8e785c","#9c8365"]);
  }
  function cylinder(p:Point,r:number,z:number,colors:[string,string,string]){
    const h=.22,points=(top:number):Vec[]=>Array.from({length:16},(_,i)=>[p.x+r*Math.cos(i*Math.PI/8),p.y+r*Math.sin(i*Math.PI/8),top]);
    const bottom=points(z),top=points(z+h);
    for(let i=0;i<8;i++)polygon([bottom[i],bottom[i+1],top[i+1],top[i]],colors[1+i%2]);
    polygon(top,colors[0]);
  }
  function item(p:Piece){
    switch(p.kind){
      case "house":case "shop":house(p,p.kind==="shop");break;
      case "bridge":{
        const [width,depth]=footprints.bridge;
        for(let i=0;i<11;i++){
          const t=i/10,z=.08+.62*Math.sin(t*Math.PI),x=p.x-width/2+i*width/11;
          block(x,p.y-depth/2,width/11+.01,depth,i===0||i===10?0:z-.15,z-(i===0||i===10?0:z-.15),["#c4ad84","#8a7358","#9e8464"]);
          for(const edge of [-1,1])block(x,p.y+edge*(depth/2-.09)-.07,width/11+.01,.14,z,.15,["#cfb896","#8e785a","#ab8a68"]);
        }
        break;
      }
      case "stairs":
        block(p.x-.75,p.y-1.53,1.5,.68,0,.54,["#c9b188","#927c5d","#a79070"]);
        for(let i=0;i<6;i++)block(p.x-.75,p.y+.84-(i+1)*.28,1.5,.28,0,.09*(i+1),["#c9b188","#927c5d","#a79070"]);
        break;
      case "fountain":
        cylinder(p,.64,.04,["#cdb797","#958465","#ac9373"]);
        cylinder(p,.48,.073,["#4e8c80","#739a89","#638f83"]);
        block(p.x-.11,p.y-.11,.22,.22,.24,.58,["#d1b28c","#998568","#af987a"]);
        break;
      case "tree":case "shrub":{
        const tall=p.kind==="tree",r=tall?.66:.23,z=tall?.67:.15;
        if(tall)block(p.x-.09,p.y-.09,.18,.18,0,.88,["#8b704f","#64523c","#8b6f4a"]);
        const colors=["#6b844d","#789452","#8da25b","#93a866","#7f9857","#6c8b4e","#617f49","#65804c"];
        for(const [dx,dy,height,scale] of [[.24,-.18,z,.85],[-.24,.16,z+.16,1],[.15,.18,z+.28,.91],[0,0,z+(tall?.53:.16),.72]]){
          const x=p.x+dx*r,y=p.y+dy*r,reach=r*scale;
          const ring:Vec[]=Array.from({length:8},(_,i)=>[x+reach*Math.cos(i*Math.PI/4),y+reach*Math.sin(i*Math.PI/4),height]);
          for(let i=0;i<8;i++)polygon([ring[i],ring[(i+1)%8],[x-.12*reach,y-.1*reach,height+reach*.61]],colors[i]);
        }
        break;
      }
    }
  }
  const hits:Hit[]=[];
  const ordered=[...pieces.filter(p=>p.id!==ghost?.id),...(ghost?[ghost]:[])].sort((a,b)=>a.x+a.y-b.x-b.y);
  for(const p of ordered){
    const [w,d]=footprints[p.kind];
    if(!level(p.x,p.y))continue;
    const selected=p.id===active, building=p.kind==="house"||p.kind==="shop";
    if(p.kind!=="bridge")flat(p.x-w*.45,p.y-d*.31,w*.94,d*.94,.09,"#3b48394c");
    if(selected||p===ghost)flat(p.x-w/2-.08,p.y-d/2-.08,w+.16,d+.16,.11,valid?"#e5cf7ba1":"#bc7960bc");
    ctx.globalAlpha=p===ghost?.65:review&&building&&!selected?.30:1;
    faces=[];
    item(p);
    if(p!==ghost)hits.push({piece:p,faces});
    faces=undefined;
    ctx.globalAlpha=1;
  }
  return hits;
}
