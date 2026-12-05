import {
  ActionRowBuilder,
  APIEmbedField,
  ButtonBuilder,
  ColorResolvable,
  EmbedBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';

import { BaseEmbedCreator } from '../../shared/embeds/base-embed-creator.js';
import { AlternativeAnimation, sortAlternativeAnimation } from '../../shared/models/alternative-animation.js';
import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { MoveType } from '../../shared/models/move-type.js';
import { getMoveLink } from '../../shared/utils/fightcore-link.js';
import { ExpandedHit, processDuplicateHitboxes, processDuplicateHits } from '../../shared/utils/hitbox-utils.js';
import { versionNumber } from '../../shared/version-number.js';
import { emoteOrEmpty } from '../knockback/knockback-message-builder.js';
import { createAerialButtonComponent } from './components/aerial-button-component.js';
import { createAlternativeAnimationSelectComponent } from './components/alternative-animation-select-component.js';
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

    const selectedAlternativeAnimation = this.getAlternativeAnimation();

    if (selectedAlternativeAnimation?.credit !== undefined) {
      extraValues.push(
        `-# Animation by [${selectedAlternativeAnimation.credit.name}](${selectedAlternativeAnimation.credit.url})`
      );
    } else if (this.move.animationCredit) {
      extraValues.push(`-# Animation by [${this.move.animationCredit.name}](${this.move.animationCredit.url})`);
    }

    if (extraValues.length > 0) {
      moveEmbedFields.push({
        name: '',
        value: extraValues.join('\n'),
      });
    }

    const moveEmbed = this.baseEmbed()
      .setTitle(`${emoteOrEmpty(this.character)}${this.character.name} - ${this.move.name}`)
      .setURL(getMoveLink(this.character, this.move))
      .setColor(this.embedColor)
      .addFields(moveEmbedFields);

    const description = createMoveDescription(this.move);
    if (description) {
      moveEmbed.setDescription(description);
    }

    if (selectedAlternativeAnimation !== undefined) {
      moveEmbed.setImage(`${selectedAlternativeAnimation.gifUrl}?version=${versionNumber}`);
    } else if (this.move.gifUrl) {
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
    // Only show the hit/animation selector if there are no other possible moves.
    if (possibleMoves === undefined || possibleMoves.length === 0) {
      if (this.options.hitIndex !== undefined) {
        result.push(createHitSelectComponent(this.move, this.options.animationIndex, this.options.hitIndex, this.hits));
      }

      if (
        this.move.alternativeAnimations &&
        this.move.alternativeAnimations.length > 0 &&
        // Only GIFs are shown to discord, if none have a gif it would be an empty select.
        this.move.alternativeAnimations.some((animation) => animation.gifUrl)
      ) {
        result.push(
          createAlternativeAnimationSelectComponent(
            this.move,
            this.options.hitIndex,
            this.options.animationIndex,
            this.move.alternativeAnimations
          )
        );
      }
    }

    // Check if there are any moves that were seen as possible for this query.
    if (possibleMoves && possibleMoves.length > 0) {
      result.push(createPossibleMoveSelectComponent(possibleMoves));
    }

    const aerialMove = this.findAerialVariant(possibleMoves);
    if (aerialMove) {
      result.push(createAerialButtonComponent(aerialMove.id));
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

  private getAlternativeAnimation(): AlternativeAnimation | undefined {
    if (this.options.animationIndex === undefined || this.move.alternativeAnimations === undefined) {
      return undefined;
    }

    const filteredAnimations = this.move.alternativeAnimations
      .filter((animation) => animation.gifUrl)
      .sort(sortAlternativeAnimation);
    if (filteredAnimations.length > this.options.animationIndex) {
      return filteredAnimations[this.options.animationIndex];
    }

    return undefined;
  }
}
