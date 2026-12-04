import { Character } from '../../models/character.js';

export class AliasRecord {
  public name!: string;
  public names!: string[];
  public moves?: Map<string, string>;
  public fightCoreId!: number;
  public character?: Character;
}
