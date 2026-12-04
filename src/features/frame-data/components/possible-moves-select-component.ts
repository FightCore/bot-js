import { ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';

import { CustomInteractionType } from '../../../shared/interactions/custom-interaction-type.js';
import { Move } from '../../../shared/models/move.js';

export function createPossibleMoveSelectComponent(possibleMoves: Move[]): ActionRowBuilder<StringSelectMenuBuilder> {
  // Add the select menu to the row.
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      // Set the select id to later query for.
      .setCustomId('select')
      .setPlaceholder('Select the correct move.')
      // Add options for each possible move.
      .addOptions(
        possibleMoves.map((move) => {
          return {
            label: move.name,
            description: move.name,
            value: `${CustomInteractionType.CorrectMove}:${move.id.toString()}`,
            customId: `${CustomInteractionType.CorrectMove}:${move.id.toString()}`,
          };
        })
      )
  );
}
