import { CustomInteractionType } from './custom-interaction-type.js';

export function createHitSelectInteractionId(moveId: number, hitIndex: number): string {
  return `${CustomInteractionType.HitSelect}:${moveId}:${hitIndex}`;
}
