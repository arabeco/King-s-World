"use client";

import { useEffect, useRef, useState } from "react";
import type { RealmAdviceStatus } from "@/lib/cozy/realm-advice";
import CozyCouncilTestAd, { hasCouncilTestAd } from "./CozyCouncilTestAd";
import styles from "./cozy-realm-advice.module.css";

export default function CozyRealmAdvice({ worldId }: { worldId: string }) {
  const endpoint = `/api/worlds/${encodeURIComponent(worldId)}/cozy/advice`;
  const [status, setStatus] = useState<RealmAdviceStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [videoAfter, setVideoAfter] = useState<string | null>(null);
  const pending = useRef(false);
  const requestId = useRef<string | null>(null);

  async function load(id: string | null, signal?: AbortSignal) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, id
        ? { method: "POST", body: id, cache: "no-store", signal }
        : { cache: "no-store", signal });
      if (!response.ok) throw new Error("Não foi possível carregar a dica.");
      const result: RealmAdviceStatus = await response.json();
      if (!signal?.aborted) {
        // The account-wide quota drops from three to two on the first free answer.
        setVideoAfter(id && result.limit === 3 && result.remaining === 2 && result.entries[0]?.id === id
          && hasCouncilTestAd() ? id : null);
        setStatus(result);
        requestId.current = null;
      }
    } catch {
      if (!signal?.aborted) setError("Não foi possível carregar a dica. Tente novamente.");
    } finally {
      if (!signal?.aborted) {
        pending.current = false;
        setBusy(false);
      }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(null, controller.signal);
    return () => {
      controller.abort();
      pending.current = false;
    };
  }, [endpoint]);

  useEffect(() => {
    if (!status || busy) return;
    const remaining = Date.parse(status.resetsAt) - Date.now();
    // Retry from a user action if a rollover refresh fails.
    if (remaining < 0 && error) return;
    const timer = window.setTimeout(() => void load(null), Math.max(1000, remaining + 1000));
    return () => window.clearTimeout(timer);
  }, [endpoint, status, busy, error]);

  function ask() {
    requestId.current ??= crypto.randomUUID();
    void load(requestId.current);
  }

  return (
    <div className={styles.advice}>
      <div className={styles.controls}>
        <p aria-live="polite">
          {status ? `${status.remaining} de ${status.limit} consultas disponíveis hoje` : busy ? "Consultando…" : null}
        </p>
        {status ? (
          <button type="button" className="primary-button"
            onClick={status.remaining === 0 ? () => void load(null) : ask}
            disabled={busy || (status.remaining === 0 && !error)}>
            {busy ? "Consultando…" : status.remaining === 0 && error ? "Tentar novamente" : "Pedir dica"}
          </button>
        ) : error && (
          <button type="button" className="primary-button" onClick={() => void load(null)}>Tentar novamente</button>
        )}
      </div>
      {status?.remaining === 0 && <p>Novas consultas à meia-noite, no horário de Brasília.</p>}
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite">
        {status?.entries.map((entry, index) => (
          <section className={styles.answer} aria-label={index === 0 ? "Dica mais recente" : "Dica anterior"} key={entry.id}>
            <ul>{entry.tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
            {videoAfter === entry.id ? <CozyCouncilTestAd answerId={entry.id} /> : status.sponsor?.after === entry.id && (
              <aside className={styles.sponsor} aria-label="Publicidade">
                <small>Publicidade</small>
                <strong>{status.sponsor.name}</strong>
                <p>{status.sponsor.message}</p>
              </aside>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
