import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { StandardMoveEmbedCreator } from './standard-move-embed-creator.js';
import { SeparateHitboxMoveEmbedCreator } from './separate-hitbox-move-embed-creator.js';

export function createMoveEmbedCreator(
  move: Move,
  character: Character,
  index = 0
): SeparateHitboxMoveEmbedCreator | StandardMoveEmbedCreator {
  // TODO: Hardcode list? This doesn't use the deduplicated hits.
  if (move.hits && move.hits.length > 6) {
    return new SeparateHitboxMoveEmbedCreator(move, character, index);
  }

  return new StandardMoveEmbedCreator(move, character);
}
