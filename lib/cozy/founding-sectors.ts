export const FOUNDING_SECTORS = [
  {id:"noroeste", name:"Noroeste", center:{q:-16,r:-12}},
  {id:"norte", name:"Norte", center:{q:8,r:-28}},
  {id:"nordeste", name:"Nordeste", center:{q:28,r:-16}},
  {id:"sudoeste", name:"Sudoeste", center:{q:-28,r:16}},
  {id:"sul", name:"Sul", center:{q:-8,r:28}},
  {id:"sudeste", name:"Sudeste", center:{q:16,r:12}},
] as const;

export type FoundingSector = (typeof FOUNDING_SECTORS)[number]["id"];
