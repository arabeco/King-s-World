export type ValleySeed={version:1|2|3;seed:string};
export const extendedValleySize=128;
export const valleyRegionSize=24;

export function readValleySeed(value:unknown):ValleySeed|undefined {
  if(!value||typeof value!=="object")return;
  const {version,seed}=value as Partial<ValleySeed>;
  if((version!==1&&version!==2&&version!==3)||typeof seed!=="string"||!/^[a-z0-9-]{1,24}$/.test(seed))return;
  return {version,seed};
}

export function seedHash(text:string) {
  let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
  return hash>>>0;
}

export function woodlandField(x:number,y:number,phase:number) {
  const plains=Math.sin(x/61+y/56+phase)*.18+Math.cos(x/86-y/29-phase)*.14;
  const woods=Math.sin(x/22+y/17+phase)*.17+Math.sin(x/37-y/26+phase)*.13;
  const breaks=Math.sin(y/13+x/18+phase)*.09;
  return Math.min(.98,Math.max(.08,.49+plains+woods+breaks));
}

export function valleyLandscape(seed:string) {
  const phase=seedHash(seed)/4294967296*2*Math.PI;
  const landmarks=[
    {x:15,y:90,rx:15,ry:22,kind:"grove"},
    {x:66,y:53,rx:14,ry:22,kind:"grove"},
    {x:111,y:76,rx:18,ry:13,kind:"grove"},
    {x:97,y:23,rx:15,ry:17,kind:"hill"},
    {x:48,y:113,rx:17,ry:13,kind:"hill"},
    {x:28,y:53,rx:15,ry:13,kind:"meadow"},
    {x:90,y:99,rx:15,ry:15,kind:"meadow"},
    {x:7,y:31,rx:8,ry:9,kind:"grove"},
    {x:33,y:5,rx:10,ry:7,kind:"hill"},
    {x:10,y:36,rx:8,ry:7,kind:"meadow"},
    {x:5,y:7,rx:8,ry:8,kind:"grove"},
    {x:31,y:9,rx:8,ry:5,kind:"meadow"},
    {x:37,y:22,rx:7,ry:10,kind:"grove"},
    {x:5,y:25,rx:6,ry:8,kind:"hill"},
  ].map((feature,index)=>({...feature,x:feature.x+Math.sin(phase+index*2)*4,
    y:feature.y+Math.cos(phase-index*2.3)*4}));
  const strength=(x:number,y:number,kind:string)=>{
    let value=0;
    for(const site of landmarks){
      if(site.kind!==kind)continue;
      const dx=(x-site.x)/site.rx,dy=(y-site.y)/site.ry;
      value=Math.max(value,1-dx*dx-dy*dy);
    }
    return value;
  };
  return {phase,landmarks,canopy(x:number,y:number){
    return Math.max(0,Math.min(1,woodlandField(x,y,phase)*.78+.56*strength(x,y,"grove")-.37*strength(x,y,"meadow")));
  }};
}

export function valleyGeography(input:ValleySeed) {
  const hash=seedHash(input.seed);
  const profile=hash%3;
  return {
    riverHalf:[1.07,1.65,2.02][profile],
    meander:[1.55,2.26,1.12][profile],
    rhythm:.24+((hash>>>8)%7)*.014,
    phase:((hash>>>16)%17)*.09,
    capitalShift:(hash>>>11)%2===0?5:6,
    woodland:[.26,.47,.61][profile],
    lake:{
      x:47+((hash>>>7)%8),
      y:3.85+((hash>>>13)%3)*.34,
      rx:[3.6,5.35,4.65][profile],
      ry:[2.35,3.25,2.8][profile],
    },
  };
}

export const publishedGeography=(seed:ValleySeed)=> {
  const hash=seedHash(seed.seed);
  const profile=hash%3;
  return {
    width:[1.95,1.6,.95][profile],
    drift:[1.9,2.8,1.3][profile],
    phase:((hash>>>9)%360)*Math.PI/180,
    lake:{x:46+((hash>>>12)%10),y:4+((hash>>>17)%7),rx:[5.4,3.25,2.45][profile],ry:[3.5,2,1.65][profile]},
  };
};

export function extendedValley(seed: ValleySeed) {
  const phase=seedHash(seed.seed)/4294967296*2*Math.PI;
  return {
    phase,
    river(y:number) {
      return {center:48+10*Math.sin(y/16+phase)+6*Math.cos(y/9-phase),
        half:2.6+.77*Math.cos(y/11+phase)+.39*Math.sin(y/4)};
    },
    lakes:[
      {x:94+4*Math.sin(phase),y:58+5*Math.cos(phase),rx:11,ry:8,phase,ragged:.17},
      {x:29+3*Math.cos(phase),y:104+4*Math.sin(phase),rx:8,ry:6,phase:phase+2,ragged:.19},
    ],
  };
}
