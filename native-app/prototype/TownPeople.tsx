import {decisionTitle} from "./campaign";
import {newResidents} from "./residentCatalog";
import {nextArrival,introduction,residentName,localText} from "./encounters";
import {reliable,initialMorale} from "./morale";
import {MoraleBar} from "./MoraleBar";
import {HeroSeal,officeTitle,personTitle} from "./HeroSeal";
import {useState,useLayoutEffect,useRef,type ReactNode} from "react";
import {BookOpen,GraduationCap,MapPin,Coins,ChevronRight,Smile,X,HeartPulse} from "lucide-react";
import {riverMemory} from "./riverStory";
import type {City} from "./cities";
import type {Campaign,cityNetwork} from "./campaign";
import {villagers,personIds,type Person} from "./villagers";
import {notableResidents,homeOf,moralOf,lessonBlock,tuition,contentment,type ResidentOrder} from "./residentLife";
import {Competencies} from "./Competencies";

const diary={
  lina:{
    notes:["Quando chegamos, vocês já tinham posto a mesa.","Com as entregas, conheci o outro lado do rio.","A guilda aceitou minha marca na primeira encomenda.","Guardei as primeiras sementes da ponte."],
    regrets:["Esperei na margem até escurecer. Ainda escuto a água.","Queria levar a colheita mais longe.","Sem a guilda, ainda tenho de pedir que assinem por mim.","Senti falta de um lugar para receber quem atravessa."],
    letter:"Quando eu abrir minha própria oficina, quero que você assine a primeira roda comigo."},
  dalia:{
    notes:["Meu pai me deixou aquele martelo. Achei que o rio ia levar.","Na cozinha, encontrei quem quisesse aprender comigo.","Agora cada aprendiz tem uma bancada aqui.","A roda que quebrou virou a placa da escola."],
    regrets:["Passei a noite tentando secar a madeira.","Os vizinhos contavam com aquela cozinha.","Espero que a guilda não esqueça as oficinas pequenas.","Pensei que a placa da escola levaria o nome da travessia."],
    letter:"Passe na oficina ao amanhecer. Quero ensinar a você o encaixe que só ensinei à Lina."},
};
type Town=ReturnType<typeof cityNetwork>["cities"][number];
function ResidentSheet({name,close,children}:{name:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const node=ref.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  return <dialog className="resident-sheet" aria-label={"Ficha de "+name} ref={ref}
    onCancel={e=>{e.stopPropagation();e.preventDefault();close();}}
    onClick={e=>{if(e.target===e.currentTarget)close();}}>
    {children}
    <button className="close-sheet" aria-label="Fechar ficha" onClick={close}><X/></button>
  </dialog>;
}
function Vitals({happy,health}:{happy:number;health:number}){
  return <div className="resident-vitals">
    <span><Smile/>Satisfação <b>{happy}%</b><meter min={0} max={100} value={happy} aria-label="Satisfação"/></span>
    <span><HeartPulse/>Saúde local <b>{health}%</b><meter min={0} max={100} value={health} aria-label="Saúde local"/></span>
  </div>;
}
export function TownPeople({profile,city,state,towns,order,error,visit}:{
  profile:(el:HTMLButtonElement,id:Person)=>void;city:City;state:Campaign;towns:Town[];order:(order:ResidentOrder)=>boolean;error?:string;visit:(city:City["id"])=>void;
}){
  const [open,select]=useState<Person>();
  const [confirm,ask]=useState<"study"|"move">();
  const actions=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{if(confirm)actions.current?.scrollIntoView({block:"nearest"});},[confirm]);
  const [receipt,say]=useState("");
  const path=state.riverPath??"";
  const cities=towns.map(t=>t.stats.city);
  const arrival=nextArrival(state,city.id);
  const known=personIds.filter(id=>homeOf(state,id,cities)===city.id);
  const people=notableResidents(state,known,towns.find(t=>t.stats.city.id===city.id)?.stats.governor??undefined);
  const here=towns.find(t=>t.stats.city.id===city.id)!;
  const {stats,status}=here;
  const water=stats.waterService||stats.aqueduct;
  const fed=here.uncovered<=0&&(!status.connected?here.balance>=0:true);
  const care=stats.hospital>0||stats.infirmary;
  const health=40+(water?20:0)+(fed?20:0)+(care?20:0);
  return <div className="residents">
    <p className="notable-heading">Pessoas de interesse <small>{people.length} em destaque · {Math.floor(status.population)} habitantes</small></p>

    {arrival?<p className="town-arrival"><MapPin/>Alguém chega em até {arrival} h</p>:
      !people.length&&<p>Ainda não conhece ninguém aqui.</p>}
    {people.map(id=>{
      const person={...villagers[id],name:residentName(state,id)};
      const level=state.people?.[id]?.level??0;
      const book=id==="lina"||id==="dalia"?diary[id]:undefined;
      const moral=moralOf(state,id);
      const expanded=open===id;
      const life=(town:Town)=>contentment(state,id,town.status.satisfaction);
      const happy=life(here);
      const away=state.adventure.order?.hero===id;
      const destinations=towns.filter(t=>t!==here).sort((a,b)=>life(b)-life(a));
      const possible=(t:Town)=>here.status.connected&&t.status.connected&&t.status.population+1<=t.status.capacity&&here.status.population>=2&&!away;
      const better=happy<55&&destinations.find(t=>possible(t)&&life(t)>happy);
      const block=lessonBlock(state,id);
      const command={type:"resident",person:id,level,city:city.id} as const;
      const office=towns.find(t=>t.stats.governor===id);
      const title=office?officeTitle(id):personTitle(id,level);
      return <div key={id} className="resident">
        <button aria-haspopup="dialog" aria-label={person.name} aria-description={title+" · "+city.name} onClick={()=>{select(id);ask(undefined);say("");}}>
          <span className="resident-face" style={{backgroundImage:"url("+person.portrait+")",backgroundSize:id in newResidents?"cover":undefined,backgroundPosition:id in newResidents?"center":(person.x-15.34)/.693+"% "+Math.max(0,(person.y-25)*2)+"%"}}>{level===2&&<HeroSeal state={state} id={id}/>}</span>
          <span><strong>{person.name}</strong><small className="card-title">{title}</small></span>
          <span className="resident-bond" data-mood={Math.sign(moral-initialMorale)}><MoraleBar compact value={moral}/><small><Smile/>{happy}%</small></span>
          {better?<MapPin aria-label="Quer se mudar"/>:<ChevronRight/>}
        </button>
        {expanded&&<ResidentSheet name={person.name} close={()=>select(undefined)}>
          <div className="hero-painting">
            <img src={person.portrait} alt=""/>
            <div>{level===2?<HeroSeal state={state} id={id} full/>:<span className="person-title">{title}</span>}
              <h3>{person.name}</h3>
              <small>{office?officeTitle(id)+" · "+office.stats.city.name:localText(state,person.craft)}</small>
              {office?.stats.city.id!==city.id&&<span><MapPin/>{city.name}</span>}
              <MoraleBar value={moral}/></div>
          </div>
          <div className="resident-notes">
          <Vitals happy={happy} health={health}/>
          {(error||receipt)&&<p role="status">{error||receipt}</p>}
          <Competencies id={id} level={level}/>

          {better&&<p>“Em {better.stats.city.name} eu viveria melhor. Posso me mudar?”</p>}
          <div className="resident-actions">
            {level===2&&<button className="gold-command" onClick={e=>profile(e.currentTarget,id)}><BookOpen/>Ficha do herói</button>}
            {level<2&&<button className="gold-command" onClick={()=>ask(confirm==="study"?undefined:"study")}><GraduationCap/>{level?"Concluir formação":"Ensinar a ser herói"}</button>}
            <button onClick={()=>ask(confirm==="move"?undefined:"move")}><MapPin/>Mudar de cidade</button>
          </div>
          {confirm==="study"&&level<2&&<div ref={actions} className="resident-actions">
            <p>{level?"A última aula libera a nomeação na aba Governador.":"Duas aulas de 4 e 8 de ouro. Começar reserva uma das três vagas de formação."} Cada aula aumenta todas as competências em 1.</p>
            {block?<p>{block}</p>:<button onClick={()=>{
              const ok=order({...command,action:"study"});
              ask(undefined);say(!ok?"Confira a reserva de ouro.":level?person.name+" já pode governar. Escolha Governador para nomear.":"Primeira aula concluída · +1 em cada competência.");
            }}><Coins/>Aula {level+1} · {tuition(level)} de ouro</button>}
          </div>}
          {confirm==="move"&&<div ref={actions} className="resident-actions">
            <p>{away?"Aguarde a volta da expedição.":here.status.population<2?"O último morador precisa ficar.":!destinations.length?"Funde outra cidade e ligue as duas por estrada.":"Escolha o destino de "+person.name+". A mudança ocupa uma vaga e mantém o cargo."}</p>
            {destinations.map(t=><button key={t.stats.city.id} disabled={!possible(t)} onClick={()=>{
              if(order({...command,action:"move",target:t.stats.city.id}))visit(t.stats.city.id);
              else say("Confira a ligação e as vagas no destino.");
            }}>{t.stats.city.name} · {!here.status.connected||!t.status.connected?"Sem ligação":t.status.population+1>t.status.capacity?"Sem vaga":life(t)+"% de satisfação"}</button>)}
          </div>}
          <p>{introduction(state,id)} {person.wish}</p>
          {state.decisions.filter(d=>d.contact===id).slice(-3).reverse().map(d=><div className="resident-memory" key={d.kind+d.at}>
            <b>{decisionTitle(d.kind)}</b><p>Você ajudou · Dia {1+Math.floor(d.at/24)}</p></div>)}
          {(state.councilLog??[]).filter(d=>d.contact===id&&d.answer==="decline").slice(-2).reverse().map(d=>
            <div className="resident-memory" key={d.topic+d.at}><b>{d.topic!=="report"&&d.topic!=="delivery"?decisionTitle(d.topic):"Pedido local"}</b>
              <p>Você recusou · Dia {1+Math.floor(d.at/24)}</p></div>)}
          {book&&moral>=reliable&&<p className="resident-letter">Bilhete de {person.name} · “{localText(state,book.letter)}”</p>}
          {book&&Array.from(path,(choice,i)=><div key={i}>
            <b>{riverMemory(path.slice(0,i+1))?.action}</b>
            <p>“{(choice===person.likes[i]?book.notes:book.regrets)[i]}”</p>
          </div>).reverse()}
          <small>Saúde local · {water?"Com água":"Falta água"} · {fed?"Com alimento":"Falta alimento"} · {care?"Com atendimento":"Falta atendimento"}</small>
        </div></ResidentSheet>}
      </div>;
    })}
  </div>;
}
