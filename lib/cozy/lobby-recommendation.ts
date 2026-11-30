type WorldCandidate = {
  slug: string;
  status: string;
  mode: string;
  combatMode?: "cozy" | "competitive";
  persistent?: boolean;
  capacity: number;
  players: number;
  locked: boolean;
  full?: boolean;
};

export function publicCozyAvailability<T extends WorldCandidate>(worlds: readonly T[]) {
  const publicWorlds = worlds.filter(world =>
    world.persistent && world.status === "running" && world.mode === "classic" &&
    world.combatMode === "cozy" && !world.locked);
  const recommended = publicWorlds.filter(world => !(world.full ?? world.players >= world.capacity))
    .sort((a, b) => b.players - a.players || a.slug.localeCompare(b.slug))[0];
  return { recommended, allFull: publicWorlds.length > 0 && !recommended };
}
