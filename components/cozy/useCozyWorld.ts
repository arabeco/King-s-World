"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {newerCozySnapshot} from "@/lib/cozy/snapshot-order";
import {predictCozyPayload} from "@/lib/cozy/predict";
import {triggerHaptic} from "@/lib/ui-feedback";
import type { CozyAction, CozyPayload, CozySector } from "@/lib/cozy/types";

export type CozyCommand = CozyAction | { type: "start_world" };
type PendingCommand = { action: CozyCommand; requestId: string; playerId?: string };
/** A tap waiting for the server. Optimistic taps already show their predicted result. */
type Preview = { base: CozyPayload; value: CozyPayload | null };
type QueuedCommand = {
  command: PendingCommand;
  optimistic: boolean;
  at: number;
  preview?: Preview;
  resolve: (ok: boolean) => void;
};
type SendStatus = "ok" | "rejected" | "uncertain" | "stale";

const startedActions = new Set<CozyCommand["type"]>([
  "upgrade", "plan_upgrade", "plan_city_works", "research", "plan_research",
  "recruit", "decree", "city_decision", "city_royal_order",
]);
const rewardActions = new Set<CozyCommand["type"]>([
  "book_goal_reward", "council_claim_rescue",
]);
const milestones = new Set<CozyCommand["type"]>([
  "quest", "book_founder_reward", "book_chapter_reward", "wonder", "ascend",
]);
const workReportTitles = new Set(["Obra concluída", "Setor concluído", "Pesquisa concluída"]);

function pendingKey(worldId: string, playerId: string) {
  return `kw-cozy-pending:${encodeURIComponent(worldId)}:${encodeURIComponent(playerId)}`;
}
function restorePending(key: string, playerId?: string): PendingCommand | null {
  for (const store of [() => localStorage, () => sessionStorage]) {
    try {
      const storage = store(), raw = storage.getItem(key);
      if (!raw) continue;
      const value = raw.length <= 4096 ? JSON.parse(raw) : null;
      if (value && typeof value === "object" && !Array.isArray(value) &&
          typeof value.requestId === "string" && /^[a-zA-Z0-9_-]{8,128}$/.test(value.requestId) &&
          value.action && typeof value.action === "object" && !Array.isArray(value.action) &&
          typeof value.action.type === "string" && value.action.type.length > 0 && value.action.type.length <= 64) {
        if(value.action.type==='read_reports'){storage.removeItem(key);continue;}
        if(value.playerId!==undefined && value.playerId!==playerId){storage.removeItem(key);continue;}
        return { action: value.action, requestId: value.requestId, ...(playerId?{playerId}:{}) };
      }
      storage.removeItem(key);
    } catch { /* Disabled storage or an invalid receipt must not prevent entry. */ }
  }
  return null;
}
function savePending(key: string, command: PendingCommand | null) {
  for (const store of [() => localStorage, () => sessionStorage]) {
    try {
      const storage = store();
      if (command) storage.setItem(key, JSON.stringify(command));
      else storage.removeItem(key);
    } catch { /* In-memory recovery and server idempotency remain available. */ }
  }
}

/**
 * The browser sends intentions; the API settles and saves them. A tap that the shared rules
 * can foresee changes the screen at once (like Elite/Glyph) and is confirmed in the background.
 */
export function useCozyWorld(worldId: string) {
  const [payload, setPayload] = useState<CozyPayload | null>(null);
  const queue = useRef<QueuedCommand[]>([]);
  const [queueVersion, setQueueVersion] = useState(0);
  const uncertainRef = useRef<PendingCommand | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uncertain, setUncertainState] = useState<PendingCommand | null>(null);
  const setUncertain = useCallback((value: PendingCommand | null) => { uncertainRef.current = value; setUncertainState(value); }, []);
  const [clock, setClock] = useState(Date.now());
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [lastAction, setLastAction] = useState<PendingCommand | null>(null);
  const alive = useRef(true);
  const inFlight = useRef(false);
  const writeVersion = useRef(0);
  const serverOffset = useRef(0);
  const epoch=useRef(0),readingEpoch=useRef<number|null>(null),currentPayload=useRef<CozyPayload|null>(null);
  const receiptScope = useRef<string | null>(null);
  const acknowledging=useRef<{epoch:number;promise:Promise<boolean>}|null>(null);
  const noticeRequests = useRef(new Map<string,Promise<boolean>>());
  const endpoint = `/api/worlds/${encodeURIComponent(worldId)}/cozy`;

  const accept = useCallback((next:CozyPayload,requestEpoch:number)=>{
    if(!alive.current||requestEpoch!==epoch.current||!newerCozySnapshot(currentPayload.current,next))return;
    const scope = pendingKey(worldId, next.state.playerId);
    if (receiptScope.current !== scope) {
      receiptScope.current = scope;
      setUncertain(restorePending(scope,next.world.persistent?next.state.playerId:undefined));
    }
    const previous = currentPayload.current;
    if (previous?.state.playerId === next.state.playerId && next.serverNow - previous.serverNow <= 60_000) {
      const knownReports = new Set(previous.state.reports.map(report => report.id));
      if (next.state.reports.some(report => report.at >= previous.serverNow &&
          workReportTitles.has(report.title) && !knownReports.has(report.id))) {
        triggerHaptic("success");
      }
    }
    currentPayload.current=next;serverOffset.current=next.serverNow-Date.now();setClock(next.serverNow);setPayload(next);setLastSyncedAt(Date.now());
  },[worldId,setUncertain]);

  const refresh = useCallback(async () => {
    const requestEpoch=epoch.current;
    if(inFlight.current||readingEpoch.current===requestEpoch)return;
    readingEpoch.current=requestEpoch;
    const startedBeforeWrite = writeVersion.current;
    const readIsCurrent = () => alive.current && requestEpoch === epoch.current &&
      startedBeforeWrite === writeVersion.current && !inFlight.current;
    const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),20_000);
    setRefreshing(true);
    try {
      const response = await fetch(endpoint, { cache: "no-store",signal:controller.signal });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || "O reino não respondeu. Tente novamente.",
        );
      if (readIsCurrent()) {
        accept(result as CozyPayload, requestEpoch);
        if (!uncertainRef.current) setError(null);
      }
    } catch (reason) {
      if (readIsCurrent() && !uncertainRef.current)
        setError(
          controller.signal.aborted
            ? "O reino demorou a responder. Tente sincronizar novamente."
            : reason instanceof TypeError
            ? "Não foi possível alcançar o reino. Verifique a conexão e tente sincronizar novamente."
            : reason instanceof SyntaxError
            ? "A resposta do reino chegou incompleta. Tente sincronizar novamente."
            : reason instanceof Error
            ? reason.message
            : "Não foi possível sincronizar o reino.",
        );
    } finally {
      window.clearTimeout(timeout);
      if(readingEpoch.current===requestEpoch)readingEpoch.current=null;
      if (alive.current&&requestEpoch===epoch.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [accept, endpoint]);

  useEffect(() => {
    alive.current = true;
    epoch.current+=1;inFlight.current=false;readingEpoch.current=null;currentPayload.current=null;serverOffset.current=0;
    setPayload(null);setLoading(true);setError(null);setUncertain(null);setPending(false);setLastAction(null);setLastSyncedAt(null);
    for (const item of queue.current.splice(0)) item.resolve(false);
    setQueueVersion(version => version + 1);
    receiptScope.current = null;
    void refresh();
    const interval = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 30_000);
    const clockInterval = window.setInterval(
      () => { if (!document.hidden) setClock(Date.now() + serverOffset.current); },
      1000,
    );
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      alive.current = false;
      window.clearInterval(interval);
      window.clearInterval(clockInterval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [refresh,setUncertain]);

  useEffect(() => {
    if (!payload || pending) return;
    const arrivals = payload.state.orders.map((order) => order.arrivesAt);
    if(payload.state.portalRite?.status==="waiting")arrivals.push(payload.state.portalRite.readyAt);
    for(const order of payload.state.orders)
      if(order.planned&&!order.planned.started&&order.planned.startsAt-payload.serverNow<=30_000)
        arrivals.push(order.planned.startsAt);
      for(const benefit of payload.state.allianceBenefits??[])if(benefit.allianceId===payload.state.allianceId)arrivals.push(benefit.until);
    for(const benefit of payload.state.sanctuaryBenefits??[])arrivals.push(benefit.until);
    for(const threat of payload.computed.sanctuaryThreats??[])arrivals.push(threat.arrivesAt);
    if(payload.computed.endsAt)arrivals.push(payload.computed.endsAt);
    for(const city of Object.values(payload.computed.cityLife)){
      if(city.effectEndsAt)arrivals.push(city.effectEndsAt);
      for(const event of city.royalEvents??[])arrivals.push(event.endsAt);
    }
    const book=payload.state.kingdomBook;
    if(!payload.computed.readOnly&&book?.happySince!==undefined&&!book.completed?.["happy-day"])
      arrivals.push(book.happySince+payload.computed.dayMs);
    if (payload.computed.nextHorde)
      arrivals.push(payload.computed.nextHorde.arrivesAt);
    if (payload.allianceGifts && payload.allianceGifts.resetsAt-payload.serverNow<=30_000)
      arrivals.push(payload.allianceGifts.resetsAt);
    const next = Math.min(...arrivals.filter((at) => at > payload.serverNow));
    // The regular poll already covers distant arrivals.
    if (!Number.isFinite(next) || next-payload.serverNow>30_000) return;
    const timer = window.setTimeout(
      () => { if(!document.hidden)void refresh(); },
      Math.max(
        1000,
        Math.min(30_000, next - (Date.now() + serverOffset.current) + 1200),
      ),
    );
    return () => window.clearTimeout(timer);
  }, [payload, pending, refresh]);

  /** Sends one command and applies the server's answer. Never touches the tap queue. */
  const send = useCallback(
    async (command: PendingCommand, optimistic: boolean): Promise<SendStatus> => {
      if (!currentPayload.current?.state.playerId) return "stale";
      const playerId = currentPayload.current.state.playerId;
      if (currentPayload.current.world.persistent && command.playerId!==playerId) return "rejected";
      const commandKey = pendingKey(worldId, playerId);
      const requestEpoch=epoch.current;
      const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),20_000);
      if(!optimistic){setError(null);setLastAction(null);}
      savePending(commandKey, command);
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          signal:controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(command),
        });
        const result = await response.json();
        if(!alive.current||requestEpoch!==epoch.current)return "stale";
        if (!response.ok) {
          if (response.status >= 500) {
            // The write may have committed before a later read or proxy failed.
            // Preserve the receipt so a retry can never spend twice.
            setUncertain(command);
            setError(
              result.error ||
                "O reino ainda não confirmou esta ação. Consulte o mesmo pedido novamente.",
            );
            return "uncertain";
          }
          // A definitive rejection contains no successful state change on the server.
          setError(`${result.error || "Não foi possível concluir esta ação."}${optimistic ? " A ação foi desfeita." : ""}`);
          triggerHaptic("blocked");
          setUncertain(null);
          savePending(commandKey, null);
          return "rejected";
        }
        accept(result as CozyPayload,requestEpoch);
        setUncertain(null);
        setError(null);
        setLastAction(command);
        if (milestones.has(command.action.type)) triggerHaptic("milestone");
        else if (rewardActions.has(command.action.type)) triggerHaptic("success");
        savePending(commandKey, null);
        return "ok";
      } catch {
        if(!alive.current||requestEpoch!==epoch.current)return "stale";
        setUncertain(command);
        setError(
          "A conexão caiu antes da confirmação. Confira a mesma ação abaixo para receber o resultado com segurança.",
        );
        return "uncertain";
      } finally {
        window.clearTimeout(timeout);
      }
    },
    [accept, endpoint, worldId, setUncertain],
  );

  const syncQueueState = useCallback(() => {
    setQueueVersion(version => version + 1);
    setPending(queue.current.some(item => !item.optimistic));
  }, []);

  /** Sends queued taps one at a time, in the order the player made them. */
  const pump = useCallback(async () => {
    if (inFlight.current) return;
    while (queue.current.length && alive.current) {
      const requestEpoch = epoch.current;
      const item = queue.current[0];
      inFlight.current = true;
      writeVersion.current += 1;
      let status: SendStatus;
      try { status = await send(item.command, item.optimistic); }
      finally { if (requestEpoch === epoch.current) inFlight.current = false; }
      if (requestEpoch !== epoch.current || !alive.current) return;
      queue.current.shift();
      item.resolve(status === "ok");
      if (status !== "ok") {
        // Later taps were planned on top of this one: undo them too.
        const dropped = queue.current.splice(0);
        dropped.forEach(next => next.resolve(false));
        if (item.optimistic || dropped.some(next => next.optimistic)) setLastAction(null);
      }
      syncQueueState();
    }
  }, [send, syncQueueState]);

  const enqueue = useCallback((command: PendingCommand, optimistic: boolean, at = Date.now() + serverOffset.current, preview?: Preview) => {
    const promise = new Promise<boolean>(resolve => {
      queue.current.push({ command, optimistic, at, preview, resolve });
    });
    syncQueueState();
    void pump();
    return promise;
  }, [pump, syncQueueState]);

  /** Confirmed snapshot plus every tap still on its way to the server. */
  const displayed = useMemo(() => {
    let view = payload;
    if (!view) return view;
    for (const item of queue.current) {
      if (!item.optimistic) continue;
      if (item.preview?.base !== view) {
        item.preview = { base: view, value: predictCozyPayload(view, item.command.action, Math.max(item.at, view.serverNow)) };
      }
      view = item.preview.value ?? view;
    }
    return view;
  // queueVersion marks changes to the queue, which lives in a ref.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, queueVersion]);
  const displayedRef = useRef(displayed);
  displayedRef.current = displayed;

  // Read acknowledgement has no spending intent to recover. It must never reserve
  // the gameplay command slot or overwrite its persisted receipt/error/feedback.
  const acknowledgeReports=useCallback(()=>{
    const requestEpoch=epoch.current;
    if(!alive.current||!currentPayload.current)return Promise.resolve(false);
    if(acknowledging.current?.epoch===requestEpoch)return acknowledging.current.promise;
    const promise=(async()=>{
      const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),5000);
      try{
        const response=await fetch(endpoint,{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:{type:'read_reports'},requestId:crypto.randomUUID(),playerId:currentPayload.current?.state.playerId})});
        if(!response.ok)return false;
        const next=await response.json();
        if(!alive.current||requestEpoch!==epoch.current)return false;
        if(!inFlight.current)accept(next as CozyPayload,requestEpoch);
        return true;
      }catch{return false;}
      finally{window.clearTimeout(timeout);if(acknowledging.current?.epoch===requestEpoch)acknowledging.current=null;}
    })();
    acknowledging.current={epoch:requestEpoch,promise};return promise;
  },[accept,endpoint]);

  const acknowledgeNotice = useCallback((id: string) => {
    const requestEpoch = epoch.current;
    if (!alive.current || !currentPayload.current || (!currentPayload.current.world.persistent && !id.startsWith("report:"))) return Promise.resolve(false);
    if (currentPayload.current.state.seenNotices?.includes(id)) return Promise.resolve(true);
    const key = `${requestEpoch}:${id}`;
    const pendingNotice = noticeRequests.current.get(key);
    if (pendingNotice) return pendingNotice;
    const promise = (async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(endpoint, {
          method:"POST", signal:controller.signal, headers:{"Content-Type":"application/json"},
          body:JSON.stringify({action:{type:"notice_seen",id},requestId:crypto.randomUUID(),playerId:currentPayload.current?.state.playerId}),
        });
        if (!response.ok || !alive.current || requestEpoch !== epoch.current) return false;
        const next=await response.json() as CozyPayload;
        if(!inFlight.current)accept(next,requestEpoch);
        return true;
      } catch {
        return false;
      } finally {
        window.clearTimeout(timeout);
        noticeRequests.current.delete(key);
      }
    })();
    noticeRequests.current.set(key,promise);
    return promise;
  },[accept,endpoint]);

  const act = useCallback(
    (action: CozyCommand) => {
      if(action.type==='notice_seen')return acknowledgeNotice(action.id);
      if (uncertainRef.current) {
        triggerHaptic("blocked");
        return Promise.resolve(false);
      }
      if(action.type==='read_reports')return acknowledgeReports();
      const view = displayedRef.current;
      if (!view?.state.playerId) return Promise.resolve(false);
      // A command that needs the server's answer first keeps the old one-at-a-time lock.
      if (queue.current.some(item => !item.optimistic)) return Promise.resolve(false);
      const signature = JSON.stringify(action);
      if (queue.current.some(item => JSON.stringify(item.command.action) === signature)) {
        return Promise.resolve(false);
      }
      const command = { action, requestId: crypto.randomUUID(),
        ...(view.world.persistent ? {playerId:view.state.playerId} : {}) };
      const at = Math.max(Date.now() + serverOffset.current, view.serverNow);
      const predicted = predictCozyPayload(view, action, at);
      setLastAction(null);
      if (predicted) {
        setError(null);
        displayedRef.current = predicted;
        if (startedActions.has(action.type)) triggerHaptic("medium");
        return enqueue(command, true, at, { base: view, value: predicted });
      }
      return enqueue(command, false);
    },
    [enqueue,acknowledgeReports,acknowledgeNotice],
  );

  return {
    payload: displayed,
    isWorkPending: (cityId: string, sector: CozySector) => queue.current.some(({ command: { action } }) =>
      ((action.type === "upgrade" || action.type === "plan_upgrade") && action.cityId === cityId && action.sector === sector) ||
      (action.type === "plan_city_works" && action.cityId === cityId && action.works.some(work => work.sector === sector))),
    recruitmentPending: queue.current.some(item => item.command.action.type === "recruit"),
    /** Taps already on screen that the server hasn't confirmed yet. */
    syncing: queue.current.length > 0,
    loading,
    refreshing,
    pending,
    error,
    uncertain,
    clock,
    lastSyncedAt,
    lastAction,
    refresh,
    act,
    retryCommand: () => {
      const command = uncertainRef.current;
      if (!command || queue.current.length) return Promise.resolve(false);
      return enqueue(command, false);
    },
    clearError: () => setError(null),
  };
}
