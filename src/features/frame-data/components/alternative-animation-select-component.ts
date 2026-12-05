import { ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';

import { createMoveSelectInteractionId } from '../../../shared/interactions/create-interaction-id.js';
import { AlternativeAnimation, sortAlternativeAnimation } from '../../../shared/models/alternative-animation.js';
import { Move } from '../../../shared/models/move.js';

export function createAlternativeAnimationSelectComponent(
  move: Move,
  hitIndex: number | undefined,
  animationIndex: number | undefined,
  alternativeAnimations: AlternativeAnimation[]
): ActionRowBuilder<StringSelectMenuBuilder> {
  // Add the select menu to the row.
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('select-alternative-animation')
      .setPlaceholder('Select what animation you want to see.')
      .addOptions([
        {
          label: 'Default',
          description: 'The default animation',
          value: createMoveSelectInteractionId(move.id, hitIndex, undefined),
        },
        ...alternativeAnimations
          .filter((animation) => animation.gifUrl)
          .sort(sortAlternativeAnimation)
          .map((animation, index) => {
            return {
              label: animation.description,
              description: animation.description,
              value: createMoveSelectInteractionId(move.id, hitIndex, index),
              default: index === animationIndex,
            };
          }),
      ])
  );
}
