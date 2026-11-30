import { mapPoint } from "@/lib/cozy/map-presentation";
import { orderStartsAt } from "@/lib/cozy/order-presentation";
import type { CozyOrder } from "@/lib/cozy/types";

export default function CozyCaravanMarker({ order, now, scale }: { order: CozyOrder; now: number; scale: number }) {
  if (order.q === undefined || order.r === undefined) return null;
  const { x, y } = mapPoint({ q: order.q, r: order.r });
  const start = orderStartsAt(order);
  const progress = Math.max(0, Math.min(1, (now - start) / Math.max(1, order.arrivesAt - start)));
  // A commercial trip has no map destination. This marker tracks its phase beside the capital.
  const phase = Math.PI * (1.13 + progress * .74);
  const markerX = Math.cos(phase) * 37;
  const markerY = Math.sin(phase) * 31;
  return <g transform={`translate(${x} ${y}) scale(${1 / scale})`} data-caravan-in-transit pointerEvents="none">
    <title>Caravana comercial em viagem</title>
    <path d="M-34 -13Q0 -54 34 -13" stroke="#efd29b" strokeDasharray="2 5" strokeWidth="1.25" fill="none" opacity=".72" />
    <g transform={`translate(${markerX} ${markerY})`}>
      <circle r="10" fill="#202c2a" stroke="#ecc480" />
      <path d="M-6 2v-4h8l2 3h3m-12 2h9M-4-2v-2h4l2 2" fill="none" stroke="#ffe6ac" strokeWidth="1.25" />
      <circle cx="-4" cy="5" r="1.35" fill="#ffe6ac"/>
      <circle cx="3" cy="5" r="1.35" fill="#ffe6ac"/>
    </g>
  </g>;
}
