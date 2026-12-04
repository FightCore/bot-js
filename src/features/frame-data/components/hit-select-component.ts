import { ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';

import { createHitSelectInteractionId } from '../../../shared/interactions/create-interaction-id.js';
import { CustomInteractionType } from '../../../shared/interactions/custom-interaction-type.js';
import { Move } from '../../../shared/models/move.js';
import { ExpandedHit } from '../../../shared/utils/hitbox-utils.js';
import { getHitName } from '../fields/hit-field.js';

export function createHitSelectComponent(move: Move, hits: ExpandedHit[]): ActionRowBuilder<StringSelectMenuBuilder> {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      // Set the select id to later query for.
      .setCustomId(CustomInteractionType.HitSelect)
      .setPlaceholder('Select the hitbox.')
      // Add an option for each distinct hit.
      .addOptions(
        hits.map((hit, index) => {
          const name = getHitName(hit);
          return {
            label: name,
            description: name,
            value: createHitSelectInteractionId(move.id, { hitIndex: index }),
          };
        })
      )
  );
}
