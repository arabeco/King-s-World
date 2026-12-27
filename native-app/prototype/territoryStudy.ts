import { readValleySeed, valleyGeography } from "./valleyGeography";
import { type City } from "./cities";
import { type Cell } from "./valley";

export const territoryStudies = [0,15,25,35] as const;
type Increase = typeof territoryStudies[number];
const query = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
declare const __KW_VALE_PLAYTEST__: boolean;
const packaged = typeof __KW_VALE_PLAYTEST__ !== "undefined" && __KW_VALE_PLAYTEST__;
const development = !packaged && import.meta.env?.DEV;
export const isUrbanProof = Boolean(development && query.get("mostra")==="vale-vivo" && query.get("urbanismo")==="1" && query.get("jogar")!=="1" && query.get("laboratorio")!=="1");
export const isEnvironmentProof = isUrbanProof && query.get("natureza")==="1";
export const isFinishProof = isEnvironmentProof || isUrbanProof && query.get("acabamento")==="1";
export const previewSeed = isUrbanProof ? readValleySeed({version:1,seed:query.get("semente")}) : undefined;
export const previewGeography = previewSeed&&valleyGeography(previewSeed);
export const isLandscapeProof = isUrbanProof || Boolean(development && query.get("paisagem")==="1");
export const urbanProjectionHeight = isUrbanProof && query.get("projecao")==="15" ? 15 :
  isUrbanProof && query.get("projecao")==="21" ? 21 : 18;
export const isLaboratory = !!development && query.get("laboratorio") === "1";
export const showcaseMode = development && !isLaboratory && query.get("jogar")!=="1" ? query.get("mostra") : null;
export const isLiveShowcase=showcaseMode==="vale-vivo";
const requested = isLiveShowcase?"25":development && !isLaboratory && query.get("jogar")!=="1" ? query.get("escala") : null;
export const territoryStudy = requested && territoryStudies.find(value=>String(value)===requested);
export const isTerritoryStudy = typeof territoryStudy === "number";
export const isGameplay = !showcaseMode&&!isTerritoryStudy;
export const useEnvironmentArt = isGameplay||isEnvironmentProof;

const separation: Record<Increase, { east: number; south: number }> = {
  0:{east:8,south:1}, 15:{east:10,south:3}, 25:{east:12,south:5}, 35:{east:14,south:6},
};
const spacing = separation[isGameplay ? 25 : isTerritoryStudy ? territoryStudy : 0];
export const studyFactor = isGameplay ? 1.25 : isTerritoryStudy ? 1+territoryStudy/100 : 1;
export const riverShift = isTerritoryStudy || isGameplay ? 12 : 0;

export function shiftCityPoint<T extends Cell>(point: T, city: City["id"]): T {
  if ((!isTerritoryStudy && !isGameplay) || city.startsWith("cidade-")) return point;
  return {
    ...point,
    x: point.x + (city === "vale-verde" ? spacing.east : city==="capital" ? previewGeography?.capitalShift??6 : 6),
    y: point.y + (city === "vila-do-sul" ? spacing.south : 0),
  };
}
