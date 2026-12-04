import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

import { CustomInteractionType } from '../../../shared/interactions/custom-interaction-type.js';

export function createAerialButtonComponent(moveId: number): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`${CustomInteractionType.AerialMove}:${moveId.toString()}`)
      .setLabel('Aerial version')
      .setStyle(ButtonStyle.Primary)
  );
}
