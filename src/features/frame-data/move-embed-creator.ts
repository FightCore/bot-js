import {
  ActionRowBuilder,
  APIEmbedField,
  ButtonBuilder,
  ColorResolvable,
  EmbedBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';

import { BaseEmbedCreator } from '../../shared/embeds/base-embed-creator.js';
import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { MoveType } from '../../shared/models/move-type.js';
import { getMoveLink } from '../../shared/utils/fightcore-link.js';
import { ExpandedHit, processDuplicateHitboxes, processDuplicateHits } from '../../shared/utils/hitbox-utils.js';
import { versionNumber } from '../../shared/version-number.js';
import { createAerialButtonComponent } from './components/aerial-button-component.js';
import { createHitSelectComponent } from './components/hit-select-component.js';
import { createPossibleMoveSelectComponent } from './components/possible-moves-select-component.js';
import { fixUniqueMoves } from './data/unique-move-fixes.js';
import { createHitField } from './fields/hit-field.js';
import { createMoveDescription } from './fields/move-description.js';
import { MoveEmbedOptions } from './move-embed-options.js';

export class MoveEmbedCreator extends BaseEmbedCreator {
  private readonly move: Move;
  private readonly hits: ExpandedHit[];
  private readonly embedColor: ColorResolvable;

  public constructor(
    move: Move,
    private readonly character: Character,
    private readonly options: MoveEmbedOptions = {}
  ) {
    super();
    this.move = fixUniqueMoves(move, character);
    this.hits = processDuplicateHits(processDuplicateHitboxes(this.move.hits));
    this.embedColor = (process.env.EMBED_COLOR as ColorResolvable | undefined) ?? '#a9e5fd';
  }

  public createEmbed(): EmbedBuilder[] {
    const moveEmbedFields: APIEmbedField[] = this.getShownHits().map((hit) => createHitField(hit, this.move));

    const extraValues = [];
    if (this.move.gifUrl) {
      extraValues.push('-# Hitbox Colors: id0=Red, id1=Green, id2=Purple, id3=Orange');
    }

    if (this.move.animationCredit) {
      extraValues.push(`-# Animation by [${this.move.animationCredit.name}](${this.move.animationCredit.url})`);
    }

    if (extraValues.length > 0) {
      moveEmbedFields.push({
        name: '',
        value: extraValues.join('\n'),
      });
    }

    const moveEmbed = this.baseEmbed()
      .setTitle(`${this.character.name} - ${this.move.name}`)
      .setURL(getMoveLink(this.character, this.move))
      .setColor(this.embedColor)
      .addFields(moveEmbedFields);

    const description = createMoveDescription(this.move);
    if (description) {
      moveEmbed.setDescription(description);
    }

    if (this.move.gifUrl) {
      moveEmbed.setImage(`${this.move.gifUrl}?version=${versionNumber}`);
    } else {
      moveEmbed.addFields({
        name: 'No GIF available',
        value: 'There is no GIF available for this move.',
      });
    }

    return [moveEmbed];
  }

  public createComponents(possibleMoves?: Move[]): ActionRowBuilder<StringSelectMenuBuilder | ButtonBuilder>[] {
    const result: ActionRowBuilder<StringSelectMenuBuilder | ButtonBuilder>[] = [];

    if (this.options.hitIndex !== undefined) {
      result.push(createHitSelectComponent(this.move, this.hits));
    }

    const aerialMove = this.findAerialVariant(possibleMoves);
    if (aerialMove) {
      result.push(createAerialButtonComponent(aerialMove.id));
    }

    // Check if there are any moves that were seen as possible for this query.
    if (possibleMoves && possibleMoves.length > 0) {
      result.push(createPossibleMoveSelectComponent(possibleMoves));
    }

    return result;
  }

  private getShownHits(): ExpandedHit[] {
    if (this.options.hitIndex === undefined) {
      return this.hits;
    }

    const hit = this.hits[this.options.hitIndex] as ExpandedHit | undefined;
    return hit ? [hit] : [];
  }

  /**
   * Finds the aerial version of a grounded special, if it exists and is not already offered as a possible move.
   * Aerial moves always start with 'a' like 'aupb', 'asideb', etc.
   */
  private findAerialVariant(possibleMoves?: Move[]): Move | undefined {
    if (this.move.type !== MoveType.special || this.move.normalizedName.startsWith('a')) {
      return undefined;
    }

    const aerialName = `a${this.move.normalizedName}`;
    if (possibleMoves?.some((move) => move.normalizedName === aerialName)) {
      return undefined;
    }

    return this.character.moves.find((move) => move.normalizedName === aerialName);
  }
}
