import type { CozyCity, CozyResources } from "./types";
import { cityLoyalty } from "./city-crisis";

const ORDERS = [
  { id: "festival", name: "Dar uma festa", event: "Festa na praça", cost: { supplies: 100 }, days: 1, satisfaction: 12, loyalty: 0,
    description: "Sirva mantimentos na praça para levantar o ânimo do povo." },
  { id: "visit", name: "Visitar a cidade", event: "Visita do soberano", cost: { supplies: 30 }, days: 1, satisfaction: 0, loyalty: 8,
    description: "Ouça os moradores e fortaleça a lealdade à Coroa." },
  { id: "tax_relief", name: "Perdoar impostos", event: "Impostos perdoados", cost: { supplies: 20 }, days: 2, satisfaction: 4, loyalty: 2,
    description: "Por dois dias de jogo, a Coroa abre mão do ouro da contribuição local." },
  { id: "fair", name: "Promover uma feira", event: "Feira dos mercadores", cost: { materials: 80 }, days: 2, satisfaction: 0, loyalty: 0,
    description: "Durante dois dias de jogo, mercadores podem trazer trocas à cidade." },
  { id: "tournament", name: "Promover um torneio", event: "Torneio na praça", cost: { materials: 80 }, days: 2, satisfaction: 0, loyalty: 0,
    description: "Durante dois dias de jogo, a cidade pode receber uma decisão sobre os festejos." },
] as const satisfies readonly {
  id: string; name: string; event: string; cost: Partial<CozyResources>;
  days: number; satisfaction: number; loyalty: number; description: string;
}[];

export type CozyRoyalOrder = (typeof ORDERS)[number]["id"];

export function royalOrderQuotes(city: CozyCity, satisfaction: number, now: number, dayMs: number) {
  return ORDERS.map(order => {
    const dates = city.life?.royalOrders;
    const lastAt = order.id === "fair" || order.id === "tournament"
      ? Math.max(dates?.fair ?? -Infinity, dates?.tournament ?? -Infinity)
      : dates?.[order.id] ?? -Infinity;
    const readyAt = lastAt + order.days * dayMs;
    return {
      ...order,
      readyAt: readyAt > now ? readyAt : null,
      satisfaction: Math.min(order.satisfaction, 100 - (city.life?.contentment ?? satisfaction)),
      loyalty: Math.min(order.loyalty, 100 - cityLoyalty(city)),
    };
  });
}

export function cityRoyalEvents(city: CozyCity, now: number, dayMs: number) {
  return ORDERS.flatMap(order => {
    const at = city.life?.royalOrders?.[order.id];
    if(at===undefined||at>now)return [];
    const endsAt=at+order.days*dayMs;
    return endsAt>now?[{id:order.id,name:order.event,endsAt}]:[];
  });
}
