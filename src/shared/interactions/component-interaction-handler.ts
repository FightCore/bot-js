import { ButtonInteraction, StringSelectMenuInteraction } from 'discord.js';
import { inject, injectable } from 'inversify';
import { Logger } from 'winston';

import { createMoveEmbedCreator } from '../../features/frame-data/create-move-embed-creator.js';
import { MoveEmbedCreator } from '../../features/frame-data/move-embed-creator.js';
import { Symbols } from '../config/symbols.js';
import { FailureStore } from '../data/failure-store.js';
import { SearchResultType } from '../models/search/search-result-type.js';
import { FullSearch } from '../search/full-search.js';
import { FightcoreMoveIdPrefix } from '../search/search-custom-prefixes.js';
import { LogSingleton } from '../utils/logs-singleton.js';
import { BaseInteractionHandler } from './base-interaction-handler.js';
import { parseMoveEmbedOptions } from './create-interaction-id.js';
import { CustomInteractionType, isCustomInteractionType } from './custom-interaction-type.js';

@injectable()
export class ComponentInteractionHandler extends BaseInteractionHandler {
  public constructor(search: FullSearch, @inject(Symbols.Logger) logger: Logger, failureStore: FailureStore) {
    super(search, logger, failureStore);
  }

  public async handle(interaction: ButtonInteraction | StringSelectMenuInteraction): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    let isFromOriginalUser = false;
    const messageMentions = interaction.message.mentions;
    if (messageMentions.repliedUser?.id === interaction.user.id) {
      isFromOriginalUser = true;
    }

    if (interaction.message.interactionMetadata?.user.id === interaction.user.id) {
      isFromOriginalUser = true;
    }

    const value = interaction.isStringSelectMenu() ? interaction.values[0] : interaction.customId;

    const sections = value.split(':');

    let embedCreator: MoveEmbedCreator;

    const interactionType = isCustomInteractionType(sections[0]) ? sections[0] : undefined;
    switch (interactionType) {
      case CustomInteractionType.HitSelect: {
        const characterMove = this.search.search(FightcoreMoveIdPrefix + sections[1]);
        if (characterMove.type !== SearchResultType.Move) {
          logger.error('Move not found for interaction');
          return;
        }

        embedCreator = createMoveEmbedCreator(
          characterMove.move,
          characterMove.character,
          parseMoveEmbedOptions(sections)
        );
        break;
      }
      case CustomInteractionType.CorrectMove:
      case CustomInteractionType.AerialMove: {
        const characterMove = this.search.search(FightcoreMoveIdPrefix + sections[1]);
        if (characterMove.type !== SearchResultType.Move) {
          logger.error('Move not found for interaction');
          return;
        }

        embedCreator = createMoveEmbedCreator(characterMove.move, characterMove.character);
        break;
      }
      case CustomInteractionType.AlternativeAnimation: {
        throw new Error('Not implemented yet: CustomInteractionType.AlternativeAnimation case');
      }
      case undefined: {
        const characterMove = this.search.search(value);
        if (characterMove.type !== SearchResultType.Move) {
          logger.error('Move not found for interaction');
          return;
        }

        embedCreator = createMoveEmbedCreator(characterMove.move, characterMove.character);
        break;
      }
    }

    if (isFromOriginalUser) {
      await interaction.update({
        embeds: embedCreator.createEmbed(),
        components: embedCreator.createComponents(),
      });
      this.failureStore.remove(interaction.message.id);
    } else {
      await interaction.deferUpdate();
      await interaction.followUp({
        flags: 'Ephemeral',
        embeds: embedCreator.createEmbed(),
        components: embedCreator.createComponents(),
      });
    }
  }
}
