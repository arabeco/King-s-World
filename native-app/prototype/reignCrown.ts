import type { Luxury } from "./valley";
import { reignScenes } from "./reignScenes";

export const citadelIllustrations:Record<Luxury,string>={
  rustic:new URL("./art/citadel-luxury-rustic.webp",import.meta.url).href,
  prosperous:new URL("./art/citadel-luxury-prosperous.webp",import.meta.url).href,
  noble:new URL("./art/citadel-luxury-noble.webp",import.meta.url).href,
  royal:new URL("./art/citadel.webp",import.meta.url).href,
  imperial:new URL("./art/citadel-luxury-imperial.webp",import.meta.url).href,
};

export const crownRoomArt={
  today:reignScenes.council,
  cities:reignScenes.works,
  court:new URL("./art/interface/royal-arcade.webp",import.meta.url).href,
  world:reignScenes.town,
  expedition:reignScenes.fieldwork,
  legacy:new URL("./art/interface/ascension-valley.webp",import.meta.url).href,
};
