import {useEffect,useId,useMemo,useRef,useState,type ReactNode} from "react";
import type {CozyCity, CozyComputed, CozyOrder, CozyTile} from "@/lib/cozy/types";
import {getCityAppearance} from "@/lib/cozy/catalog";
import {mapPoint,cellPath,borderPath} from "@/lib/cozy/map-presentation";
import {orderQueued} from "@/lib/cozy/order-presentation";
import {mapIdentity} from "@/lib/cozy/map-identity";
import CozyCaravanMarker from "./CozyCaravanMarker";
import CozyMapArt from "./CozyMapArt";
import CozyMapTerrain from "./CozyMapTerrain";
import styles from "./cozy-realm.module.css";

const PANORAMA_MAX_ZOOM = 2.4;

export default function CozyRealmPanorama({cities,tiles,orders,cityLife,owner,royal,now,onCity,restoreCityFocus}:{cities:CozyCity[];tiles:CozyTile[];orders:CozyOrder[];cityLife?:CozyComputed["cityLife"];owner:string;royal?:ReactNode;now:number;onCity:(cityId:string)=>void;restoreCityFocus?:string}){
  const frame=useRef<SVGSVGElement>(null);
  const uid=useId().replace(/:/g,"");
  const [size,setSize]=useState({w:360,h:150});
  useEffect(()=>{
    if(!frame.current)return;
    const observer=new ResizeObserver(([entry])=>setSize({w:Math.max(1,entry.contentRect.width),h:Math.max(1,entry.contentRect.height)}));
    observer.observe(frame.current);return ()=>observer.disconnect();
  },[]);
  useEffect(() => {
    if (!restoreCityFocus) return;
    frame.current?.querySelector<HTMLButtonElement>(`[data-realm-visit="${CSS.escape(restoreCityFocus)}"]`)?.focus({ preventScroll: true });
  }, [restoreCityFocus]);
  const hour = new Date(now).getHours();
  const light = hour < 6 || hour >= 20 ? "night" : hour >= 17 || hour === 6 ? "dusk" : "day";
  const caravan = orders.find(order => order.tradeRoute && !orderQueued(order));
  const land=useMemo(()=>tiles.filter(t=>t.revealed&&(t.ownerId??t.territoryOwnerId)===owner),[tiles,owner]);
  const points=(cities.length ? cities : land).map(mapPoint);
  if(!points.length)points.push({x:0,y:0});
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const isLandscape = size.w / size.h > 1.65;
  const focusHeight = size.h * (isLandscape ? .82 : .68);
  const scale = Math.min(PANORAMA_MAX_ZOOM, size.w / (right - left + 90), focusHeight / (bottom - top + 90));
  const w = size.w / scale, h = size.h / scale;
  const x = (left + right - w) / 2;
  const y = (top + bottom) / 2 - h * (isLandscape ? .50 : .39);
  const color=mapIdentity(owner).color;
  const cityCount = cities.length;
  const constructionSites = useMemo(() => new Set(orders
    .filter(order => order.kind === "upgrade" && !orderQueued(order))
    .map(order => order.cityId)), [orders]);
  return (
    <section className={styles.panorama} data-realm-light={light} aria-label="Panorama do reino">
      <header className={styles.landscape}>
        <span className={styles.cityCount}>{cityCount} {cityCount === 1 ? "cidade" : "cidades"}</span>
        {royal && <div className={styles.royal}>{royal}</div>}
      </header>

      <svg className={styles.atlas} ref={frame} data-realm-scale={scale} viewBox={`${x} ${y} ${w} ${h}`} role="group" aria-label="Mapa do seu império">
        <defs>
          <CozyMapTerrain uid={uid}/>
        </defs>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${uid}valley)`} data-realm-terrain="" />
        <rect className={styles.landLight} x={x} y={y} width={w} height={h} fill="#142b52" pointerEvents="none" />
        {land.map(t=><path key={t.id} d={cellPath(t)} fill={color+"48"}/>)}
        <path d={borderPath(land)} stroke={color} strokeWidth={1.2/scale} fill="none"/>
        {cities.map(city=>{const p=mapPoint(city),appearance=getCityAppearance(city);
          const life = cityLife?.[city.id];
          const event = life?.royalEvents?.[0]?.name ?? life?.event;
          const alert = life?.attention?.[0] ?? life?.decision?.title;
          const bars = life ? [life.contentment, life.loyalty ?? life.contentment] : [];
          const labelY = 25 + 14 / scale;
          const working = constructionSites.has(city.id);
          const targetSize = Math.max(44 / scale, 49);
          const description = [alert, event, life && `Satisfação ${Math.round(life.contentment)}%`,
            life?.loyalty !== undefined && `Lealdade ${Math.round(life.loyalty)}%`].filter(Boolean).join(" · ");
          return <g key={city.id} transform={`translate(${p.x} ${p.y})`} data-realm-city={city.id} data-city-stage={appearance.stage}>
            <title>{[city.name, life && `Satisfação ${Math.round(life.contentment)}%`,
              life?.loyalty !== undefined && `Lealdade ${Math.round(life.loyalty)}%`, event, alert,
              constructionSites.has(city.id) && "Obra em andamento"].filter(Boolean).join(" · ")}</title>
            <g transform="translate(-25 -25)"><CozyMapArt name={appearance.art} size={50}/></g>
            {scale >= .65 && (city.capital || working) && <g aria-hidden="true" pointerEvents="none" data-city-life-animation>
              <circle cx="-6" cy="-11" r="2.2" className={styles.hearth} fill="#ffd58b" />
              {working && <g transform="translate(7 -12)"><circle className={styles.smoke} r="1.5" fill="#ece0c2" />
                <circle className={styles.smoke} r="2" fill="#e6dfcc" /></g>}
            </g>}
            {scale >= .3 && working && (
              <g transform="translate(23 -19)" data-realm-work="">
                <circle className={styles.workHalo} r={8 / scale} fill="none" stroke="#ffca7f" strokeWidth={1.5 / scale} />
                <circle r={4.25 / scale} fill="#ffc170" stroke="#422815" strokeWidth={1.4 / scale} />
              </g>
            )}
            {scale<.3&&<circle r={2.3/scale} fill={city.capital?"#ffdf96":color} stroke="#252622" strokeWidth={1/scale}/>}
            {scale >= .3 && (
              <text y={labelY} textAnchor="middle" fontSize={(city.capital ? 14 : 11) / scale}
                fontWeight="700" fill="#fff3d9" stroke="#282010" strokeWidth={3 / scale} paintOrder="stroke">
                {city.name}
              </text>
            )}
            {scale >= .65 && life && <g transform={`translate(0 ${labelY}) scale(${1 / scale})`} aria-hidden="true">
              {bars.map((value,index) => <g key={index} transform={`translate(-23 ${6 + index*5})`}>
                <rect width="46" height="4" rx="2" fill="#161b19" stroke="#e2c18060" />
                <rect width={.46*Math.max(0,Math.min(100,value))} height="4" rx="2" fill={index ? "#d1aa69" : "#99bd84"} />
              </g>)}
              {event && (city.capital || cityCount === 1) && <text y="27" textAnchor="middle" fontSize="11" fill="#fff0cc"
                stroke="#202017" strokeWidth="3" paintOrder="stroke">{event}</text>}
              {alert && <g transform={`translate(32 ${-42*scale})`}>
                <circle r="8" fill={life.contentment < 35 ? "#ee9c83" : "#ecc475"} stroke="#452a17" />
                <text y="4" textAnchor="middle" fill="#342015" fontSize="12" fontWeight="800">!</text>
              </g>}
            </g>}
            <foreignObject x={-targetSize / 2} y={-targetSize / 2} width={targetSize} height={targetSize}>
              <button className={styles.visit} type="button" aria-label={`Visitar ${city.name}`}
                aria-description={description || undefined} data-realm-visit={city.id} onClick={() => onCity(city.id)} />
            </foreignObject>
          </g>;
        })}
        {caravan && scale >= .65 && <CozyCaravanMarker order={caravan} now={now} scale={scale} />}
      </svg>
    </section>
  );
}
