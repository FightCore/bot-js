import { ButtonBuilder, ButtonStyle } from 'discord.js';

import { Character } from '../../../shared/models/character.js';
import { Move } from '../../../shared/models/move.js';
import { getMoveLink } from '../../../shared/utils/fightcore-link.js';

export function createViewOnWebsiteButton(character: Character, move: Move): ButtonBuilder {
  return new ButtonBuilder()
    .setLabel('View on website')
    .setStyle(ButtonStyle.Link)
    .setURL(getMoveLink(character, move));
}
