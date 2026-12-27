import type { Architecture } from "./architecture";
import type { City } from "./cities";
import type { TerritoryRoad } from "./territorialRoads";
import type { Piece } from "./valley";
import type { ValleySeed } from "./valleyGeography";
import { campaignScene } from "./campaignScene";

const models: Partial<Record<Piece["kind"], string>> = {
  crop:"Cultivo",orchard:"Carvalho",house:"Villa",townhouse:"Villa",noblehouse:"Villa",citadel:"Castelo",palace:"Audiencia",
  hall:"Audiencia",market:"Feira",stall:"Feira",forge:"Oficina",mill:"Oficina",granary:"Celeiro",
  library:"Audiencia",guildhall:"Audiencia",cathedral:"Audiencia",infirmary:"Audiencia",
  tree:"Carvalho",conifers:"Espinheiro",cypress:"Espinheiro",shrub:"Arbusto",flowers:"Flores",
  garden:"Flores","formal-garden":"Flores",rock:"Rocha",outcrop:"Rocha",
  fountain:"Fonte","marble-fountain":"Fonte","water-garden":"Fonte",
};

const largoModels: Partial<Record<Piece["kind"], string>> = {
  townhouse:"CasaAzul",tavern:"Estalagem",plaza:"Terraco",garden:"Canteiro",
};

export function projectCampaign3D(pieces:Piece[],roads:TerritoryRoad[],cities:City[],architecture:Architecture,seed?:ValleySeed,largo=false) {
  const scene=campaignScene(pieces,roads,cities,architecture,seed);
  return {
    largo,
    world:scene.world,
    towns:cities.map(city=>[city.wall.x,city.wall.y,city.wall.radius]),
    roads:scene.roads.map(road=>({...road,points:road.points.map(point=>[point.x,point.y])})),
    pieces:scene.pieces.map(({piece,size,rank,surface,bridge})=>{
      const model=bridge?"Ponte":surface?"Solo":
        (largo?largoModels[piece.kind]:undefined)??models[piece.kind]??"Villa";
      return [piece.x,piece.y,size.x,size.y,model,rank,piece.facing,piece.kind,piece.natural===true] as const;
    }),
  };
}
