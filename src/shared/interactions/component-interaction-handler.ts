import { ButtonInteraction, MessageFlags, StringSelectMenuInteraction } from 'discord.js';
import { inject, injectable } from 'inversify';
import { Logger } from 'winston';

import { createFeedbackModal } from '../../features/feedback/feedback-modal.js';
import { createMoveEmbedCreator } from '../../features/frame-data/create-move-embed-creator.js';
import { MoveEmbedCreator } from '../../features/frame-data/move-embed-creator.js';
import { buildKnockbackMessage, parseKnockbackViewId } from '../../features/knockback/knockback-message-builder.js';
import { Symbols } from '../config/symbols.js';
import { FailureStore } from '../data/failure-store.js';
import { Loader } from '../data/loader.js';
import { SearchResultType } from '../models/search/search-result-type.js';
import { FullSearch } from '../search/full-search.js';
import { FightcoreMoveIdPrefix } from '../search/search-custom-prefixes.js';
import { LogSingleton } from '../utils/logs-singleton.js';
import { BaseInteractionHandler } from './base-interaction-handler.js';
import { parseMoveEmbedOptions } from './create-interaction-id.js';
import { CustomInteractionType, isCustomInteractionType } from './custom-interaction-type.js';

@injectable()
export class ComponentInteractionHandler extends BaseInteractionHandler {
  public constructor(
    search: FullSearch,
    @inject(Symbols.Logger) logger: Logger,
    failureStore: FailureStore,
    @inject(Loader) private loader: Loader
  ) {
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

    if (isCustomInteractionType(sections[0]) && sections[0] === CustomInteractionType.Feedback) {
      // Anyone can give feedback, it never changes the original message.
      await interaction.showModal(createFeedbackModal(parseInt(sections[1]), parseMoveEmbedOptions(sections)));
      logger.info(`Showing feedback info about move with id {moveId}`, { moveId: parseInt(sections[1]) });
      return;
    }

    // Acknowledge within Discord's 3 second window.
    await interaction.deferUpdate();

    if (isCustomInteractionType(sections[0]) && sections[0] === CustomInteractionType.KnockbackView) {
      await this.handleKnockbackView(interaction, sections, isFromOriginalUser);
      return;
    }

    // A message already switched to Components V2 (knockback view) can't go back to embeds,
    // so a click from a stale render of the old embed is dropped.
    if (isFromOriginalUser && interaction.message.flags.has(MessageFlags.IsComponentsV2)) {
      logger.debug('Ignoring stale embed interaction on a Components V2 message');
      return;
    }

    let embedCreator: MoveEmbedCreator;

    const interactionType = isCustomInteractionType(sections[0]) ? sections[0] : undefined;
    switch (interactionType) {
      case CustomInteractionType.HitSelect: {
        const characterMove = this.search.search(FightcoreMoveIdPrefix + sections[1]);
        if (characterMove.type !== SearchResultType.Move) {
          logger.error('Move not found for interaction');
          return;
        }

        const options = parseMoveEmbedOptions(sections);
        logger.info(`Selected hit for {character} with {move} on index {hitIndex}`, {
          character: characterMove.character.name,
          move: characterMove.move.name,
          hitIndex: options.hitIndex ?? 'default',
        });
        embedCreator = createMoveEmbedCreator(characterMove.move, characterMove.character, options);
        break;
      }
      case CustomInteractionType.CorrectMove:
      case CustomInteractionType.AerialMove: {
        const characterMove = this.search.search(FightcoreMoveIdPrefix + sections[1]);
        if (characterMove.type !== SearchResultType.Move) {
          logger.error('Move not found for interaction');
          return;
        }

        const command = interactionType === CustomInteractionType.CorrectMove ? 'Correct move' : 'Aerial move';
        logger.info(`{command} changed to {character} with {move}`, {
          command,
          character: characterMove.character.name,
          move: characterMove.move.name,
        });

        embedCreator = createMoveEmbedCreator(characterMove.move, characterMove.character);
        break;
      }
      case CustomInteractionType.AlternativeAnimation: {
        const characterMove = this.search.search(FightcoreMoveIdPrefix + sections[1]);
        if (characterMove.type !== SearchResultType.Move) {
          logger.error('Move not found for interaction');
          return;
        }

        const options = parseMoveEmbedOptions(sections);

        logger.info(`Selected animation for {character} with {move} on index {animationIndex}`, {
          character: characterMove.character.name,
          move: characterMove.move.name,
          animationIndex: options.animationIndex ?? 'default',
        });

        embedCreator = createMoveEmbedCreator(characterMove.move, characterMove.character, options);
        break;
      }
      case CustomInteractionType.KnockbackView: {
        throw new Error('Not implemented yet: CustomInteractionType.KnockbackView case');
      }
      case CustomInteractionType.Feedback:
      case CustomInteractionType.FeedbackModal: {
        throw new Error('Feedback interactions are handled before the move embed is created');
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
      await interaction.editReply({
        embeds: embedCreator.createEmbed(),
        components: embedCreator.createComponents(),
      });
      this.removeFromFailureStore(interaction);
    } else {
      await interaction.followUp({
        flags: 'Ephemeral',
        embeds: embedCreator.createEmbed(),
        components: embedCreator.createComponents(),
      });
    }
  }

  private removeFromFailureStore(interaction: ButtonInteraction | StringSelectMenuInteraction): void {
    const userMessageId = interaction.message.reference?.messageId;
    if (userMessageId) {
      this.failureStore.remove(userMessageId);
    }
  }

  private async handleKnockbackView(
    interaction: ButtonInteraction | StringSelectMenuInteraction,
    sections: string[],
    isFromOriginalUser: boolean
  ): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    const state = parseKnockbackViewId(sections);
    const characterMove = state ? this.search.search(FightcoreMoveIdPrefix + state.moveId.toString()) : undefined;
    if (!state || characterMove?.type !== SearchResultType.Move) {
      logger.error('Move not found for knockback interaction');
      return;
    }

    const characters = this.loader.data.filter((character) => character.characterStatistics.weight > 0);
    const target = characters.find((character) => character.id === state.targetId);
    const message = buildKnockbackMessage(characterMove.character, characterMove.move, state.mode, target, characters);

    if (target) {
      logger.info(`Knockback interaction for {character} with {move} on {target}`, {
        character: characterMove.character.name,
        move: characterMove.move.name,
        target: target.name,
      });
    } else {
      logger.info(`Knockback interaction for {character} with {move}`, {
        character: characterMove.character.name,
        move: characterMove.move.name,
      });
    }

    if (isFromOriginalUser) {
      this.removeFromFailureStore(interaction);
      await interaction.editReply({ ...message, embeds: [], content: null });
    } else {
      logger.info('Interaction was not from the original user');
      // Others get their own copy so they don't change the original poster's view.
      await interaction.followUp({ ...message, flags: [message.flags, MessageFlags.Ephemeral] });
    }
  }
}
