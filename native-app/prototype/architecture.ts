import { luxuryCost, luxuryOrder, spend, type Campaign } from "./campaign";
import { cities, cityAt, type City } from "./cities";
import { hasLuxuryArt, luxuryLevels, supportsLuxury, type Kind, type Luxury, type Piece } from "./valley";

export type Architecture = { preferences: Partial<Record<City["id"], Luxury>> };
export const defaultLuxury: Luxury = "rustic";

const legacyLuxury: Record<string,Luxury> = { simple:"rustic", ornate:"noble", majestic:"royal" };

function readLuxury(value: unknown): Luxury | undefined {
  if (typeof value !== "string") return undefined;
  if (Object.hasOwn(luxuryLevels,value)) return value as Luxury;
  if (Object.hasOwn(legacyLuxury,value)) return legacyLuxury[value];
}

export function readPieceLuxury(
  kind: Kind, luxury: unknown, legacyEra: unknown,
): Luxury | undefined {
  // The old era chose the sprite. The old luxury only added accessories.
  if (hasLuxuryArt(kind)) return readLuxury(legacyEra) ?? readLuxury(luxury);
  if (supportsLuxury(kind)) return readLuxury(luxury);
}

export function readArchitecture(value: unknown,places = cities): Architecture {
  const preferences: Architecture["preferences"] = {};
  if (!value || typeof value !== "object" || !("preferences" in value)) return {preferences};
  const saved = value.preferences;
  if (!saved || typeof saved !== "object") return {preferences};
  for (const {id} of places) {
    if (!Object.hasOwn(saved,id)) continue;
    const entry = (saved as Record<string,unknown>)[id];
    const luxury = entry && typeof entry === "object"
      ? readLuxury("era" in entry ? entry.era : undefined) ?? readLuxury("luxury" in entry ? entry.luxury : undefined)
      : readLuxury(entry);
    if (luxury) preferences[id] = luxury;
  }
  return {preferences};
}

export function applyCityArchitecture(piece: Piece, architecture: Architecture,places = cities): Piece {
  if (piece.kind === "citadel") return { ...piece,luxury:defaultLuxury };
  const city = cityAt(piece,places);
  if (!city || !hasLuxuryArt(piece.kind)) return piece;
  return { ...piece, luxury:architecture.preferences[city.id] ?? defaultLuxury };
}

export function refinishBuilding(pieces:Piece[],piece:Piece,luxury:Luxury,campaign?:Campaign){
  if(!pieces.includes(piece)||!supportsLuxury(piece.kind))return;
  if(campaign&&(luxuryOrder.indexOf(luxury)>luxuryOrder.indexOf(campaign.rank)||
    luxuryOrder.indexOf(luxury)<=luxuryOrder.indexOf(piece.luxury??"rustic")))return;
  const paid=campaign?spend(campaign,luxuryCost(luxury)):undefined;
  if(campaign&&!paid)return;
  return {pieces:pieces.map(item=>item===piece?{...piece,luxury}:item),campaign:paid??undefined};
}
