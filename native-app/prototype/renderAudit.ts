import type { PaintedLayer, RegionalSpriteSample } from "../comparacao-vila/pintura";
import { type Camera } from "./valley";

export type RenderSample = {at:number;duration:number;width:number;height:number; zooming:boolean;layers?:Partial<Record<PaintedLayer|"terrain"|"scene"|"request",number>>};
type Audit = {
  frames:RenderSample[];
  regionalSprites:RegionalSpriteSample[];
  commits:{at:number;duration:number}[];
  camera?: (camera:Camera)=>void;
  stats?: () => unknown;
};
declare const __KW_VALE_DIAGNOSTIC__: boolean;
declare global {
  interface Window { __valeRenderAudit?:Audit }
}

const permitted = import.meta.env.DEV || (typeof __KW_VALE_DIAGNOSTIC__ !== "undefined" && __KW_VALE_DIAGNOSTIC__);
const query = permitted && typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
export const diagnosticMode = query?.get("diagnostico") === "1";
export const auditAmbient = diagnosticMode && query?.get("ambiente") === "1";
export const renderAudit = diagnosticMode || query?.get("perfil") === "1"
  ? (window.__valeRenderAudit={frames:[],commits:[],regionalSprites:[]} as Audit)
  : undefined;
