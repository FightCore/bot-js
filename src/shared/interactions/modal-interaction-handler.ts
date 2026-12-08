import { MessageFlags, ModalSubmitInteraction } from 'discord.js';
import { inject, injectable } from 'inversify';

import { FeedbackHubClient } from '../../features/feedback/feedback-hub-client.js';
import { feedbackMessageInputId, feedbackShareContactInputId } from '../../features/feedback/feedback-modal.js';
import { createFeedbackPayload } from '../../features/feedback/feedback-payload.js';
import { SearchResultType } from '../models/search/search-result-type.js';
import { FullSearch } from '../search/full-search.js';
import { FightcoreMoveIdPrefix } from '../search/search-custom-prefixes.js';
import { LogSingleton } from '../utils/logs-singleton.js';
import { parseMoveEmbedOptions } from './create-interaction-id.js';
import { CustomInteractionType, isCustomInteractionType } from './custom-interaction-type.js';

@injectable()
export class ModalInteractionHandler {
  public constructor(
    @inject(FullSearch) private search: FullSearch,
    @inject(FeedbackHubClient) private feedbackHubClient: FeedbackHubClient
  ) {}

  public async handle(interaction: ModalSubmitInteraction): Promise<void> {
    const sections = interaction.customId.split(':');
    if (isCustomInteractionType(sections[0]) && sections[0] === CustomInteractionType.FeedbackModal) {
      await this.handleFeedback(interaction, sections);
      return;
    }

    LogSingleton.createContextLogger(interaction).warn('Unknown modal submitted', { customId: interaction.customId });
  }

  private async handleFeedback(interaction: ModalSubmitInteraction, sections: string[]): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    await interaction.reply({ content: 'Thanks for your feedback!', flags: MessageFlags.Ephemeral });

    const moveId = parseInt(sections[1]);
    // An unknown move still gets its feedback forwarded, just without the move's names.
    const searchResult = this.search.search(FightcoreMoveIdPrefix + sections[1]);
    const characterMove = searchResult.type === SearchResultType.Move ? searchResult : undefined;

    const payload = createFeedbackPayload({
      message: interaction.fields.getTextInputValue(feedbackMessageInputId),
      shareContact: interaction.fields.getCheckbox(feedbackShareContactInputId),
      user: interaction.user,
      guildId: interaction.guildId,
      character: characterMove?.character,
      move: characterMove?.move,
      moveId: Number.isNaN(moveId) ? 0 : moveId,
      options: parseMoveEmbedOptions(sections),
    });

    logger.info('Feedback received', { feedback: payload });

    if (!this.feedbackHubClient.isConfigured()) {
      logger.warn('FEEDBACK_HUB_URL is not configured, feedback is only logged');
      return;
    }

    this.feedbackHubClient.send(payload).catch((error: unknown) => {
      logger.error('Failed to send feedback to the Feedback Hub', { feedback: payload, error });
    });
  }
}
