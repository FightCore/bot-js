import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { inject, injectable } from 'inversify';

import { SearchableCommand } from '../../shared/commands/searchable-command.js';
import { Loader } from '../../shared/data/loader.js';
import { SearchResultType } from '../../shared/models/search/search-result-type.js';
import { FullSearch } from '../../shared/search/full-search.js';
import { LogSingleton } from '../../shared/utils/logs-singleton.js';
import { KnockbackEmbedCreator } from './knockback-embed-creator.js';

@injectable()
export abstract class KnockbackCommand extends SearchableCommand {
  public constructor(
    search: FullSearch,
    @inject(Loader) protected loader: Loader
  ) {
    super(search);
  }

  public abstract embedCreator: KnockbackEmbedCreator;
  public abstract get commandNames(): string[];

  public get builders(): SlashCommandBuilder[] {
    return this.commandNames.map<SlashCommandBuilder>((name) => {
      const builder = new SlashCommandBuilder();
      builder
        .setName(name)
        .setDescription('Get the crouch cancel info for a move')
        .addStringOption((option) =>
          option
            .setName('character')
            .setDescription('The character executing the move')
            .setRequired(true)
            .setAutocomplete(true)
        )
        .addStringOption((option) =>
          option.setName('move').setDescription('The move to look for').setRequired(true).setAutocomplete(true)
        )
        .addStringOption((option) =>
          option.setName('target').setDescription('The character being attacked').setAutocomplete(true)
        );
      return builder;
    });
  }

  public async handleCommand(interaction: ChatInputCommandInteraction): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    const searchResult = await this.getSearchResultOrNull(interaction);

    if (searchResult?.type !== SearchResultType.Move) {
      return;
    }

    const target = interaction.options.get('target', false)?.value;
    if (target && typeof target !== 'string') {
      await interaction.reply({
        content: 'The target character must be a string.',
        flags: 'Ephemeral',
      });
      return;
    }
    const targetCharacter = this.search.searchCharacter([target as string]);

    if (target && !targetCharacter) {
      await this.sendNoMoveFoundErrorToInteraction(interaction, `${target as string} `, {
        type: SearchResultType.NotFound,
      });
      return;
    }

    logger.info(`Replying with knockback information for {character} and {move}`, {
      character: searchResult.character.name,
      move: searchResult.move.name,
      ...(targetCharacter && { target: targetCharacter.name }),
    });

    const embeds = this.embedCreator.create(searchResult.character, searchResult.move, targetCharacter, this.loader);
    await interaction.reply({
      embeds: embeds,
    });
  }
}
