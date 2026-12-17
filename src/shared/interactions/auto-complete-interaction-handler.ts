import { ApplicationCommandOptionChoiceData, AutocompleteInteraction, Client } from 'discord.js';
import { inject, injectable } from 'inversify';
import { Logger } from 'winston';

import { AsdiDownCommandNames, CrouchCancelCommandNames } from '../commands/command-names.js';
import { Symbols } from '../config/symbols.js';
import { FailureStore } from '../data/failure-store.js';
import { Loader } from '../data/loader.js';
import { Move } from '../models/move.js';
import { SearchResultType } from '../models/search/search-result-type.js';
import { FullSearch } from '../search/full-search.js';
import { canMoveBeCrouchCanceled } from '../utils/crouch-cancel.js';
import { BaseInteractionHandler } from './base-interaction-handler.js';

@injectable()
export class AutoCompleteInteractionHandler extends BaseInteractionHandler {
  public constructor(
    search: FullSearch,
    @inject(Symbols.Logger) logger: Logger,
    failureStore: FailureStore,
    @inject(Symbols.Client) private client: Client,
    private loader: Loader
  ) {
    super(search, logger, failureStore);
  }

  public async handle(autoCompleteInteraction: AutocompleteInteraction): Promise<void> {
    const focusedValue = autoCompleteInteraction.options.getFocused(true);
    if (focusedValue.name === 'move') {
      await this.handleMoveInteraction(autoCompleteInteraction);
      return;
    }

    await this.handleCharacterInteraction(autoCompleteInteraction);
  }

  private readonly crouchCancelBasedCommands = [...AsdiDownCommandNames, ...CrouchCancelCommandNames];

  private async handleMoveInteraction(autoCompleteInteraction: AutocompleteInteraction): Promise<void> {
    const focusedValue = autoCompleteInteraction.options.getFocused(true);
    const characterText = autoCompleteInteraction.options.getString('character', true);
    const result = this.search.search(`${characterText} ${focusedValue.value}`);

    const mustBeCrouchCancelable = this.crouchCancelBasedCommands.includes(autoCompleteInteraction.commandName);

    if (result.type === SearchResultType.Move) {
      let moves: Move[];
      if (result.possibleMoves.length > 0) {
        moves = result.possibleMoves;
      } else {
        moves = [result.move];
      }

      if (mustBeCrouchCancelable) {
        moves = moves.filter(canMoveBeCrouchCanceled);
      }

      await this.respond(
        autoCompleteInteraction,
        moves.map((move) => ({
          name: move.name,
          value: move.normalizedName,
        }))
      );

      return;
    }

    await this.respond(autoCompleteInteraction, []);
  }

  private async handleCharacterInteraction(autoCompleteInteraction: AutocompleteInteraction): Promise<void> {
    const focusedValue = autoCompleteInteraction.options.getFocused(true);
    const characters = this.search.searchForCharacter(focusedValue.value.split(' '));
    await this.respond(
      autoCompleteInteraction,
      characters.map((character) => ({ name: character.name, value: character.normalizedName }))
    );
  }

  private async respond(
    autoCompleteInteraction: AutocompleteInteraction,
    options: ApplicationCommandOptionChoiceData<string>[]
  ): Promise<void> {
    if (options.length > 25) {
      options = options.slice(0, 25);
    }

    await autoCompleteInteraction.respond(options);
  }
}
