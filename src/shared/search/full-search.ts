import { injectable, multiInject } from 'inversify';

import { CleanMessage } from '../cleaning/clean-message.js';
import { Search } from '../data/search.js';
import { Character } from '../models/character.js';
import { SearchResultType } from '../models/search/search-result-type.js';
import { IntermediateSearchResult } from './intermediate-search-result.js';
import { SearchResult } from './search-result.js';
import { SearchStep } from './search-step.js';

@injectable()
export class FullSearch {
  private readonly searchSteps: SearchStep[];

  public constructor(
    @multiInject('SearchSteps') searchSteps: SearchStep[],
    private readonly oldSearch: Search
  ) {
    this.searchSteps = searchSteps.sort((a, b) => a.order - b.order);
  }

  public search(query: string): SearchResult {
    query = CleanMessage.execute(query);

    let intermediateResult: IntermediateSearchResult = {
      type: SearchResultType.None,
      remainder: query,
      isFinal: false,
    };

    for (const step of this.searchSteps) {
      const result = step.search(intermediateResult);
      if (result === null) {
        continue;
      }

      intermediateResult = result;

      if (result.isFinal) {
        const { type, character, move, possibleMoves } = result;

        if (type === SearchResultType.Character) {
          if (character === undefined) {
            throw new Error('Final Character search result is missing a character');
          }

          return { type, character };
        }

        if (type === SearchResultType.Move) {
          if (character === undefined || move === undefined || possibleMoves === undefined) {
            throw new Error('Final Move search result is missing a character, move or possible moves');
          }

          return { type, character, move, possibleMoves };
        }

        if (type === SearchResultType.MoveList) {
          if (character === undefined || possibleMoves === undefined) {
            throw new Error('Final MoveList search result is missing a character or possible moves');
          }

          return { type, character, possibleMoves };
        }

        if (type === SearchResultType.MoveNotFound) {
          if (character === undefined) {
            throw new Error('Final MoveNotFound search result is missing a character');
          }

          return { type, character };
        }

        if (type === SearchResultType.None || type === SearchResultType.NotFound) {
          return { type: SearchResultType.NotFound };
        }

        // Only Help remains; adding a new SearchResultType makes this a compile error.
        return { type };
      }
    }

    return {
      type: SearchResultType.NotFound,
    };
  }

  public searchCharacter(keyWords: string[]): Character | undefined {
    return this.oldSearch.searchCharacter(keyWords);
  }

  public searchForCharacter(keyWords: string[]): Character[] {
    return this.oldSearch.searchForCharacter(keyWords);
  }
}
