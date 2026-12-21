import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { inject, injectable } from 'inversify';

import { SearchableCommand } from '../../shared/commands/searchable-command.js';
import { Loader } from '../../shared/data/loader.js';
import { SearchResultType } from '../../shared/models/search/search-result-type.js';
import { FullSearch } from '../../shared/search/full-search.js';
import { LogSingleton } from '../../shared/utils/logs-singleton.js';
import { createMoveEmbedCreator } from './create-move-embed-creator.js';

@injectable()
export class FrameDataCommand extends SearchableCommand {
  public constructor(
    search: FullSearch,
    @inject(Loader) private readonly loader: Loader
  ) {
    super(search);
  }

  public get commandNames(): string[] {
    return ['framedata'];
  }

  public get builders(): SlashCommandBuilder[] {
    const builder = new SlashCommandBuilder();
    builder
      .setName('framedata')
      .setDescription('Get the frame data from the specified character and move')
      .addStringOption((option) =>
        option
          .setName('character')
          .setDescription('The character to get the move for')
          .setRequired(true)
          .setAutocomplete(true)
      )
      .addStringOption((option) =>
        option.setName('move').setDescription('The move to look for').setRequired(true).setAutocomplete(true)
      );
    return [builder];
  }

  public async handleCommand(interaction: ChatInputCommandInteraction): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    const searchResult = await this.getSearchResultOrNull(interaction);

    if (searchResult?.type !== SearchResultType.Move) {
      // A null result already got a not found reply.
      if (searchResult) {
        await interaction.deleteReply();
      }
      return;
    }

    const embedCreator = createMoveEmbedCreator(searchResult.move, searchResult.character);
    logger.info(`Frame data command for {character} and {move}`, {
      character: searchResult.character.name,
      move: searchResult.move.name,
    });
    await interaction.editReply({
      embeds: embedCreator.createEmbed(),
      components: embedCreator.createComponents(),
    });
  }
}
