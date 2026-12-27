import { useState } from "react";
import { Settings2, ArrowLeft, BookOpen, Castle, ChevronDown, Crown, Flag, Hammer, Handshake, Landmark, Map, Pencil, ScrollText, Shield, Sprout, UsersRound, Volume2, VolumeX, X } from "lucide-react";
import { resources, type Campaign } from "./campaign";
import type { City } from "./cities";
import { luxuryLevels } from "./valley";
import { ResourceMark, RealmStock } from "./ResourceMark";

const crests = { oak:{label:"Colheita",icon:Sprout}, tower:{label:"Torre",icon:Castle},
  crown:{label:"Coroa",icon:Crown}, banner:{label:"Estandarte",icon:Flag} };
type Crest = keyof typeof crests;

export type RealmIdentity = {
  name:string; sovereign:string; crest:Crest; sound:boolean; cityNames:Partial<Record<City["id"],string>>;
};
export const defaultIdentity: RealmIdentity = {name:"Vale do Rio",sovereign:"",crest:"tower",sound:true,cityNames:{}};
const cleanName = (value: unknown) => typeof value==="string" ? value.trim().slice(0,32) : "";

export function readIdentity(value?: Partial<RealmIdentity>): RealmIdentity {
  return {name:cleanName(value?.name)||defaultIdentity.name,sovereign:cleanName(value?.sovereign),
    crest:value?.crest&&Object.hasOwn(crests,value.crest)?value.crest:defaultIdentity.crest,
    sound:value?.sound!==false,
    cityNames:Object.fromEntries(Object.entries(value?.cityNames??{}).flatMap(([id,name])=>
      (id==="capital"||/^cidade-\d+-\d+$/.test(id))&&cleanName(name)?[[id,cleanName(name)]]:[]))};
}

export function CrestMark({crest}:{crest:Crest}) {
  const Mark=crests[crest].icon;
  return <span className="reign-crest" data-crest={crest} aria-hidden="true"><Shield/><Mark/></span>;
}

export function ReignHeader({onReturn,ledger,state,identity,onIdentity,onTreasury,controls}:{
  ledger?:boolean;onReturn?:()=>void;
  state:Campaign; identity:RealmIdentity; onIdentity:()=>void; onTreasury:()=>void; controls:React.ReactNode;
}) {
  if(ledger&&onReturn)return <header className="reign-header map-tools">
    <button type="button" className="exit-map" aria-label="Reinado" onClick={onReturn}>
      <ArrowLeft aria-hidden="true"/>Reinado
    </button>
    <RealmStock onTreasury={onTreasury}/>
    <details className="map-options" onBlur={e=>{
      if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;
    }} onKeyDown={e=>{
      if(e.key==="Escape"){
        e.currentTarget.open=false;
        e.currentTarget.querySelector("summary")?.focus();
      }
    }}>
      <summary aria-label="Opções do mapa"><Settings2 aria-hidden="true"/></summary>
      <div onClick={event=>{
        if(!(event.target as Element).closest("button,a"))return;
        const menu=event.currentTarget.closest("details")!;
        menu.open=false;
        menu.querySelector("summary")?.focus({preventScroll:true});
      }}>
        <button type="button" className="icon-control" title="Identidade do império" aria-label="Identidade do império" onClick={onIdentity}>
          <Shield aria-hidden="true"/>
        </button>
        {controls}
      </div>
    </details>
  </header>;
  return <header className="reign-header">
    <button type="button" className="reign-brand" onClick={onIdentity} aria-label="Identidade do império">
      <CrestMark crest={identity.crest}/>
      <span><strong>{identity.name}</strong><small>{[luxuryLevels[state.rank],identity.sovereign,state.adventure.title].filter(Boolean).join(" · ")}</small></span>
    </button>
    {ledger?<RealmStock onTreasury={onTreasury}/>:<button type="button" className="reign-stock" onClick={onTreasury} aria-label="Abrir tesouro do império"
      aria-description={Object.entries(resources).map(([key,label])=>`${label} ${Math.floor(state.stock[key as keyof typeof resources]).toLocaleString("pt-BR")}`).join(", ")}>
      {(Object.keys(resources) as (keyof typeof resources)[]).map(id=>{
        return <span key={id} title={resources[id]} data-resource={id}><ResourceMark resource={id}/><span>
          <strong>{Math.floor(state.stock[id]+.000001).toLocaleString("pt-BR")}</strong>
          <small>{resources[id]}</small></span></span>;
      })}
    </button>}
    <div className="reign-view">{controls}</div>
  </header>;
}

export type ReignSection = "map"|"build"|"city"|"court"|"council"|"book"|"expedition"|"diplomacy";
const destinations = {map:{label:"Mapa",icon:Map},build:{label:"Construir",icon:Hammer},
  city:{label:"Governar",icon:Landmark},court:{label:"Corte",icon:UsersRound},council:{label:"Conselho",icon:ScrollText},
  book:{label:"Livro",icon:BookOpen},diplomacy:{label:"Diplomacia",icon:Handshake}};

type DockProps = {
  active:ReignSection; cities:City[]; current?:City["id"]; onCity:(id:City["id"])=>void;
  onOpen:(section:ReignSection)=>void; onFound:()=>void; diplomacy?:boolean; directory?:boolean;
  onReign?:()=>void; compactCrown?:boolean;onCities?:()=>void;pendingCount?:number;
};

export function MobileReignDock({active,cities,current,onCity,onOpen,onFound,onReign,onCities,pendingCount,compactCrown,diplomacy=true}:DockProps) {
  const [open,setOpen]=useState<"cities"|"realm"|null>(null);
  const city=cities.find(item=>item.id===current)??cities[0];
  const sections=["council","court","book",...(diplomacy?["diplomacy"] as const:[])] as const;
  const useSection=(section:ReignSection)=>{setOpen(null);onOpen(section);};
  if(active==="build") return null;
  return <footer className="reign-footer reign-mobile-dock">
    {open&&<button type="button" className="reign-dock-dismiss" aria-label="Fechar atalhos" onClick={()=>setOpen(null)}/>}
    <nav className="reign-mobile-shortcuts" aria-label="Navegação do império">
      {onCities?<button className="reign-mobile-city" type="button" aria-label="Cidades" aria-haspopup="dialog" onClick={onCities}>
        <Landmark aria-hidden="true"/>Cidades{!!pendingCount&&<b className="town-count">{pendingCount}</b>}
      </button>:<button className="reign-mobile-city" type="button" aria-expanded={open==="cities"}
        onClick={()=>setOpen(open==="cities"?null:"cities")}>
        <Landmark aria-hidden="true"/><span>{city?.name??"Cidades"}</span><ChevronDown aria-hidden="true"/>
      </button>}
      {!compactCrown&&<button type="button" aria-expanded={open==="realm"} aria-label={onReign?"Salas do reino":"Reino"} onClick={()=>setOpen(open==="realm"?null:"realm")}>
        <Crown aria-hidden="true"/>{onReign?"Salas":"Reino"}
      </button>}
      {open&&<div className="reign-mobile-folio" aria-label={open==="cities"?"Cidades":"Atalhos do reino"}>
        {open==="cities"?<>
          {cities.map(item=><button key={item.id} type="button" onClick={()=>{setOpen(null);onCity(item.id);}}>
            <Landmark aria-hidden="true"/><span>{item.name}</span>
          </button>)}
          <button type="button" onClick={()=>{setOpen(null);onFound();}}><Flag aria-hidden="true"/>Fundar cidade</button>
        </>:sections.map(section=>{
          const {label,icon:Icon}=destinations[section];
          return <button key={section} type="button" onClick={()=>useSection(section)}>
            <Icon aria-hidden="true"/>{label}
          </button>;
        })}
      </div>}
    </nav>
    <div className="reign-mobile-main-actions">
      {onReign&&active==="map"&&<button type="button" className="reign-home-trigger" onClick={()=>{setOpen(null);onReign();}}><ScrollText aria-hidden="true"/>Reinado</button>}
      {active!=="map"&&<button type="button" onClick={()=>useSection("map")}><Map aria-hidden="true"/>Mapa</button>}
      <button className="reign-mobile-build" type="button" onClick={()=>useSection("build")}>
        <Hammer aria-hidden="true"/>Construir
      </button>
    </div>
  </footer>;
}

export function ReignDock({active,cities,current,onCity,onOpen,onFound,onReign,compactCrown,diplomacy=true,directory=false}:DockProps) {
  return <footer className="reign-footer reign-command-footer">
    {!compactCrown&&<div className="reign-local-dock"><button type="button" aria-label="Governar" onClick={()=>onOpen("city")}><Landmark aria-hidden="true"/><span>Governar</span></button>
    <button type="button" onClick={onFound} aria-label="Fundar cidade"><Flag aria-hidden="true"/><span>Fundar</span></button></div>}
    {directory?<details className="reign-city-directory" onKeyDown={event=>{
      if(event.key!=="Escape"||!event.currentTarget.open)return;
      event.stopPropagation();
      event.currentTarget.open=false;
      event.currentTarget.querySelector("summary")?.focus();
    }}>
      <summary><Landmark aria-hidden="true"/>Cidades<ChevronDown aria-hidden="true"/></summary>
      <nav aria-label="Cidades do império">{cities.map(city=><button key={city.id} type="button"
        aria-current={city.id===current?"location":undefined} onClick={event=>{
          const directory=event.currentTarget.closest("details")!;
          directory.open=false;
          directory.querySelector("summary")?.focus({preventScroll:true});
          onCity(city.id);
        }}><Flag aria-hidden="true"/>{city.name}</button>)}</nav>
    </details>:<select aria-label="Visitar cidade" value={current??""} onChange={event=>onCity(event.target.value as City["id"])}>
      <option value="" disabled>Visitar cidade</option>
      {cities.map(city=><option key={city.id} value={city.id}>{city.name}</option>)}
    </select>}
    <nav className="reign-dock" aria-label="Navegação do império">
      {onReign&&<button type="button" className="reign-home-trigger" onClick={onReign}><ScrollText aria-hidden="true"/><span>Reinado</span></button>}
      {(Object.keys(destinations) as (keyof typeof destinations)[]).filter(id=>id!=="city"&&id!=="map"&&(diplomacy||id!=="diplomacy")&&(!compactCrown||id==="build")).map(id=>{
        const {label,icon:Icon}=destinations[id];
        return <button key={id} type="button" aria-current={id===active?"page":undefined} onClick={()=>onOpen(id)}>
          <Icon aria-hidden="true"/><span>{label}</span>
        </button>;
      })}
    </nav>
    {(!compactCrown||active!=="map")&&<button className="reign-return-map" type="button" onClick={()=>onOpen("map")} aria-label="Mapa"><Map aria-hidden="true"/><span>Mapa</span></button>}
  </footer>;
}


export function IdentityPanel({identity,cities,onSave,onClose}:{
  identity:RealmIdentity; cities:City[]; onSave:(identity:RealmIdentity)=>void; onClose:()=>void;
}) {
  const [draft,setDraft]=useState(identity);
  const [page,setPage]=useState<"seal"|"names"|"cities"|"crest">("seal");
  const [error,setError]=useState("");
  function save(){
    if(!draft.name.trim()){setError("Dê um nome ao império.");setPage("names");return;}
    const normalized=readIdentity(draft);
    const names=cities.map(city=>(normalized.cityNames[city.id]??city.name).toLocaleLowerCase("pt-BR"));
    if(new Set(names).size!==names.length){setError("Escolha nomes diferentes para as cidades.");setPage("cities");return;}
    onSave(normalized);
  }
  const name=draft.name.trim()||defaultIdentity.name;
  return <section className="reign-hall reign-scene reign-identity-scene" aria-label="Identidade do império">
    <header className="reign-scene-title"><Shield aria-hidden="true"/><h2>Identidade do império</h2><RealmStock/></header>
    <button className="reign-scene-close" type="button" aria-label="Fechar identidade" onClick={onClose}><X/></button>
    <div className="reign-identity-standard" aria-label="Prévia do estandarte">
      <div className="reign-standard-cloth" data-crest={draft.crest}><CrestMark crest={draft.crest}/></div>
      <strong>{name}</strong>
      {draft.sovereign.trim()&&<span>{draft.sovereign.trim()}</span>}
    </div>
    <div className="reign-scene-paper reign-seal-paper">
      {page==="seal"?<>
        <h3>Selo do Império</h3>
        <div className="reign-seal-commands">
          <button type="button" onClick={()=>{setError("");setPage("names");}}><Pencil aria-hidden="true"/>
            <span>Nome e soberano<small>{draft.sovereign.trim()||name}</small></span>
          </button>
          <button type="button" onClick={()=>{setError("");setPage("crest");}}><Shield aria-hidden="true"/>
            <span>Brasão<small>{crests[draft.crest].label}</small></span>
          </button>
          <button type="button" onClick={()=>{setError("");setPage("cities");}}><Landmark aria-hidden="true"/>
            <span>Nomes das cidades</span>
          </button>
          <button type="button" aria-pressed={draft.sound} aria-label={draft.sound?"Sons do reinado ligados":"Sons do reinado desligados"}
            onClick={()=>setDraft({...draft,sound:!draft.sound})}>
            {draft.sound?<Volume2 aria-hidden="true"/>:<VolumeX aria-hidden="true"/>}
            <span>Sons do reinado<small>{draft.sound?"Ligados":"Desligados"}</small></span>
          </button>
        </div>
        <button className="reign-scene-primary" type="button" onClick={save}>Salvar identidade</button>
      </>:<form className="reign-seal-edit" onSubmit={event=>{event.preventDefault();setError("");setPage("seal");}}>
        <button type="button" className="reign-seal-back" onClick={()=>{setError("");setPage("seal");}}>
          <ArrowLeft aria-hidden="true"/> Selo do Império
        </button>
        {page==="names"?<>
          <h3>Nome e soberano</h3>
          <label>Nome do império<input required maxLength={32} value={draft.name} onChange={event=>setDraft({...draft,name:event.target.value})}/></label>
          <label>Soberano<input maxLength={32} value={draft.sovereign} onChange={event=>setDraft({...draft,sovereign:event.target.value})}/></label>
        </>:page==="cities"?<>
          <h3>Nomes das cidades</h3>
          {cities.map(city=><label key={city.id}>{city.name}<input maxLength={32} value={draft.cityNames[city.id]??city.name}
            onChange={event=>setDraft({...draft,cityNames:{...draft.cityNames,[city.id]:event.target.value}})}/></label>)}
        </>:<>
          <h3>Brasão</h3>
          <div className="reign-seal-crests">{(Object.keys(crests) as Crest[]).map(crest=><button
            key={crest} type="button" aria-pressed={draft.crest===crest} onClick={()=>setDraft({...draft,crest})}>
            <CrestMark crest={crest}/>{crests[crest].label}</button>)}</div>
        </>}
        {error&&<p role="alert">{error}</p>}
        <button className="reign-scene-primary" type="submit">Concluir</button>
      </form>}
    </div>
  </section>;
}
