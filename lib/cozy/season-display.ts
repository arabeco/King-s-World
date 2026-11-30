import type {CozyComputed,CozyWorld} from './types';
import {COZY_LIMITS} from './catalog';

const seasons: Record<string, string> = {
 'Consolidação': 'Primavera',
 'Expansão': 'Verão',
 'Fortificação': 'Outono',
 'Êxodo': 'Inverno',
};

export function seasonPhaseLabel(world:CozyWorld,computed:Pick<CozyComputed,'phase'>) {
 if (!world.cityBuildings || world.persistent) return null;
 const season=seasons[computed.phase];
 return season ? `${season} · ${computed.phase}` : null;
}

export function portalOpeningLabel(world:CozyWorld,computed:Pick<CozyComputed,'durationDays'|'realDurationDays'>) {
 if (world.cityBuildings && world.mode === 'express' && !world.persistent) {
  const {day}=seasonDisplay(COZY_LIMITS.exodusDay,computed.durationDays,computed.realDurationDays);
  return `O Portal Central abre no dia ${day} da temporada (dia ${COZY_LIMITS.exodusDay} de jogo).`;
 }
 return 'O Portal Central abre nos últimos 30 dias de jogo.';
}

/** Display the real season duration while retaining the engine's independent game-day clock. */
export function seasonDisplay(day:number,durationDays:number,realDurationDays:number,persistent=false){
 const duration=Math.max(1,Math.round(realDurationDays));
 const scale=Math.max(1,durationDays/duration);
 const realDay = day <= 0 ? 0 : Math.max(1, Math.ceil(day / scale));
 return {day:persistent ? realDay : Math.min(duration, realDay),duration};
}
