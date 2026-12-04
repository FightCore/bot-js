import { ChatInputCommandInteraction, InteractionResponse, SlashCommandBuilder } from 'discord.js';
import { injectable } from 'inversify';

import { NotFoundEmbedCreator } from '../embeds/not-found-embed-creator.js';
import { SearchResultType } from '../models/search/search-result-type.js';
import { FullSearch } from '../search/full-search.js';
import { SearchResult } from '../search/search-result.js';
import { LogSingleton } from '../utils/logs-singleton.js';
import { MessageCleaner } from '../utils/message-cleaner.js';
import { Command } from './command.js';

const MAX_CONTENT_LENGTH = 75;

@injectable()
export abstract class SearchableCommand implements Command {
  public constructor(protected search: FullSearch) {}

  public abstract get commandNames(): string[];
  public abstract get builders(): SlashCommandBuilder[];
  public abstract handleCommand(interaction: ChatInputCommandInteraction): Promise<void>;

  protected async getSearchResultOrNull(interaction: ChatInputCommandInteraction): Promise<SearchResult | null> {
    const character = interaction.options.get('character', true).value;
    const move = interaction.options.get('move', true).value;

    if (!character || !move) {
      const characterString = character ? character.toString() : '';
      const moveString = move ? move.toString() : '';
      const searchResult: SearchResult = {
        type: SearchResultType.NotFound,
      };
      await this.sendNoMoveFoundErrorToInteraction(interaction, `${characterString} ${moveString}`, searchResult);
      return null;
    }

    const characterMove = this.search.search(`${character.toString()} ${move.toString()}`);

    if (characterMove.type === SearchResultType.MoveNotFound || characterMove.type === SearchResultType.NotFound) {
      await this.sendNoMoveFoundErrorToInteraction(
        interaction,
        `${character.toString()} ${move.toString()}`,
        characterMove
      );
      return null;
    }

    return characterMove;
  }

  protected sendNoMoveFoundErrorToInteraction(
    interaction: ChatInputCommandInteraction,
    content: string,
    searchResult: SearchResult
  ): Promise<InteractionResponse> {
    const logger = LogSingleton.createContextLogger(interaction);

    if (content.length > MAX_CONTENT_LENGTH) {
      content = `${content.substring(0, MAX_CONTENT_LENGTH)}...`;
    }

    content = MessageCleaner.removeIllegalCharacters(content);

    logger.warn(`No character or move found for "{content}"`, { content });

    const embeds =
      searchResult.type === SearchResultType.MoveNotFound
        ? NotFoundEmbedCreator.createMoveNotFoundEmbed(searchResult.character, content)
        : NotFoundEmbedCreator.createNotFoundEmbed(content);

    return interaction.reply({ embeds });
  }
}
