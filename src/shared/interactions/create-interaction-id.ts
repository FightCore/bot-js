import { CustomInteractionType } from './custom-interaction-types.js';

export function createHitSelectInteractionId(moveId: number, hitIndex: number): string {
  return `${CustomInteractionType.HitSelect}:${moveId}:${hitIndex}`;
}
