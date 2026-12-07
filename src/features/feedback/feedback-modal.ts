import { CheckboxBuilder, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';

import { createFeedbackInteractionId } from '../../shared/interactions/create-interaction-id.js';
import { CustomInteractionType } from '../../shared/interactions/custom-interaction-type.js';
import { MoveEmbedOptions } from '../frame-data/move-embed-options.js';

export const feedbackMessageInputId = 'feedback-message';
export const feedbackShareContactInputId = 'feedback-share-contact';
export const feedbackMessageMinLength = 10;
export const feedbackMessageMaxLength = 1000;

/**
 * Creates the modal in which a user writes their feedback for a move.
 * @param moveId the id of the move the feedback is about.
 * @param options the view state of the move embed the feedback was given on.
 */
export function createFeedbackModal(moveId: number, options: MoveEmbedOptions): ModalBuilder {
  const messageInput = new TextInputBuilder()
    .setCustomId(feedbackMessageInputId)
    .setStyle(TextInputStyle.Paragraph)
    .setMinLength(feedbackMessageMinLength)
    .setMaxLength(feedbackMessageMaxLength)
    .setPlaceholder('What is wrong or missing in this move?')
    .setRequired(true);

  const shareContactCheckbox = new CheckboxBuilder().setCustomId(feedbackShareContactInputId).setDefault(false);

  return new ModalBuilder()
    .setCustomId(createFeedbackInteractionId(CustomInteractionType.FeedbackModal, moveId, options))
    .setTitle('Feedback')
    .addLabelComponents(
      new LabelBuilder().setLabel('Feedback').setTextInputComponent(messageInput),
      new LabelBuilder()
        .setLabel('Share my Discord username')
        .setDescription('So FightCore can follow up on your feedback.')
        .setCheckboxComponent(shareContactCheckbox)
    );
}
