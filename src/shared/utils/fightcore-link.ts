import { Character } from '../models/character.js';
import { Move } from '../models/move.js';

export function getMoveLink(character: Character, move: Move): string {
  return `https://fightcore.gg/characters/${character.fightCoreId.toString()}/${character.normalizedName}/moves/${move.id.toString()}/${move.normalizedName}?referer=fightcore_bot`;
}
