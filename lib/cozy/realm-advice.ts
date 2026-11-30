import { cityStructureLimit, cityStructures, cityUpgradeCost } from "./catalog";
import type { CozyState } from "./types";

export type RealmAdviceStatus = {
  resetsAt: string;
  limit: 3 | 5;
  remaining: number;
  entries: { id: string; tips: string[] }[];
  sponsor: { after: string; name: string; message: string } | null;
};

const quantity = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

function constructionAdvice(state: CozyState) {
  const materials = Math.floor(state.resources.materials);
  const next = state.cities.flatMap(city => {
    if (state.orders.some(order => order.kind === "upgrade" && order.cityId === city.id)) return [];
    const limit = cityStructureLimit(city);
    return cityStructures(city)
      .filter(({ id }) => city.sectors[id] < limit)
      .map(({ id, name }) => ({
        city: city.name, structure: name, level: city.sectors[id] + 1,
        cost: cityUpgradeCost(state, city, city.sectors[id]),
      }));
  }).sort((left, right) => left.cost - right.cost)[0];

  if (!next) return state.orders.some(order => order.kind === "upgrade")
    ? "As próximas obras dependem das que já estão na fila. Abra Ordens do reino para acompanhar os prazos."
    : "As estruturas das suas cidades chegaram ao nível máximo. Confira as Conquistas para escolher outro objetivo.";

  const balance = materials - next.cost;
  const project = `${next.structure} nível ${next.level} em ${next.city} custa ${quantity.format(next.cost)} materiais.`;
  return balance < 0
    ? `${project} Você tem ${quantity.format(materials)} e faltam ${quantity.format(-balance)}. ${state.allianceId ? "Veja as ofertas em Trocas ou espere a produção." : "Confira no Tesouro o ritmo de produção antes de decidir."}`
    : `${project} Se escolher essa obra, sobram ${quantity.format(balance)} materiais para outros planos.`;
}

export function realmAdviceTopics(state: CozyState): string[] {
  const capital = state.cities.find(city => city.capital) ?? state.cities[0];
  const { gold, supplies } = state.resources;
  return [
    constructionAdvice(state),
    capital?.life && capital.life.contentment < 50
      ? `${capital.name} está com ${quantity.format(capital.life.contentment)}% de satisfação. Abra as decisões da cidade e veja as opções para cuidar da população.`
      : supplies < 100
        ? `O Tesouro tem ${quantity.format(supplies)} suprimentos. Confira a produção antes de comprometer o estoque com novos planos.`
        : "Abra as decisões da cidade e compare o custo de cada opção antes de escolher.",
    gold < 100
      ? "Seu ouro está baixo. Compare o custo de uma obra com o de uma negociação e escolha qual faz sentido agora."
      : "Abra o tesouro e escolha quanto do seu ouro quer reservar para as próximas obras.",
    "Abra as fontes de influência pra ver em qual área seu reino mais cresceu até agora.",
    state.orders.some(order => order.kind === "upgrade")
      ? "Há uma obra nas suas ordens. Veja quando ela termina antes de comprometer materiais com o próximo projeto."
      : "Na Infraestrutura, compare o custo e os efeitos de duas melhorias antes de iniciar sua próxima obra.",
    state.cities.length > 1
      ? "Compare os níveis das suas cidades e escolha em qual quer concentrar a próxima obra."
      : "Ao olhar o mapa, confira os arredores da sua capital e conheça as opções que aparecem ao tocar no terreno.",
    "Abra os Relatos para conferir o que já aconteceu no reino e quais decisões ficaram registradas.",
    "Veja as fontes de influência do reino e escolha uma atividade que você queira explorar hoje.",
    state.allianceId
      ? "Passe pela sua aliança para ver as trocas disponíveis e combinar planos com os outros jogadores."
      : "Na Sociedade, confira como funcionam as alianças se quiser encontrar gente com quem jogar e negociar.",
    "Confira as Conquistas do reino para ver quais marcos já atingiu e escolher um próximo objetivo.",
  ];
}
