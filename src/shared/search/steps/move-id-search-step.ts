import { inject, injectable } from 'inversify';

import { AliasParser } from '../../data/alias-parser.js';
import { SearchResultType } from '../../models/search/search-result-type.js';
import { IntermediateSearchResult } from '../intermediate-search-result.js';
import { FightcoreMoveIdPrefix } from '../search-custom-prefixes.js';
import { SearchStep } from '../search-step.js';
import { SearchStepOrder } from '../search-step-order.js';

@injectable()
export class MoveIdSearchStep implements SearchStep {
  public constructor(@inject(AliasParser) private readonly aliasParser: AliasParser) {}
  public get order(): number {
    return SearchStepOrder.MoveIdSearch;
  }

  public search(searchResult: IntermediateSearchResult): IntermediateSearchResult | null {
    const query = searchResult.remainder.toLowerCase().trim();
    if (query.startsWith(FightcoreMoveIdPrefix)) {
      const moveIdString = query.substring('fcmoveid:'.length).trim();
      const moveId = parseInt(moveIdString);

      const alias = this.aliasParser.aliases.find((alias) => alias.character?.moves.some((move) => move.id === moveId));
      if (!alias) {
        return null;
      }

      const move = alias.character?.moves.find((move) => move.id === moveId);
      if (!move) {
        return null;
      }

      return {
        type: SearchResultType.Move,
        character: alias.character,
        move: move,
        possibleMoves: [],
        isFinal: true,
        remainder: '',
      };
    }

    return null;
  }
}
