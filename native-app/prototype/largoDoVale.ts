import { newCampaign } from "./campaign";
import { campaignOpening, campaignPlaces } from "./foundation";
import { clearNaturalGrowth, territoryError } from "./cities";
import { cellsOf, key, placementError, withValleyGeography, type Kind, type Piece } from "./valley";

export const largoCenter = {x:25.2,y:16.0};

export function largoOpening() {
  const seed = {version:2 as const,seed:"playtest-imperial"};
  return withValleyGeography(seed, () => {
    const opening = campaignOpening(seed);
    let pieces = opening.pieces.filter(piece =>
      !(piece.kind==="road" && piece.y===16 && piece.x>=21 && piece.x<26));
    const places = campaignPlaces([]);
    const planned: [Kind,number,number,0|1][] = [
      ["hall",20,13,0], ["tavern",22,13,0], ["townhouse",24,13,0],
      ["house",25,14,1], ["market",23,11,1], ["forge",22,19,0],
      ["plaza",22,15,0], ["fountain",24,16,0], ["garden",25,15,0],
      ["garden",23,17,1], ["garden",22,18,0], ["crop",20,18,0],
      ["tree",22,12,0], ["tree",25,12,1], ["tree",24,19,0], ["tree",20,20,1],
      ["shrub",24,14,0], ["shrub",25,13,0], ["flowers",21,17,0],
    ];
    function add(piece: Piece) {
      const land=clearNaturalGrowth(piece,pieces,places);
      if(territoryError(piece,land,places)) return;
      pieces=[...land,piece];
    }
    for(const [kind,x,y,facing] of planned) add({kind,x,y,facing,
      luxury:["hall","tavern","townhouse","house","market","forge"].includes(kind)?"prosperous":undefined});
    const used=new Set(pieces.filter(piece=>piece.kind!=="road"&&piece.kind!=="stone").flatMap(cellsOf).map(key));
    for(const y of [14,15,16,17,18]) for(const x of [21,22,23,24,25,26,27]) {
      if((x<23&&y===18)||(y===14&&x>=26)||(y>=17&&x>=26)||used.has(key({x,y})))continue;
      add({kind:"stone",surface:true,x,y,facing:0});
    }
    // The opposite bank is a wooded landing beyond the capital's reserve.
    const bank: [Kind,number,number][] = [
      ["road",32,16], ["road",33,16], ["road",34,17],
      ["tree",32,14], ["shrub",33,15], ["tree",35,14], ["tree",35,17],
      ["shrub",33,18], ["tree",34,18], ["tree",32,20], ["shrub",31,14],
      ["tree",25,20], ["tree",27,21], ["tree",26,23], ["shrub",27,19], ["flowers",26,18],
    ];
    for(const [kind,x,y] of bank) {
      const piece: Piece={kind,x,y,facing:0,natural:kind==="road"?undefined:true};
      if(!placementError(piece,pieces)) pieces=[...pieces,piece];
    }
    return {...opening,pieces,architecture:{preferences:{}},council:{},
      campaign:{...newCampaign(Date.now()),rank:"prosperous" as const,stock:{food:110,materials:170,gold:85}}};
  });
}
