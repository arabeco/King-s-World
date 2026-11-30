"use client";

import {seasonDisplay} from "@/lib/cozy/season-display";
import {publicCozyAvailability} from "@/lib/cozy/lobby-recommendation";
import { ArrowRight, KeyRound, Lock, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useMemo, useState } from "react";

import { SectionCard, StatusBadge } from "@/components/ui";
import Link from "next/link";
import type { WorldSummary } from "@/lib/mock-data";
import { PVP_VISIBLE, seasonModeLabel } from "@/lib/game-modes";
import styles from "./lobby.module.css";
import { CollectionDialog } from "./profile/CollectionDialog";

type DiscoverableWorld = {slug:string;name:string;status:string;mode:string;combatMode?:"cozy"|"competitive";persistent?:boolean;capacity:number;players:number;startsAt:string;locked:boolean;full?:boolean};

async function fetchWorldDirectory() {
  const response=await fetch("/api/worlds/discover",{cache:"no-store"});
  if(!response.ok)throw new Error("directory");
  const result: {worlds:DiscoverableWorld[]} = await response.json();
  return result.worlds;
}

function rememberWorld(key:string,value:string){try{window.localStorage.setItem(key,value);}catch{/* Remembering a selection must never block entering a world. */}}
function worldDay(world: DiscoverableWorld): number {
  if (world.status === "open") return 0;
  const start = Date.parse(world.startsAt);
  const duration = world.mode === "express" ? 30 : 120;
  if (!Number.isFinite(start)) return 0;
  const day = Math.max(1, Math.floor((Date.now() - start) / 86_400_000) + 1);
  return world.persistent ? day : Math.min(duration, day);
}

function hrefForWorld(world: WorldSummary): string {
  if (world.status === "Finalizado") return `/world/${world.id}/report`;
  return `/world/${world.id}/${world.status === "Em Andamento" ? "intelligence" : "empire"}`;
}

function toneForWorld(world: WorldSummary): "success" | "neutral" | "warning" {
  if (world.status === "Em Andamento") return "success";
  if (world.status === "Finalizado") return "neutral";
  return "warning";
}

export function LobbyWorldSelector({
  username,
  worlds,
  persistentPreview = false,
}: {
  username: string;
  worlds: WorldSummary[];
  persistentPreview?: boolean;
}) {
  const router = useRouter();
  const [view,setView]=useState<"mine"|"search"|"create">(worlds.length?"mine":persistentPreview?"search":"create");
  const firstPlayableWorld = worlds.find((world) => world.rulesVersion === 2 && world.status !== "Finalizado" && !world.reignArchived) ?? worlds.find(world=>world.rulesVersion===2) ?? worlds[0] ?? null;
  const storageKey = `kw:last-world:${username}`;
  const [selectedWorldId, setSelectedWorldId] = useState(firstPlayableWorld?.id ?? "");
  const [creatingWorld, setCreatingWorld] = useState(false);
  const [createWorldError, setCreateWorldError] = useState<string | null>(null);
  const [newWorldName, setNewWorldName] = useState("");
  const [combatMode,setCombatMode]=useState<"cozy"|"competitive">("cozy");
  const [worldMode, setWorldMode] = useState<"normal" | "express">("express");
  const [createdWorld, setCreatedWorld] = useState<{ code: string; href: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [benefits,setBenefits]=useState<{active:boolean;worldLimit:number;activeWorlds:number;canCreate:boolean;canPasswordWorld:boolean}|null>(null);
  const [joinPassword, setJoinPassword] = useState("");
  const [searchWorld, setSearchWorld] = useState("");
  const [directory, setDirectory] = useState<DiscoverableWorld[]>([]);
  const [directoryError, setDirectoryError] = useState(false);
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [selectedDiscovery, setSelectedDiscovery] = useState<DiscoverableWorld | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [joiningCode, setJoiningCode] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [reentryPasswordWorld, setReentryPasswordWorld] = useState<string | null>(null);
  const [deleteOpen,setDeleteOpen]=useState(false),[deleting,setDeleting]=useState(false),[deleteError,setDeleteError]=useState('');
  const selectedWorld = useMemo(
    () => worlds.find((world) => world.id === selectedWorldId) ?? firstPlayableWorld,
    [firstPlayableWorld, selectedWorldId, worlds],
  );

  const duration=selectedWorld?.durationDays??(selectedWorld?.seasonMode==='express'?30:120);
  const speed=selectedWorld?.speedMultiplier??(selectedWorld?.seasonMode==='express'&&duration===120?4:1);
  const calendar=seasonDisplay(selectedWorld?.day??0,duration,duration/Math.max(1,speed),selectedWorld?.persistent);
  const creatingPersistent = persistentPreview && combatMode === "cozy";
  useEffect(() => {
    let savedWorldId:string|null=null;try{savedWorldId=window.localStorage.getItem(storageKey);}catch{/* Optional selection preference. */}
    if (savedWorldId && worlds.some((world) => world.id === savedWorldId && world.rulesVersion === 2)) {
      setSelectedWorldId(savedWorldId);
    }
  }, [storageKey, worlds]);

  useEffect(() => {
    let active = true;
    fetch("/api/me/entitlements",{cache:"no-store"}).then(async response=>{
      if(response.ok){const result=await response.json();if(active&&result.benefits)setBenefits(result.benefits);}
    }).catch(()=>undefined);
    fetchWorldDirectory().then(entries=>{if(active)setDirectory(entries);})
      .catch(()=>{if(active)setDirectoryError(true);})
      .finally(()=>{if(active)setDirectoryLoading(false);});
    return () => { active = false; };
  }, []);
  const filteredWorlds = directory.filter(world => world.name.toLocaleLowerCase("pt-BR").includes(searchWorld.trim().toLocaleLowerCase("pt-BR")));
  const availability=publicCozyAvailability(directory);
  const showSuggestion=persistentPreview&&!searchWorld.trim()&&!selectedDiscovery&&!directoryLoading&&!directoryError;
  const recommended=showSuggestion ? availability.recommended : undefined;
  const refreshDirectory=async()=>{
    setDirectoryLoading(true);
    setDirectoryError(false);
    try{setDirectory(await fetchWorldDirectory());}
    catch{setDirectoryError(true);}
    finally{setDirectoryLoading(false);}
  };

  const enterWorld = () => {
    if (!selectedWorld) return;
    rememberWorld(storageKey, selectedWorld.id);
    startTransition(() => {
      router.push(hrefForWorld(selectedWorld));
    });
  };

  const createWorld = async () => {
    const name = newWorldName.trim();
    if (name.length < 2) {
      setCreateWorldError("Dê um nome ao mundo (mín. 2 letras).");
      return;
    }
    setCreatingWorld(true);
    setCreateWorldError(null);
    try {
      const response = await fetch("/api/worlds/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, mode: persistentPreview ? "normal" : worldMode, combatMode, password: newPassword }),
      });
      const payload = (await response.json()) as { world?: { joinCode?: string; href?: string }; error?: string };
      if (!response.ok || !payload.world?.href) {
        throw new Error(payload.error ?? "Não foi possível criar o mundo.");
      }
      setCreatedWorld({ code: payload.world.joinCode ?? "", href: payload.world.href });
    } catch (error) {
      setCreateWorldError(error instanceof Error ? error.message : "Não foi possível criar o mundo.");
    } finally {
      setCreatingWorld(false);
    }
  };

  const enterCreatedWorld = () => {
    if (!createdWorld) return;
    startTransition(() => {
      router.push(createdWorld.href);
      router.refresh();
    });
  };

  const join = async (reentrySlug?:string, suggestedSlug?:string) => {
    const code = joinCode.trim().toUpperCase();
    const slug = suggestedSlug??reentrySlug??selectedDiscovery?.slug;
    if (joiningCode || (!code && !slug)) return;
    setJoiningCode(true);
    setJoinError(null);
    try {
      const response = await fetch("/api/worlds/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(slug ? {slug,password:suggestedSlug ? "" : joinPassword} : {code,password:joinPassword}),
      });
      const payload = (await response.json()) as { world?: { slug?: string; href?: string }; error?: string; code?: string };
      if (!response.ok || !payload.world?.href) {
        if(suggestedSlug&&payload.code==="WORLD_FULL"){
          setSelectedDiscovery(null);
          setJoinError("A última vaga foi ocupada. Atualizamos a lista de mundos.");
          await refreshDirectory();
          return;
        }
        if(reentrySlug&&payload.code==="PASSWORD_REQUIRED")setReentryPasswordWorld(reentrySlug);
        throw new Error(payload.error ?? "Código inválido.");
      }
      if (payload.world.slug) {
        rememberWorld(storageKey, payload.world.slug);
      }
      router.push(payload.world.href);
      router.refresh();
    } catch (error) {
      setJoinError(error instanceof Error ? error.message : "Código inválido.");
    } finally {
      setJoiningCode(false);
    }
  };
  const joinByCode=()=>void join();

  const deleteWorld=async()=>{
    if(!selectedWorld||deleting)return;
    setDeleting(true);setDeleteError('');
    try{
      const response=await fetch(`/api/worlds/${encodeURIComponent(selectedWorld.id)}/delete`,{method:'POST'});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Não foi possível excluir o mundo.');
      setDeleteOpen(false);setSelectedWorldId('');setView('create');
      const next=await fetch('/api/me/entitlements',{cache:'no-store'});
      if(next.ok){const payload=await next.json();if(payload.benefits)setBenefits(payload.benefits);}
      router.refresh();
    }catch(error){setDeleteError(error instanceof Error?error.message:'Não foi possível excluir o mundo.');}
    finally{setDeleting(false);}
  };

  return (
    <div className={styles.worlds}>
      <nav className={styles.tabs} aria-label="Mundos"><button type="button" aria-pressed={view==="mine"} onClick={()=>setView("mine")}>Meus mundos</button><button type="button" aria-pressed={view==="search"} onClick={()=>setView("search")}>Buscar</button><button type="button" aria-pressed={view==="create"} data-world-directory-view="create" onClick={()=>setView("create")}>Criar</button></nav>
      {view==="mine"&&<>
      <SectionCard title="Seus mundos" className="lobby-card lobby-card--entry">
        <div className="form-stack">
          {worlds.length>0&&<label className={worlds.length===1&&process.env.NODE_ENV==="production"?styles.onlyWorld:undefined}>
          <span className="list-meta">Trocar mundo</span>
          <select
            aria-label="Trocar mundo"
            value={selectedWorldId}
            onChange={(event) => {setSelectedWorldId(event.target.value);setJoinError(null);setReentryPasswordWorld(null);setJoinPassword("");}}
            data-smoke="lobby-world-picker"
          >
            {worlds.map((world) => (
              <option key={world.id} value={world.id}>
                {world.name}
              </option>
            ))}
          </select></label>}

          {!selectedWorld ? (
            <div className="world-card lobby-compact-card" style={{ background: "rgba(120,53,15,0.24)", borderColor: "rgba(251,191,36,0.28)", textAlign: "center" }}>
              <strong>Seu próximo reino começa aqui</strong>
              <button type="button" className="primary-button" onClick={()=>setView("create")}>Criar meu mundo</button><button type="button" className="secondary-button" onClick={()=>setView("search")}>Buscar um mundo</button>
            </div>
          ) : null}

          {selectedWorld ? (
            <div className={`world-card lobby-compact-card lobby-selected-world ${styles.selectedWorld}`}>
              <div className="card-row">
                <div>
                  <strong>{selectedWorld.name}</strong>
                  <p className="list-meta">
                    {seasonModeLabel(selectedWorld.seasonMode,selectedWorld.persistent).split(' · ')[0]} · {selectedWorld.status==='Em Aberto'?'Aguardando abertura':`Dia ${calendar.day}${selectedWorld.persistent ? "" : `/${calendar.duration} reais`}`} · {selectedWorld.players} {selectedWorld.players===1?'jogador':'jogadores'}
                  </p>
                </div>
                <StatusBadge label={selectedWorld.reignArchived?"Reinado arquivado":selectedWorld.status} tone={toneForWorld(selectedWorld)} />
              </div>
            </div>
          ) : null}

          {selectedWorld?.reignArchived ? <>
            {reentryPasswordWorld===selectedWorld.id && <input type="password" autoComplete="off" aria-label="Senha do mundo"
              value={joinPassword} maxLength={64} onChange={event=>setJoinPassword(event.target.value)}
              onKeyDown={event=>{if(event.key==="Enter"&&joinPassword)void join(selectedWorld.id);}}/>}
            <button type="button" className="primary-button" disabled={joiningCode || (reentryPasswordWorld===selectedWorld.id&&!joinPassword)}
              onClick={()=>void join(selectedWorld.id)}>Começar novo reinado</button>
            <Link className="secondary-button" href="/inventory/legacy">Ver no Legado</Link>
            {joinError && <p role="alert">{joinError}</p>}
          </> : selectedWorld && (selectedWorld.status !== "Finalizado" && (selectedWorld.founding || selectedWorld.capitalName)
            ? <Link className="primary-button" href={`/world/${selectedWorld.id}/intelligence`} data-smoke="lobby-enter-world"
                onClick={() => rememberWorld(storageKey, selectedWorld.id)}>
                {selectedWorld.founding ? "Continuar fundação" : `Continuar em ${selectedWorld.capitalName}`}
              </Link>
            : <button className="primary-button" type="button" onClick={enterWorld} data-smoke="lobby-enter-world">
                {selectedWorld.status === "Finalizado" ? "Ver resultado" : selectedWorld.status === "Em Andamento"
                  ? "Continuar reinado" : "Entrar no mundo"}
              </button>)}
          {selectedWorld?.canDelete&&<button type="button" className={styles.deleteWorld} onClick={()=>{setDeleteError('');setDeleteOpen(true);}}>Excluir este mundo</button>}
          {deleteOpen && selectedWorld && <CollectionDialog title={`Excluir ${selectedWorld.name}?`} busy={deleting} onClose={() => setDeleteOpen(false)}>
            <p>Você perde seu reinado e todo o progresso neste mundo. A exclusão libera uma vaga e é definitiva.</p>
            {deleteError&&<p role="alert">{deleteError}</p>}
            <div><button type="button" className={styles.confirmDelete} disabled={deleting} onClick={()=>void deleteWorld()}>{deleting?'Excluindo…':'Excluir mundo'}</button></div>
          </CollectionDialog>}
          {createWorldError ? <p role="alert" className="list-meta">{createWorldError}</p> : null}
        </div>
      </SectionCard>

      </>}
      {view==="create"&&<SectionCard title="Criar mundo novo" className="lobby-card lobby-card--join lobby-card--create">
        <div className="form-stack">
          {benefits&&<div className="card-row"><strong>{benefits.activeWorlds}/{benefits.worldLimit} mundos ativos</strong><Link href="/premium">{benefits.active?'Premium':'Ver Premium'}</Link></div>}
          {createdWorld ? (
            <>
              <p className="list-meta">Mundo criado! Compartilhe o código pra convidar:</p>
              <div className="inline-actions" style={{ alignItems: "center" }}>
                <input
                  type="text"
                  readOnly
                  value={createdWorld.code}
                  onFocus={(e) => e.target.select()}
                  style={{ letterSpacing: "0.1em", fontWeight: 800, flex: 1 }}
                />
                <button className="primary-button" type="button" onClick={enterCreatedWorld} data-smoke="enter-created-world">
                  Entrar no mundo
                </button>
              </div>
            </>
          ) : (
            <>
              {!persistentPreview&&<div className="inline-actions">
                <button
                  type="button"
                  className={worldMode === "normal" ? "primary-button" : "secondary-button"}
                  onClick={() => setWorldMode("normal")}
                  style={{ flex: 1 }}
                  data-smoke="create-world-normal"
                >
                  {seasonModeLabel("normal",creatingPersistent)}
                </button>
                <button
                  type="button"
                  className={worldMode === "express" ? "primary-button" : "secondary-button"}
                  onClick={() => setWorldMode("express")}
                  style={{ flex: 1 }}
                  data-smoke="create-world-express"
                >
                  {seasonModeLabel("express",creatingPersistent)}
                </button>
              </div>}
              {persistentPreview&&<p className="list-meta">Cozy perpétuo · sem PvP</p>}
              {PVP_VISIBLE&&!persistentPreview&&<div className="inline-actions" role="group" aria-label="Confrontos no mundo"><button type="button" disabled={creatingWorld} aria-pressed={combatMode==='cozy'} className={combatMode==='cozy'?'primary-button':'secondary-button'} onClick={()=>setCombatMode('cozy')}>Cozy · sem PvP</button><button type="button" disabled={creatingWorld} aria-pressed={combatMode==='competitive'} className={combatMode==='competitive'?'primary-button':'secondary-button'} onClick={()=>setCombatMode('competitive')}>Competitivo · PvP</button></div>}
              {combatMode==='competitive'&&<p className="list-meta" role="status">Cidades e capital podem ser conquistadas. Perder a última cidade encerra seu império nesse mundo.</p>}
              <input type="password" autoComplete="new-password" placeholder="Senha opcional · Premium" aria-label="Senha opcional do mundo" disabled={benefits!==null&&!benefits.canPasswordWorld} value={newPassword} maxLength={64} onChange={event=>setNewPassword(event.target.value)}/>
              <div className="inline-actions" style={{ alignItems: "flex-start" }}>
                <input
                  type="text"
                  aria-label="Nome do novo mundo"
                  placeholder="Nome do mundo"
                  value={newWorldName}
                  maxLength={40}
                  onChange={(e) => setNewWorldName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && createWorld()}
                  style={{ flex: 1 }}
                  data-smoke="create-world-name"
                />
                <button
                  className="primary-button"
                  type="button"
                  onClick={createWorld}
                  disabled={creatingWorld || newWorldName.trim().length < 2 || benefits?.canCreate===false}
                  data-smoke="create-world-submit"
                >
                  {creatingWorld ? "Criando..." : "Criar"}
                </button>
              </div>
              {createWorldError ? <p role="alert" className="list-meta" style={{ color: "#fecaca" }}>{createWorldError}</p> : null}
            </>
          )}
        </div>
      </SectionCard>}
      {view==="search"&&<>
      <SectionCard title="Buscar mundos" eyebrow={persistentPreview?"Mundos compartilhados":"Temporadas"} accent="gold" className="lobby-card lobby-card--join lobby-card--discover">
        <div className="form-stack">
          {recommended && <div className={styles.worldInvitation}>
            <strong>{recommended.name}</strong>
            <p className="list-meta">Cozy perpétuo · {recommended.players}/{recommended.capacity} jogadores</p>
            <button type="button" className="primary-button" disabled={joiningCode} onClick={()=>{
              setSelectedDiscovery(recommended);
              setJoinPassword("");
              setJoinCode("");
              void join(undefined,recommended.slug);
            }}>Entrar num mundo <ArrowRight aria-hidden="true" size={17} /></button>
          </div>}
          {showSuggestion&&!recommended&&<div className="world-card lobby-compact-card">
            <strong>{availability.allFull?"Mundos públicos lotados":"Nenhum mundo público aberto"}</strong>
            <p className="list-meta">{availability.allFull?"Você pode voltar quando abrir uma vaga.":"Volte quando o primeiro Cozy perpétuo estiver aberto."}</p>
            <button type="button" className="secondary-button" disabled={joiningCode} onClick={()=>void refreshDirectory()}>Atualizar vagas</button>
          </div>}
          {directoryLoading&&<p role="status">Buscando mundos…</p>}
          <label htmlFor="world-search">Nome do mundo</label>
          <div className="inline-actions"><Search size={19}/><input id="world-search" type="search" value={searchWorld} onChange={event=>setSearchWorld(event.target.value)} placeholder="Buscar mundo" /></div>
          {directoryError && <p role="status">A busca está indisponível. Você ainda pode entrar com um código.</p>}
          {!directoryLoading&&!directoryError&&!showSuggestion&&!filteredWorlds.length&&<p>Nenhum mundo encontrado.</p>}
          {!selectedDiscovery&&!joinCode.trim()&&joinError&&<p role="alert">{joinError}</p>}
          {filteredWorlds.filter(world => world.slug !== recommended?.slug).map(world=><button key={world.slug} type="button" className="world-card lobby-compact-card" onClick={()=>{setSelectedDiscovery(world);setJoinPassword("");setJoinError(null);}} style={{textAlign:"left"}}>
            <strong>{world.name} {world.locked && <Lock size={15} aria-label="Com senha"/>}</strong>
            <span className="list-meta" style={{display:"block"}}>{seasonModeLabel(world.mode,world.persistent)} · {world.players}/{world.capacity} jogadores · {world.full?"Lotado":world.status==="open"?"Aguardando":`Dia ${worldDay(world)}`}{PVP_VISIBLE&&` · ${world.combatMode==='competitive'?'Competitivo · PvP':'Cozy · sem PvP'}`}</span>
          </button>)}
          {selectedDiscovery && <div className="world-card lobby-compact-card"><strong>{selectedDiscovery.name}</strong><p className="list-meta">{selectedDiscovery.locked ? "Senha necessária" : "Entrada sem senha"}</p>
            {selectedDiscovery.locked && <input type="password" autoComplete="off" aria-label="Senha do mundo" value={joinPassword} maxLength={64} onChange={event=>setJoinPassword(event.target.value)}/>}
            <button type="button" className="primary-button" disabled={joiningCode || (selectedDiscovery.locked && !joinPassword)} onClick={joinByCode}>Entrar no mundo</button>
            <button type="button" className="secondary-button" onClick={()=>{setSelectedDiscovery(null);setJoinError(null);}}>Voltar</button>
            {joinError && <p role="alert">{joinError}</p>}
          </div>}
        </div>
      </SectionCard>

      <SectionCard title="Entrar por código" className="lobby-card lobby-card--join">
        <div className="form-stack">
          <p className="list-meta">Código do mundo</p>
          <div className="inline-actions" style={{ alignItems: "flex-start" }}>
            <input
              type="text"
              placeholder="KW-XXXXXX"
              value={joinCode}
              maxLength={9}
              onChange={(e) => {setJoinCode(e.target.value.toUpperCase());setSelectedDiscovery(null);}}
              onKeyDown={(e) => e.key === "Enter" && joinByCode()}
              style={{ letterSpacing: "0.1em", fontWeight: 700, flex: 1 }}
              onFocus={() => setSelectedDiscovery(null)}
              data-smoke="join-code-input"
            />
            <button
              className="primary-button"
              type="button"
              onClick={joinByCode}
              disabled={joiningCode || !joinCode.trim()}
              data-smoke="join-code-submit"
            >
              {joiningCode ? "Buscando..." : <><KeyRound size={15} /> Entrar</>}
            </button>
          </div>
          <input type="password" autoComplete="off" placeholder="Senha, se houver" aria-label="Senha para entrar por código" value={joinPassword} maxLength={64} onChange={event=>setJoinPassword(event.target.value)}/>
          {joinError && !selectedDiscovery && joinCode.trim() ? <p role="alert" className="list-meta" style={{ color: "#fecaca" }}>{joinError}</p> : null}
        </div>
      </SectionCard>

      </>}
    </div>
  );
}
