"use client";

import { ArrowRight, ShieldAlert } from "lucide-react";
import type { CozyPayload } from "@/lib/cozy/types";
import { hordeForecast } from "@/lib/cozy/horde-forecast";
import CozyTimedOrder, { nextTimedOrder } from "./CozyTimedOrder";
import styles from "./cozy-realm-updates.module.css";

export default function CozyRealmUpdates({ data, now, compact, onOrders, onDefense }: {
  data: CozyPayload; now: number; compact?: boolean; onOrders: () => void; onDefense: () => void;
}) {
  const order = nextTimedOrder(data.state.orders);
  const threat = data.computed.playerThreats?.[0];
  const urgent = !data.world.persistent && hordeForecast(data.computed, now).urgent;

  if (!order && !threat && !urgent && compact) return null;
  return <section className={styles.activity} aria-label="Atividade do reino">
    {(threat || urgent) && <button type="button" className={styles.activityLink} onClick={onDefense}>
      <ShieldAlert size={17} aria-hidden="true" />{threat ? `Ataque a caminho de ${threat.cityName}` : "Horda se aproximando"}
    </button>}
    {order && <CozyTimedOrder order={order} data={data} now={now} compact={compact} onOpen={onOrders} />}
    {!order && !compact && <button type="button" className={styles.activityLink} onClick={onOrders}>Acompanhar ordens <ArrowRight size={15} aria-hidden="true" /></button>}
  </section>;
}
