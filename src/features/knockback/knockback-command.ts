import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { inject, injectable } from 'inversify';

import { SearchableCommand } from '../../shared/commands/searchable-command.js';
import { Loader } from '../../shared/data/loader.js';
import { SearchResultType } from '../../shared/models/search/search-result-type.js';
import { FullSearch } from '../../shared/search/full-search.js';
import { LogSingleton } from '../../shared/utils/logs-singleton.js';
import { buildKnockbackMessage } from './knockback-message-builder.js';
import { KnockbackMode, knockbackModes } from './knockback-mode.js';

@injectable()
export abstract class KnockbackCommand extends SearchableCommand {
  public constructor(
    search: FullSearch,
    @inject(Loader) protected loader: Loader
  ) {
    super(search);
  }

  public abstract mode: KnockbackMode;
  public abstract get commandNames(): string[];

  public get builders(): SlashCommandBuilder[] {
    return this.commandNames.map<SlashCommandBuilder>((name) => {
      const builder = new SlashCommandBuilder();
      builder
        .setName(name)
        .setDescription(`Get the ${knockbackModes[this.mode].longTerm.toLowerCase()} info for a move`)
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
      // A null result already got a not found reply.
      if (searchResult) {
        await interaction.deleteReply();
      }
      return;
    }

    const target = interaction.options.get('target', false)?.value;
    if (target && typeof target !== 'string') {
      // The deferred reply is public, so swap it for an ephemeral follow-up.
      await interaction.deleteReply();
      await interaction.followUp({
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

    const mode = this.mode === KnockbackMode.AsdiDown ? 'asdi down' : 'cc';

    if (targetCharacter) {
      logger.info(`Knockback command for {mode} {character} and {move} on {target}`, {
        character: searchResult.character.name,
        move: searchResult.move.name,
        mode: mode,
        target: targetCharacter.name,
      });
    } else {
      logger.info(`Knockback command for {mode} {character} and {move}`, {
        character: searchResult.character.name,
        move: searchResult.move.name,
        mode: mode,
      });
    }

    await interaction.editReply(
      buildKnockbackMessage(
        searchResult.character,
        searchResult.move,
        this.mode,
        targetCharacter,
        this.loader.data.filter((character) => character.characterStatistics.weight > 0)
      )
    );
  }
}
