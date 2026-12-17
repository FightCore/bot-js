import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

import { createFeedbackInteractionId } from '../../../shared/interactions/create-interaction-id.js';
import { CustomInteractionType } from '../../../shared/interactions/custom-interaction-type.js';
import { Character } from '../../../shared/models/character.js';
import { Move } from '../../../shared/models/move.js';
import { createKnockbackViewId } from '../../knockback/knockback-message-builder.js';
import { KnockbackMode, knockbackModes } from '../../knockback/knockback-mode.js';
import { MoveEmbedOptions } from '../move-embed-options.js';
import { createViewOnWebsiteButton } from './view-on-website-button.js';

export function createActionRow(
  character: Character,
  move: Move,
  aerialMoveVariantId: number | undefined,
  canBeCrouchCanceled: boolean,
  options: MoveEmbedOptions
): ActionRowBuilder<ButtonBuilder> {
  const components: ButtonBuilder[] = [];
  if (aerialMoveVariantId) {
    components.push(createAerialButtonComponent(aerialMoveVariantId));
  }

  const crouchCancelButton = new ButtonBuilder()
    .setCustomId(`${createKnockbackViewId({ moveId: move.id, mode: KnockbackMode.CrouchCancel })}:mode`)
    .setLabel(knockbackModes[KnockbackMode.CrouchCancel].longTerm)
    .setStyle(ButtonStyle.Secondary);

  const feedbackButton = new ButtonBuilder()
    .setLabel('Feedback')
    .setStyle(ButtonStyle.Secondary)
    .setCustomId(createFeedbackInteractionId(CustomInteractionType.Feedback, move.id, options));

  const linkButton = createViewOnWebsiteButton(character, move);

  if (canBeCrouchCanceled) {
    components.push(crouchCancelButton);
  }

  components.push(feedbackButton);
  components.push(linkButton);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(...components);
}

function createAerialButtonComponent(moveId: number): ButtonBuilder {
  return new ButtonBuilder()
    .setCustomId(`${CustomInteractionType.AerialMove}:${moveId.toString()}`)
    .setLabel('Aerial version')
    .setStyle(ButtonStyle.Primary);
}
