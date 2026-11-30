import { RITE } from "./ascension-rite";
import { cityLoyalty } from "./city-crisis";
import type { CozyHeroRole, CozyState, CozyWorld } from "./types";

type RiteStage = readonly [title: string, challenge: string, careful: string, daring: string, success: string];
type RiteDefinition = {
  name: string;
  title: string;
  description: string;
  art: string;
  narrator: CozyHeroRole;
  stages: readonly RiteStage[];
};

export const PORTAL_RITES = {
  warrior: {
    name: "Rei guerreiro", title: "O Guerreiro", description: "Abra caminho e escolte os viajantes até o Portal.",
    art: "/icons/action-defend.png", narrator: "general",
    stages: [
      ["Batedores na estrada", "O Conselho avistou guardas hostis no caminho mais curto.", "Reconhecer as trilhas em turnos", "Seguir direto pela passagem", "Os batedores marcaram uma rota para as famílias."],
      ["A ponte estreita", "Uma caravana espera passagem antes do anoitecer.", "Escoltar a caravana em pequenos grupos", "Conduzir todos numa só travessia", "A última carroça cruzou a ponte em segurança."],
      ["A guarda do Portal", "Os guardiões exigem uma demonstração de disciplina.", "Organizar uma guarda para o caminho", "Avançar em formação até o Portal", "Os guardiões abriram caminho para a comitiva."],
    ],
  },
  prosperous: {
    name: "Rei próspero", title: "O Próspero", description: "Reúna artesãos e mercadores para equipar a grande caravana.",
    art: "/icons/resource-gold-v1.png", narrator: "administrator",
    stages: [
      ["A lista da caravana", "O Conselho precisa planejar a bagagem da travessia.", "Conferir o estoque de cada cidade", "Reunir os mantimentos no entreposto", "A caravana tem provisões para o caminho."],
      ["O trabalho dos artesãos", "As carroças precisam de rodas e ferramentas confiáveis.", "Distribuir o trabalho entre oficinas", "Concentrar a montagem na capital", "As oficinas entregaram a última carroça."],
      ["Mercado ao pé do Portal", "Faltam os acordos finais para abrir a rota aos mercadores.", "Negociar cada acordo em separado", "Reunir todos os mercadores na feira", "Os mercadores abriram a nova rota e acompanharam a comitiva."],
    ],
  },
  beloved: {
    name: "Rei amado", title: "O Amado", description: "Reúna as cidades e leve a voz de cada comunidade ao Portal.",
    art: "/icons/influence-society.png", narrator: "sage",
    stages: [
      ["Convites nas praças", "O Conselho quer ouvir as comunidades antes da partida.", "Receber uma delegação de cada vez", "Convocar uma grande assembleia", "Cada comunidade encontrou seu lugar na travessia."],
      ["Uma despedida para todos", "Famílias e viajantes querem se despedir das cidades.", "Celebrar em cada bairro", "Reunir a caravana numa festa comum", "As praças enviaram flores, cantos e cartas."],
      ["O compromisso das cidades", "As delegações esperam a palavra do soberano junto ao Portal.", "Ouvir as famílias e renovar os compromissos", "Conduzir a cerimônia diante de todos", "As delegações renovaram o compromisso e seguiram juntas."],
    ],
  },
} as const satisfies Record<string,RiteDefinition>;

export type PortalRitePath = keyof typeof PORTAL_RITES;
export type PortalRiteChoice = "careful" | "daring";
export type PortalRiteState = {
  path: PortalRitePath;
  attempt: number;
  step: number;
} & ({status:"ready"|"failed"|"complete"} | {status:"waiting"; readyAt:number; successPercent:number});

export const PORTAL_RITE_LEGACY = 50;
export const PORTAL_RITE_CHOICES = ["careful","daring"] as const;
const choiceDays = {careful:1,daring:0.5};

export function isPortalRitePath(path: unknown): path is PortalRitePath {
  return typeof path==="string" && Object.prototype.hasOwnProperty.call(PORTAL_RITES,path);
}

export function usesPortalRites(world: CozyWorld) {
  return Boolean(world.cityBuildings&&!world.persistent);
}

export function portalRiteStartStep(state:CozyState,path:PortalRitePath) {
  return state.portalRite?.status==="failed"&&state.portalRite.path===path?state.portalRite.step:0;
}

export function portalRiteChoices(state: CozyState, path: PortalRitePath, step:number, power:number, now:number, dayMs:number, endsAt:number|null) {
  const stages=PORTAL_RITES[path].stages;
  const stage=stages[step];
  if(!stage)return [];
  const readiness = path==="warrior" ? power/RITE.expedition.enemyPower :
    path==="prosperous" ? (state.resources.materials/RITE.provisions.materials+state.resources.supplies/RITE.provisions.supplies)/2 :
    state.cities.reduce((sum,city)=>sum+cityLoyalty(city),0)/Math.max(1,state.cities.length)/100;
  const bonus=Math.round(15*Math.max(0,Math.min(1,readiness)));
  return PORTAL_RITE_CHOICES.map((id,index)=>{
    const readyAt=now+Math.round(choiceDays[id]*dayMs);
    return {
      id,label:stage[2+index],readyAt,days:choiceDays[id],
      successPercent:(id==="careful"?80:55)+bonus,
      fits:endsAt===null||readyAt+Math.round((stages.length-step-1)*choiceDays.daring*dayMs)<endsAt,
    };
  });
}
