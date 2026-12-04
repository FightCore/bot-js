import { inject, injectable } from 'inversify';

import moveData from '../../assets/names.json' with { type: 'json' };
import { Loader } from './loader.js';
import { AliasRecord } from './models/alias-record.js';

@injectable()
export class AliasParser {
  private readonly _aliases: AliasRecord[] = structuredClone(moveData) as unknown as AliasRecord[];

  public constructor(@inject(Loader) loader: Loader) {
    for (const alias of this._aliases) {
      const localCharacter = loader.data.find((character) => character.name === alias.name);
      if (localCharacter) {
        alias.character = localCharacter;
      }

      alias.names.push(alias.name);
      alias.moves = new Map<string, string>(Object.entries(alias.moves ?? {}));
    }
  }

  public get aliases(): AliasRecord[] {
    return this._aliases;
  }
}
