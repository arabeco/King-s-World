"use client";

import { useSyncExternalStore } from "react";
import { getUiSettings, setUiSettings, subscribeUiSettings } from "@/lib/ui-settings";
import Link from "next/link";
import { ArrowLeft, BookOpen, ChevronDown, ListTodo, RefreshCw, Vibrate, Volume2 } from "lucide-react";
import type { CozyPayload } from "@/lib/cozy/types";
import { seasonDisplay, seasonPhaseLabel } from "@/lib/cozy/season-display";
import { seasonModeLabel } from "@/lib/game-modes";
import styles from "./cozy-world-menu.module.css";

const syncTime = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

export default function CozyWorldMenu({ data, lastSyncedAt, refreshing, pending, onOrders, onSync }: {
  data: CozyPayload;
  lastSyncedAt: number | null;
  refreshing: boolean;
  pending: boolean;
  onSync: () => void;
  onOrders: () => void;
}) {
  const haptics = useSyncExternalStore(subscribeUiSettings, () => getUiSettings().hapticsEnabled, () => true);
  const sounds = useSyncExternalStore(subscribeUiSettings, () => getUiSettings().uiSoundEnabled, () => true);

  const { world, state, computed } = data;
  const calendar = seasonDisplay(computed.day, computed.durationDays, computed.realDurationDays, world.persistent);
  const worldType = world.persistent
    ? world.mode === "express" ? `Cozy perpétuo · ${seasonModeLabel(world.mode, true)}` : "Cozy perpétuo"
    : `${world.combatMode === "competitive" ? "Competitivo · " : ""}${seasonModeLabel(world.mode)}`;
  const day = world.persistent ? `Dia ${calendar.day}` : `Dia ${calendar.day} de ${calendar.duration}`;
  const realmStatus = state.ascension ? "Reinado arquivado"
    : computed.readOnly ? "Temporada encerrada"
    : computed.started ? day : "Aguardando abertura";
  const syncStatus = refreshing ? "Sincronizando…" : lastSyncedAt
    ? `Última atualização às ${syncTime.format(lastSyncedAt)}`
    : "Aguardando sincronização";

  return (
    <div className={styles.menu}>
      <header className={styles.world}>
        <p>{worldType}</p>
        <h2>{world.name}</h2>
        <span>{realmStatus}{computed.started && !world.persistent && seasonPhaseLabel(world,computed) ? ` · ${seasonPhaseLabel(world,computed)}` : ""}</span>
      </header>
      <div className={styles.actions}>
        <button className={styles.row} type="button" aria-label="Sincronizar reino"
          disabled={refreshing || pending} onClick={onSync}>
          <RefreshCw size={19} aria-hidden="true" />
          <span>Sincronizar reino<small role="status">{syncStatus}</small></span>
        </button>
        <button className={styles.row} type="button" role="switch" aria-label="Feedback tátil" aria-checked={haptics}
          data-command-feedback onClick={() => {
            const settings = getUiSettings();
            setUiSettings({ ...settings, hapticsEnabled: !settings.hapticsEnabled });
          }}>
          <Vibrate size={19} aria-hidden="true" />
          <span>Feedback tátil</span>
          <span className={styles.switch} aria-hidden="true" />
        </button>
        <button className={styles.row} type="button" role="switch" aria-label="Sons de interface" aria-checked={sounds}
          onClick={() => {
            const settings = getUiSettings();
            setUiSettings({ ...settings, uiSoundEnabled: !settings.uiSoundEnabled });
          }}>
          <Volume2 size={19} aria-hidden="true" />
          <span>Sons de interface</span>
          <span className={styles.switch} aria-hidden="true" />
        </button>
        <button className={styles.row} type="button" onClick={onOrders}>
          <ListTodo size={19} aria-hidden="true" /><span>Obras e viagens</span>
        </button>
        <details className={styles.help}>
          <summary className={styles.row}>
            <BookOpen size={19} aria-hidden="true" />
            <span>Como jogar</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <ul>
            <li>Use o Mapa para explorar e encontrar recursos.</li>
            <li>Abra Cidades para cuidar dos moradores e iniciar obras.</li>
            <li>Veja o resultado das suas ordens em Relatos.</li>
          </ul>
        </details>
        <Link className={styles.row} href="/lobby">
          <ArrowLeft size={19} aria-hidden="true" />
          <span>Voltar aos mundos</span>
        </Link>
      </div>
    </div>
  );
}
