import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { injectable } from 'inversify';

import { Command } from '../../shared/commands/command.js';
import { Search } from '../../shared/data/search.js';
import { SearchResultType } from '../../shared/models/search/search-result-type.js';
import { LogSingleton } from '../../shared/utils/logs-singleton.js';
import { CharacterEmbedCreator } from './character-embed-creator.js';

@injectable()
export class CharacterCommand implements Command {
  public constructor(private readonly search: Search) {}
  public get commandNames(): string[] {
    return ['character'];
  }

  public get builders(): SlashCommandBuilder[] {
    const builder = new SlashCommandBuilder();
    builder
      .setName('character')
      .setDescription('Get the information about a specific character.')
      .addStringOption((option) =>
        option.setName('character').setDescription('The character to look for').setRequired(true).setAutocomplete(true)
      );
    return [builder];
  }

  public async handleCommand(interaction: ChatInputCommandInteraction): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    const character = interaction.options.get('character', true).value as string;

    const characterSearch = this.search.search(character);
    if (characterSearch.type === SearchResultType.Character) {
      logger.info(`Character command for {character}`, {
        character: characterSearch.character.name,
      });
      const embed = CharacterEmbedCreator.createCharacterEmbed(characterSearch.character);
      await interaction.editReply({ embeds: embed });
    } else {
      await interaction.deleteReply();
    }
  }
}
