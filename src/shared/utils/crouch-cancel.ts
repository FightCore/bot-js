import { Move } from '../models/move.js';
import { MoveType } from '../models/move-type.js';

export function canMoveBeCrouchCanceled(move: Move): boolean {
  return (
    move.hits.some((hit) => hit.hitboxes.length > 0) &&
    move.type !== MoveType.grab &&
    move.type !== MoveType.dodge &&
    move.type !== MoveType.throw
  );
}
