import type { ValleySeed } from "./valleyGeography";
import { HALF_HEIGHT, HALF_WIDTH, SIZE, isBridgeKind, isRoad, key, project, riverBank, withValleyGeography,
  type Camera, type Cell, type Piece } from "./valley";
import { gridRoadVisible, sampleRoad, type RoadPoint, type TerritoryRoad } from "./territorialRoads";
import type { City } from "./cities";
import { curveSamples, type UrbanStroke } from "./urbanCurves";

export type AmbientLayer = "water" | "walkers" | "carts" | "wind" | "smoke";
export type AmbientScene = {chimneys: Cell[]; flags: {point: Cell; color: string}[]; groves: Cell[]};

const qualities = {
  light: {interval:167, pixels:240000, walkers:4, carts:1, smoke:3, wind:5, stride:.96},
  balanced: {interval:100, pixels:420000, walkers:8, carts:2, smoke:5, wind:10, stride:.59},
  rich: {interval:67, pixels:570000, walkers:11, carts:2, smoke:7, wind:14, stride:.49},
} as const;
const districts = new Set(["market", "stall", "plaza", "forge", "sawmill", "hall", "mill"]);

const frames = import.meta.glob<string>("./art/ambient/*.webp", {eager: true, query: "?url", import: "default"});
let actors: {walking: HTMLImageElement[]; transport: HTMLImageElement[]} | undefined;

function cycle(name: string) {
  return ["a", "b", "c", "d"].flatMap(frame => {
    const src = frames["./art/ambient/" + name + "-" + frame + ".webp"];
    if (!src) return [];
    const sprite = new Image();
    sprite.src = src;
    return [sprite];
  });
}

function paths(pieces: Piece[], roads: TerritoryRoad[], anchors: RoadPoint[], places: City[], streetsDrawn:UrbanStroke[]) {
  const streets = pieces.filter(piece => isRoad(piece.kind) && gridRoadVisible(piece, anchors, places));
  const pavement = new Set(streets.map(key));
  const busy = new Set<string>();
  for (const piece of pieces) if (districts.has(piece.kind)) {
    for (let dx=-2; dx<=2; dx++) for (let dy=-2; dy<=2; dy++) {
      busy.add(key({x:piece.x+dx,y:piece.y+dy}));
    }
  }
  const walks = streets
    .filter(piece => busy.has(key(piece)) ? (piece.x + piece.y) % 2 === 0 : (piece.x * 13 + piece.y * 7) % 8 === 0)
    .sort((a,b) => Number(busy.has(key(b)))-Number(busy.has(key(a))))
    .flatMap(({x,y}) => {
      const directions = [{x:1,y:0},{x:0,y:1}];
      return directions.flatMap(direction => {
        if (!pavement.has(key({x:x+direction.x,y:y+direction.y}))) return [];
        const cells = [{x:x+.5,y:y+.5}];
        for (let i=1; i<=4 && pavement.has(key({x:x+i*direction.x,y:y+i*direction.y})); i++) {
          cells.push({x:x+.5+i*direction.x,y:y+.5+i*direction.y});
        }
        const lane = busy.has(key({x,y})) ? .12 : .04;
        return [cells.map(point => project(point.x+direction.y*lane, point.y-direction.x*lane))];
      });
    });
  const wagons = roads.map(route => sampleRoad(route.points, anchors)
    .map(point => project(point.x, point.y))).filter(points => points.length > 1);
  const curved=streetsDrawn.flatMap(street=>{
    const points=curveSamples(street.points);
    const tracks:Cell[][]=[];
    for(let i=0;i+1<points.length;i+=48)tracks.push(points.slice(i,i+49).map(point=>project(point.x,point.y)));
    return tracks;
  });
  return {walks:[...curved,...walks],wagons};
}

export function valleyAmbient(canvas: HTMLCanvasElement, pieces: Piece[], roads: TerritoryRoad[], anchors: RoadPoint[],
  places: City[], camera: () => Camera, moving: () => boolean, isObscured: (point: Cell) => boolean, scene: AmbientScene,
  audit?: {layers: AmbientLayer[]; sample: (duration: number, quality: keyof typeof qualities) => void},valleySeed?:ValleySeed,
  localActivity?:{streets:UrbanStroke[]}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const memory = (navigator as Navigator & {deviceMemory?: number}).deviceMemory;
  const cores = navigator.hardwareConcurrency;
  const preferred = (cores > 0 && cores <= 4) || (memory && memory <= 4) ? "light" :
    cores >= 8 && (!memory || memory >= 8) ? "rich" : "balanced";
  let quality: keyof typeof qualities = localActivity?"light":preferred;
  let costly = 0, lastFrame = 0;
  const enabled = (layer: AmbientLayer) => localActivity
    ? layer==="walkers"||layer==="carts"
    : !audit || audit.layers.includes(layer);
  const {walking, transport} = actors ??= {walking: cycle("walker"), transport: cycle("cart")};
  const {walks,wagons} = paths(pieces,roads,anchors,places,localActivity?.streets??[]);
  const bridges = pieces.filter(piece => isBridgeKind(piece.kind));
  const actorZoom=localActivity?.58:.65;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let painted = false;
  const clear = () => {
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  function frame() { withValleyGeography(valleySeed,drawFrame); }

  function drawFrame() {
    if (document.hidden || motion.matches) return;
    const start = performance.now();
    const settings = qualities[quality];
    timer = setTimeout(frame, settings.interval);
    const view = camera();
    if (view.zoom < (localActivity ? actorZoom : .42) || moving()) {
      if (painted) clear();
      painted = false;
      lastFrame = 0;
      return;
    }
    const graphics = ctx!;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(1, Math.sqrt(settings.pixels / (width * height)));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    clear();
    graphics.setTransform(view.zoom*density, 0, 0, view.zoom*density,
      w/2-view.x*view.zoom*density, h/2-view.y*view.zoom*density);
    const marginX = width / (2*view.zoom), marginY = height / (2*view.zoom);
    const visible = (point: Cell) => Math.abs(point.x-view.x) < marginX + 15 && Math.abs(point.y-view.y) < marginY + 30;
    const time = performance.now()/1000;
    painted = true;
    const baseY = (view.y/HALF_HEIGHT-view.x/HALF_WIDTH)/2;
    const reach = (marginY/HALF_HEIGHT+marginX/HALF_WIDTH)/2;
    const stride = settings.stride;
    graphics.strokeStyle = "#e0fff0";
    if (enabled("water")) for (let i=Math.floor((baseY-reach)/stride); i<(baseY+reach)/stride; i++) {
      const cycle = (time*.34 + Math.abs(Math.sin(i*44.431))) % 1;
      const y = i*stride + cycle*stride;
      if (y < -12 || y > SIZE+12 || bridges.some(bridge => Math.abs(y-bridge.y-.5)<.7)) continue;
      const left = riverBank(y,-1), right = riverBank(y,1);
      const point = project(left + (right-left)*(.24+.48*Math.abs(Math.sin(i*51.4))),y);
      if (!visible(point)) continue;
      const next = project(riverBank(y+.16,-1)+(right-left)*(.24+.48*Math.abs(Math.sin(i*51.4))), y+.16);
      graphics.globalAlpha = .36 * Math.sin(cycle*Math.PI);
      graphics.lineWidth = .9 + cycle * .45;
      graphics.lineCap = "round";
      graphics.beginPath();
      graphics.moveTo(point.x,point.y);
      graphics.quadraticCurveTo((point.x+next.x)/2+1,(point.y+next.y)/2+1,next.x,next.y);
      graphics.stroke();
    }
    if (view.zoom >= .57 && enabled("wind")) {
      let count = 0;
      for (const {point,color} of scene.flags) {
        if (!visible(point) || isObscured({x:point.x,y:point.y-13})) continue;
        if (count++ >= settings.wind) break;
        const lift = Math.sin(time*2.8+point.x*.07);
        graphics.globalAlpha = 1;
        graphics.fillStyle = "#725038";
        graphics.fillRect(point.x-.7,point.y-22,1.4,22);
        graphics.fillStyle = color;
        graphics.beginPath();
        graphics.moveTo(point.x,point.y-21);
        graphics.quadraticCurveTo(point.x+6,point.y-23+lift,point.x+13,point.y-18+lift*2);
        graphics.lineTo(point.x+9,point.y-15+lift*2);
        graphics.lineTo(point.x+12,point.y-11+lift*2);
        graphics.quadraticCurveTo(point.x+7,point.y-15,point.x,point.y-13);
        graphics.fill();
      }
      graphics.lineWidth = .8;
      graphics.strokeStyle = "#bac36c";
      graphics.globalAlpha = .57;
      count = 0;
      for (const point of scene.groves) {
        if (!visible(point)) continue;
        if (count++ >= settings.wind) break;
        const wave = Math.sin(time*2+point.x*.1)*2;
        graphics.beginPath();
        for (let i=-1;i<=1;i++) {
          graphics.moveTo(point.x+i*2, point.y);
          graphics.quadraticCurveTo(point.x+i*2+.6,point.y-3,point.x+i*3+wave,point.y-5-Math.abs(i)*2);
        }
        graphics.stroke();
      }
    }
    if (view.zoom >= actorZoom) {
      let emitters = 0;
      if (enabled("smoke")) for (const [index, chimney] of scene.chimneys.entries()) {
        if (!visible(chimney)) continue;
        if (emitters++ >= settings.smoke) break;
        const heat = .76 + .24 * Math.sin(index * 1.6);
        for (let puff = 0; puff < 4; puff++) {
          const phase = (time * (.2 + heat*.14) + puff / 4 + index * .31) % 1;
          const radius = 1.5 + phase * (3 + 3*heat);
          graphics.fillStyle = "#eceddf";
          graphics.globalAlpha = .15 * (1-phase) * Math.min(1, phase * 8);
          graphics.beginPath();
          graphics.ellipse(chimney.x + phase * phase * 9, chimney.y - 18 * phase, radius * 1.16, radius, 0, 0, Math.PI*2);
          graphics.fill();
        }
      }
      const draw = (tracks: Cell[][], sprites: HTMLImageElement[], limit: number, scale: number, period: number) => {
        if (!sprites.length) return;
        let drawn = 0;
        for (let i=0; i<tracks.length && drawn<limit; i++) {
          const route = tracks[i];
          const pace = period * (.86 + .20 * Math.abs(Math.sin(i*29.11)));
          const progress = (time/pace + Math.abs(Math.cos(i*19.6))) % 2;
          const reverse = progress > 1;
          const leg = reverse ? 2-progress : progress;
          const walkingProgress = Math.max(0, Math.min(1, (leg - .10) / .80));
          const index = Math.min(route.length - 1.001, walkingProgress*(route.length-1));
          const from = route[Math.floor(index)], to = route[Math.floor(index)+1], lerp = index%1;
          const point = {x:from.x+(to.x-from.x)*lerp,y:from.y+(to.y-from.y)*lerp};
          if (!visible(point) || isObscured({x:point.x,y:point.y-3})) continue;
          const sprite = sprites[leg > .10 && leg < .90 ? Math.floor(time*7+i)%sprites.length : 0];
          if (!sprite.naturalWidth) continue;
          const spriteWidth = scale*sprite.naturalWidth/sprite.naturalHeight;
          graphics.save();
          graphics.globalAlpha = 1;
          graphics.translate(point.x,point.y);
          graphics.fillStyle = "#252c2135";
          graphics.beginPath();
          graphics.ellipse(0,-.8,spriteWidth*.42,1.6,0,0,Math.PI*2);
          graphics.fill();
          if ((to.x<from.x)!==reverse) graphics.scale(-1,1);
          graphics.drawImage(sprite,-spriteWidth/2,-scale,spriteWidth,scale);
          graphics.restore();
          drawn++;
        }
      };
      if (enabled("carts")) draw(wagons,transport,settings.carts,24,35);
      if (enabled("walkers")) draw(walks,walking,settings.walkers,19,10);
    }
    graphics.resetTransform();
    const duration = performance.now() - start;
    audit?.sample(duration, quality);
    costly = Math.max(0, costly + (duration > 7 || (lastFrame && start-lastFrame > settings.interval+45) ? 2 : -1));
    if (costly >= 10) {
      quality = quality === "rich" ? "balanced" : "light";
      costly = 0;
    }
    lastFrame = start;
  }

  function refresh() {
    clearTimeout(timer);
    clear();
    painted = false;
    frame();
  }

  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", refresh);
  frame();
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    motion.removeEventListener("change", refresh);
    clear();
  };
}

