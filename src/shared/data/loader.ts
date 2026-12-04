import { inject, injectable } from 'inversify';
import { Logger } from 'winston';

import frameData from '../../assets/framedata.json' with { type: 'json' };
import { Symbols } from '../config/symbols.js';
import { Character } from '../models/character.js';

@injectable()
export class Loader {
  public constructor(@inject(Symbols.Logger) private logger: Logger) {}
  public isOnlineData = false;
  private characters: Character[] | undefined;

  public get data(): Character[] {
    if (this.characters === undefined) {
      return [];
    }

    return this.characters;
  }

  public ensureLoaded(): void {
    if (this.characters) {
      return;
    }

    this.load();
  }

  public load(): void {
    this.characters = this.removeNulls(frameData) as Character[];
    this.isOnlineData = false;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private removeNulls(obj: any): any {
    if (obj === null) {
      return undefined;
    }
    if (typeof obj === 'object') {
      for (const key in obj) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
        obj[key] = this.removeNulls(obj[key]);
      }
    }
    return obj;
  }
}
