import { footprint, HALF_WIDTH, type Luxury, type Piece } from "./valley";
import { extraBuilding } from "./buildingCatalog";

export const lotMeters = 7;
export const doorHeightMeters = [2.1,2.8] as const;

// Fraction of the projected lot span, calibrated against the existing art.
const footprintUse: Partial<Record<Piece["kind"],number>> = {
  house:.92, townhouse:.83, mill:1.12, forge:1.02, hall:.87, tree:1.39,
  crop:.92, bridge:.82, "stone-bridge":.82, shrub:.68, rock:.58,
  fountain:.76, stall:.83, garden:.81, flowers:.61,
  granary:.93, library:.98, market:.83, infirmary:.93, orchard:.85,
  monument:.56, outcrop:.97, conifers:1.60,
  palace:.90, cathedral:.64, guildhall:.94, noblehouse:.76,
  "marble-fountain":.65, "bronze-statue":.49, "formal-garden":.93, cypress:.29,
  quarry:.94,warehouse:.93,bank:.86,port:.94,embassy:.88,watchtower:.47,barracks:.87,tavern:.9,
  temple:.83,university:.93,hospital:.93,theater:.9,plaza:.94,well:.59,aqueduct:.91,
};

// The Imperial sprite includes eaves beyond the estimated 5 × 5 foundation.
const castleUse: Record<Luxury,number> = {
  rustic:.57, prosperous:.73, noble:.87, royal:.98, imperial:1/.94,
};

export function spriteWidth(piece: Piece, artKey: string) {
  const lots = footprint(piece);
  const span = (lots.x + lots.y) * HALF_WIDTH;
  const fraction = piece.kind === "citadel"
    ? castleUse[artKey === "citadel" ? "royal" : piece.luxury ?? "royal"]
    : footprintUse[piece.kind]??footprintUse[extraBuilding(piece.kind)?.art];
  return fraction === undefined ? undefined : Math.round(span*fraction);
}
