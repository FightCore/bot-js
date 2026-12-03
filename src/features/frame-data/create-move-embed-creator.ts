import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { StandardMoveEmbedCreator } from './standard-move-embed-creator.js';
import { SeparateHitboxMoveEmbedCreator } from './separate-hitbox-move-embed-creator.js';
import { processDuplicateHits, processDuplicateHitboxes } from '../../shared/utils/hitbox-utils.js';

export function createMoveEmbedCreator(
  move: Move,
  character: Character,
  index = 0
): SeparateHitboxMoveEmbedCreator | StandardMoveEmbedCreator {
  // Pre-filter to not do this on small moves.
  if (move.hits && move.hits.length > 6) {
    const hits = processDuplicateHits(processDuplicateHitboxes(move.hits));
    // Check that not all move timings can be deduplicated into a single one.
    // Both fox dair and mewtwo nair can be collapsed into 1-2 hits from 7-8.
    if (hits.length > 4) {
      return new SeparateHitboxMoveEmbedCreator(move, character, index);
    }
  }

  return new StandardMoveEmbedCreator(move, character);
}
