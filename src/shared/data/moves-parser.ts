import moves from '../../assets/moves.json' with { type: 'json' };
import { MoveAlias } from './moves/move-alias.js';
import { Normalizer } from './normalizer.js';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class MovesParser {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
  private static readonly moveAliases: MoveAlias[] = moves;

  public static search(query: string): string {
    // Filter out any non-alphanumeric characters from the query.
    // The moves.json is built based on the old FightCore Bot and uses
    // the normalized format.
    const filteredQuery = Normalizer.normalize(query);

    for (const move of this.moveAliases) {
      for (const alias of move.alias) {
        if (alias === filteredQuery) {
          return move.move;
        }
      }
    }

    return query;
  }
}
