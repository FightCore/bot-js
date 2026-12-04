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
