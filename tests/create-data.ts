import { Character } from '../src/shared/models/character.js';
import { Hit } from '../src/shared/models/hit.js';
import { Move } from '../src/shared/models/move.js';

export function createCharacter(): Character {
  return { fightCoreId: 0, name: '', normalizedName: '' } as Character;
}

export function createMove(): Move {
  const hits: Hit[] = [];
  return { id: 0, name: '', normalizedName: '', hits } as Move;
}

/**
 * Adds a hit and hitbox to the provided move.
 */
export function addHitbox(move: Move): Move {
  move.hits.push({
    id: 1,
    start: 5,
    end: 7,
    hitboxes: [
      {
        id: 1,
        name: 'id0',
        damage: 9,
        angle: 361,
        knockbackGrowth: 100,
        setKnockback: 0,
        baseKnockback: 40,
        effect: 'Normal',
        hitlagAttacker: 6,
        hitlagDefender: 6,
        hitlagAttackerCrouched: 4,
        hitlagDefenderCrouched: 4,
        shieldstun: 6,
        isWeightIndependent: false,
      },
    ],
  });
  return move;
}
