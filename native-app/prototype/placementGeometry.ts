import type { Cell } from "./valley";

export type FootprintBounds = {left:number;top:number;right:number;bottom:number};
export const placementSteps=128;

export function canonicalPlacement(position:Cell,snap=false):Cell{
  const units=snap?8:placementSteps;
  return {x:Math.round(position.x*units)/units,y:Math.round(position.y*units)/units};
}

export function isPlacementCoordinate(value:unknown):value is number{
  return typeof value==="number"&&Number.isSafeInteger(value*placementSteps);
}

export function recenterFootprint(origin:Cell,previous:Cell,next:Cell):Cell{
  return canonicalPlacement({x:origin.x+(previous.x-next.x)*.5,y:origin.y+(previous.y-next.y)*.5});
}

export function footprintBounds(origin:Cell,size:Cell):FootprintBounds{
  return {left:origin.x,top:origin.y,right:origin.x+size.x,bottom:origin.y+size.y};
}

/** Touching borders leave both footprints available. */
export function footprintsOverlap(a:FootprintBounds,b:FootprintBounds):boolean{
  return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
}

/** Enumerate integer lots with positive-area intersection. */
export function lotsTouched(bounds:FootprintBounds):Cell[]{
  const lots:Cell[]=[];
  for(let x=Math.floor(bounds.left);x<Math.ceil(bounds.right);x++){
    for(let y=Math.floor(bounds.top);y<Math.ceil(bounds.bottom);y++)lots.push({x,y});
  }
  return lots;
}

export function footprintInsideCircle(bounds:FootprintBounds,center:Cell,radius:number):boolean{
  const x=Math.max(Math.abs(bounds.left-center.x),Math.abs(bounds.right-center.x));
  const y=Math.max(Math.abs(bounds.top-center.y),Math.abs(bounds.bottom-center.y));
  return x*x+y*y<=radius*radius;
}
