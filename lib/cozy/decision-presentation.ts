const cityWeights: Record<string, string> = {
 crisis: 'alto',
 repairs: 'alto',
 'volunteer-watch': 'alto',
 families: 'médio',
 'loyalty-petition': 'médio',
 caravan: 'médio',
 garrison: 'médio',
 square: 'muito baixo',
 'temple-meeting': 'muito baixo',
};

export function cityDecisionWeight(id: string): string {
 return cityWeights[id.split(':').at(-1) ?? ''] ?? 'baixo';
}

/** Presentation only: stories never change costs, outcomes or influence. */
export function cityDecisionStory(id:string):string {
 const key=id.split(':').at(-1);
 const stories:Record<string,string>={
  crisis:'Os moradores se reúnem na praça. Uma resposta sua pode devolver a confiança.',
  repairs:'Entre pedras e telhas, os vizinhos já começaram a ajudar. Falta decidir como apoiar a obra.',
  families:'Há inquietação pelas ruas. Os representantes vieram conversar com você.',
  watch:'Os vigias voltaram da estrada. É hora de cuidar das reservas da cidade.',
  'volunteer-watch':'A notícia da ameaça correu pelas ruas. Moradores foram aos portões para ajudar na vigia.',
  'loyalty-petition':'Representantes dos bairros pedem que a Coroa ouça suas reivindicações.',
  'harvest-feast':'As bancas estão cheias depois da colheita. Os vizinhos propõem dividir a fartura na praça.',
  market:'As bancas abriram cedo. Os mercadores querem negociar os excedentes da cidade.',
  barter:'Uma carroça chegou à praça com ferramentas e mantimentos. O que faz mais falta por aqui?',
  workshops:'Os artesãos têm uma proposta para fazer as oficinas renderem um pouco mais.',
  caravan:'Uma caravana procura apoio. Há uma rota segura e outra que promete mais.',
  garrison:'A guarda precisa cobrir as estradas. Alguns moradores se ofereceram para ajudar nos turnos.',
  'factory-order':'Os mercadores fizeram uma encomenda. A cidade também pode usar esse estoque.',
  'temple-meeting':'Moradores de vários bairros pediram um encontro no Templo para conversar sobre o que a cidade precisa.',
  economy:'Os artesãos abriram as oficinas. Um pequeno apoio pode ajudar o trabalho do dia.',
  society:'Os vizinhos trouxeram ideias para a praça. Como você quer acolher o encontro?',
  levy:'As famílias e as oficinas precisam de apoio. Você decide a prioridade de hoje.',
  square:'A colheita chegou à praça. Como você quer repartir esse momento?',
 };
 return stories[key??'']??'Os moradores trouxeram uma questão do dia. Escolha como cuidar da cidade.';
}
