import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { processDuplicateHits, processDuplicateHitboxes } from '../../shared/utils/hitbox-utils.js';
import { MoveEmbedCreator } from './move-embed-creator.js';
import { MoveEmbedOptions } from './move-embed-options.js';

export function createMoveEmbedCreator(
  move: Move,
  character: Character,
  options: MoveEmbedOptions = {}
): MoveEmbedCreator {
  return new MoveEmbedCreator(move, character, {
    ...options,
    hitIndex: shouldSeparateHits(move) ? (options.hitIndex ?? 0) : undefined,
  });
}

function shouldSeparateHits(move: Move): boolean {
  // Pre-filter to not do this on small moves.
  if (!move.hits || move.hits.length <= 6) {
    return false;
  }

  // Check that not all move timings can be deduplicated into a single one.
  // Both fox dair and mewtwo nair can be collapsed into 1-2 hits from 7-8.
  const hits = processDuplicateHits(processDuplicateHitboxes(move.hits));
  return hits.length > 4;
}
