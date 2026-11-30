import { ChevronRight } from "lucide-react";
import { cityStructures, RESEARCHES } from "@/lib/cozy/catalog";
import { orderMapLabel, orderProgress, orderQueued, orderStartsAt } from "@/lib/cozy/order-presentation";
import type { CozyOrder, CozyPayload } from "@/lib/cozy/types";
import { crownRemaining } from "./CozyCrownUI";
import CozySymbol from "./CozySymbol";
import styles from "./cozy-timed-order.module.css";

export function nextTimedOrder(orders: CozyOrder[]) {
  return [...orders].sort((a, b) => Number(orderQueued(a)) - Number(orderQueued(b)) ||
    (orderQueued(a) ? orderStartsAt(a) - orderStartsAt(b) : a.arrivesAt - b.arrivesAt))[0];
}

export default function CozyTimedOrder({ order, now, data, compact = Boolean(data.world.cityBuildings || data.world.persistent), onOpen }: {
  order: CozyOrder; now: number; data: CozyPayload; compact?: boolean; onOpen?: () => void;
}) {
  const city = data.state.cities.find(entry => entry.id === order.cityId);
  const structure = city && cityStructures(city).find(entry => entry.id === order.sector);
  const research = RESEARCHES.find(entry => entry.id === order.research);
  const queued = orderQueued(order);
  const at = queued ? orderStartsAt(order) : order.arrivesAt;
  const title = structure ? `${structure.name} · ${city.name}` : research?.name ?? orderMapLabel(order);
  const label = queued ? order.tradeRoute ? "Parte em" : "Começa em"
    : order.tradeRoute || order.returning || order.miniMission ? "Retorna em"
    : order.kind === "upgrade" || order.kind === "research" ? "Conclui em" : "Chega em";
  const phase = queued ? "Na fila" : order.tradeRoute || order.returning || order.miniMission ? "Voltando ao reino"
    : order.kind === "upgrade" || order.kind === "research" ? "Em andamento" : "A caminho";
  const content = <>
    <CozySymbol name="time" size={22} />
    <span className={styles.name}><strong>{title}</strong>
      <small>{at <= now ? "Confirmando no reino…" : compact ? phase : <>{label} <time dateTime={new Date(at).toISOString()}>{crownRemaining(at, now)}</time></>}</small>
    </span>
    {onOpen && <ChevronRight size={17} aria-hidden="true" />}
    <progress className={styles.progress} max={100} value={orderProgress(order, now)} aria-label={`Progresso de ${title}`} />
  </>;
  return onOpen
    ? <button type="button" className={styles.order} onClick={onOpen}>{content}</button>
    : <div className={styles.order}>{content}</div>;
}
