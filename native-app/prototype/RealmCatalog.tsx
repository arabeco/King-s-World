import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {ArrowLeft,ChevronLeft,ChevronRight,Hammer,Info,LockKeyhole,Map,MapPin,RotateCw,Route,Undo2} from "lucide-react";
import {buildingUnlocked,canPay,type buildingInfluence,type Campaign,type Stock} from "./campaign";
import {ResourceCost} from "./ResourceMark";
import {getsDiscount,materialDiscount,townTypes,type Specialty} from "./cityType";
import {BuildingDetails} from "./BuildingDetails";
import {buildingRule} from "./buildingCatalog";
import {luxuryLevels,name,type Kind} from "./valley";
import {canBuildQuickly} from "./quickConstruction";
import "./build-tray.css";

function BuildingThumbnail({src}:{src:string}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(!failed)return;
    const retry=()=>setFailed(false);
    window.addEventListener("online",retry);
    return ()=>window.removeEventListener("online",retry);
  },[failed]);
  return failed?<Hammer className="build-art" aria-hidden="true"/>:
    <img className="build-art" src={src} alt="" onError={()=>setFailed(true)}/>;
}

export function RealmCatalog({groups,specialty,quota,kind,index,onGroup,city,state,thumbnail,onPick,onClose,
  onRoad,onStreets,onLimits,castle,influenceGain,price,onQuick,onPlace,onRotate,onCastle,onUnlock,onUndo,
  hasLot,problem,placed,shared}:{
  kind:Kind;specialty?:Specialty;quota:(kind:Kind)=>{used:number;max:number}|undefined;price:(kind:Kind)=>Stock|undefined;
  influenceGain:(kind:Kind)=>ReturnType<typeof buildingInfluence>;
  groups:{label:string;kinds:Kind[]}[];index:number;onGroup:(index:number)=>void;city:string;state:Campaign;
  thumbnail:(kind:Kind)=>string|undefined;onPick:(kind:Kind)=>void;onClose:()=>void;
  onRoad:()=>void;onStreets:()=>void;onLimits:()=>void;castle:boolean;shared:boolean;
  onQuick:()=>void;onPlace:()=>void;onRotate?:()=>void;onCastle:()=>void;onUnlock:()=>void;onUndo?:()=>void;
  hasLot:boolean;problem:string;placed?:string;
}){
  const [details,setDetails]=useState<Kind>();
  const rail=useRef<HTMLDivElement>(null);
  const back=useRef<HTMLButtonElement>(null);
  const last=useRef<{item:Kind;at:number}>();
  const group=groups[index];
  const cost=price(kind);
  const existing=kind==="citadel"&&castle;
  const locked=!buildingUnlocked(kind,state.rank);
  const poor=!!cost&&!canPay(state.stock,cost);
  const auto=canBuildQuickly(kind);
  const capacity=quota(kind),full=!!capacity&&capacity.used>=capacity.max;
  const status=existing?"Sede do reino":locked?"Exige "+luxuryLevels[buildingRule(kind)!.unlock]:
    full?"Limite atingido · melhore as obras existentes":placed||(poor?"Recursos insuficientes":problem|| (hasLot?"Lote disponível":"Toque em um lote"));
  useLayoutEffect(()=>{back.current?.focus({preventScroll:true});},[]);
  useLayoutEffect(()=>{
    const chosen=rail.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if(chosen)chosen.scrollIntoView({block:"nearest",inline:"nearest"});
  },[kind,index]);
  function pick(item:Kind){
    const at=performance.now();
    if(last.current?.item===item&&at-last.current.at<410){
      last.current=undefined;
      setDetails(item);
      return;
    }
    last.current={item,at};
    if(kind!==item)onPick(item);
  }
  function scroll(direction:number){
    const el=rail.current;
    if(el)el.scrollBy({left:direction*el.clientWidth*.84,behavior:"smooth"});
  }
  return <section className="build-tray" aria-label="Catálogo">
    <div className="build-row">
      <button ref={back} type="button" aria-label="Fechar catálogo" onClick={onClose}><ArrowLeft/></button>
      <select aria-label="Finalidade da construção" value={index} onChange={event=>{last.current=undefined;onGroup(Number(event.target.value));}}>
        {groups.map((item,i)=><option key={item.label} value={i}>{["Vida diária","Economia","Cultura","Governo","Terreno"][i]}</option>)}
      </select>
      <div className="build-status" role="status" data-invalid={!!problem||poor||locked} title={status}>
        <strong>{city}{specialty?" · "+townTypes[specialty].name:""}</strong><span>{status}{capacity?" · "+capacity.used+"/"+capacity.max:""}</span>
      </div>
      {onUndo&&<button type="button" aria-label="Desfazer construção" title="Desfazer construção" onClick={onUndo}><Undo2/></button>}
      <button type="button" aria-label={"Sobre "+name[kind]} title="Detalhes · toque duas vezes na obra" onClick={()=>setDetails(kind)}><Info/></button>
      {existing?<button type="button" onClick={onCastle}>Ver castelo</button>:
        locked?<button type="button" onClick={onUnlock}>Como liberar</button>:<>
        {onRotate&&<button type="button" aria-label="Girar prévia" title="Girar" onClick={onRotate}><RotateCw/></button>}
        {auto&&<button type="button" className="auto-build" aria-label="Construir automaticamente" disabled={poor||full}
          onClick={onQuick}><Hammer/>Automático</button>}
        <button type="button" className="place-build" disabled={!hasLot||!!problem||poor||full} onClick={onPlace}><MapPin/>Construir aqui</button>
      </>}
    </div>
    <div className="build-shelf">
      <button type="button" aria-label="Obras anteriores" onClick={()=>scroll(-1)}><ChevronLeft/></button>
      <div className="build-items" key={group.label} ref={rail} role="group" aria-label={group.label}>
        {group.kinds.map(item=>{
          const art=thumbnail(item),cost=price(item),limit=quota(item);
          return <button type="button" key={item} aria-pressed={kind===item} aria-label={name[item]}
            aria-description="Toque duas vezes para ver detalhes" onClick={()=>pick(item)}>
            {art&&<BuildingThumbnail key={art} src={art}/>}
            <span className="build-name">{name[item]}{limit&&<small className="build-quota">{limit.used}/{limit.max}</small>}{getsDiscount(specialty,item)&&<small className="build-recommended">Vocação</small>}</span>
            {item==="citadel"&&castle?<small>Capital</small>:cost?<ResourceCost cost={cost} stock={state.stock}
              materialRebate={getsDiscount(specialty,item)?materialDiscount:undefined}/>:<small>Grátis</small>}
            {!buildingUnlocked(item,state.rank)&&<LockKeyhole className="build-lock" aria-label="Bloqueado"/>}
          </button>;
        })}
        {group.label==="Terreno"&&<button type="button" onClick={onStreets}><Route/>Ruas e pavimento</button>}
        {index>=3&&<>
          <button type="button" onClick={onRoad}><Route/>Estradas territoriais</button>
          <button type="button" onClick={onLimits}><Map/>Limites</button>
        </>}
      </div>
      <button type="button" aria-label="Próximas obras" onClick={()=>scroll(1)}><ChevronRight/></button>
    </div>
    {details&&<BuildingDetails kind={details} image={thumbnail(details)} city={city}
      preview={buildingRule(details)&&details!=="citadel"?influenceGain(details):undefined}
      close={()=>{last.current=undefined;setDetails(undefined);}}/>}
  </section>;
}
