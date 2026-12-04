import { Colors, EmbedBuilder } from 'discord.js';

import { Loader } from '../../shared/data/loader.js';
import { BaseEmbedCreator } from '../../shared/embeds/base-embed-creator.js';
import { InfoLine } from '../../shared/embeds/formatting/info-line.js';
import { Character } from '../../shared/models/character.js';
import { Hitbox } from '../../shared/models/hitbox.js';
import { Move } from '../../shared/models/move.js';
import { CharacterEmoji } from '../../shared/utils/character-emoji.js';
import { getMoveLink } from '../../shared/utils/fightcore-link.js';
import { processDuplicateHitboxesForCrouchCancel, processDuplicateHits } from '../../shared/utils/hitbox-utils.js';
import { versionNumber } from '../../shared/version-number.js';
import { CrouchCancelCalculator } from './crouch-cancel-calculator.js';

export abstract class KnockbackEmbedCreator extends BaseEmbedCreator {
  public constructor(
    private knockbackTarget: number,
    private longTerm: string,
    private shortTerm: string
  ) {
    super();
  }

  public create(character: Character, move: Move, target: Character | undefined, dataLoader: Loader): EmbedBuilder[] {
    const embedCreator = this.baseEmbed();

    if (move.gifUrl) {
      embedCreator.setImage(`${move.gifUrl}?version=${versionNumber}`);
    } else {
      embedCreator.addFields({
        name: 'No GIF available',
        value: 'There is no GIF available for this move.',
      });
    }
    embedCreator.setURL(getMoveLink(character, move));

    if (target) {
      return this.createForTarget(character, move, target, embedCreator);
    }

    return this.createForAll(character, move, embedCreator, dataLoader);
  }

  private createForTarget(
    character: Character,
    move: Move,
    target: Character,
    embedBuilder: EmbedBuilder
  ): EmbedBuilder[] {
    const hitboxMap = new Map<string, string>();
    const characterEmote = CharacterEmoji.getEmoteId(character.normalizedName);
    const targetEmote = CharacterEmoji.getEmoteId(target.normalizedName);

    if (!characterEmote || !targetEmote) {
      embedBuilder.setTitle(`${character.name} - ${move.name} vs ${target.name}`);
    } else {
      embedBuilder.setTitle(`${characterEmote} ${character.name} - ${move.name} vs ${target.name} ${targetEmote} `);
    }
    const hits = processDuplicateHits(processDuplicateHitboxesForCrouchCancel(move.hits));
    if (hits.length > 20) {
      return this.createErrorEmbed(embedBuilder);
    }

    let result = `${this.longTerm} breaks at the following percentages for each hitbox.\n`;
    for (const hit of hits) {
      const name = hit.name ?? `Frames ${hit.aggregatedStart.toString()} - ${hit.aggregatedEnd.toString()}`;

      for (const hitbox of hit.hitboxes.sort(this.orderHitboxes.bind(this))) {
        if (hitbox.angle > 179 && hitbox.angle !== 361) {
          hitboxMap.set(
            `${name} - ${hitbox.name}`,
            `Can not be ${this.shortTerm} due to angle being higher than 179 (${hitbox.angle.toString()})`
          );
        } else if (hitbox.angle === 0) {
          hitboxMap.set(`${name} - ${hitbox.name}`, `Can not be ${this.shortTerm} due to angle being 0`);
        } else if (hitbox.setKnockback) {
          const canBeCanceled = !CrouchCancelCalculator.meetsKnockbackTarget(hitbox, target, this.knockbackTarget);
          hitboxMap.set(`${name} - ${hitbox.name}`, `Can ${canBeCanceled ? 'always' : 'not'} be ${this.shortTerm}`);
        } else {
          const crouchCancelPercentage = this.getCrouchCancelPercentageOrImpossible(hitbox, target);
          hitboxMap.set(`${name} - ${hitbox.name}`, crouchCancelPercentage);
        }
      }

      for (const keyValuePair of hitboxMap) {
        const line = InfoLine.createLineWithTitle(keyValuePair[0], keyValuePair[1]);
        if (!line) {
          continue;
        }
        result += `${line}\n`;
      }
    }

    embedBuilder.addFields({ name: `${this.longTerm} percentage`, value: result });
    return [embedBuilder];
  }

  private createForAll(
    character: Character,
    move: Move,
    embedBuilder: EmbedBuilder,
    dataLoader: Loader
  ): EmbedBuilder[] {
    const characterEmote = CharacterEmoji.getEmoteId(character.normalizedName);

    if (!characterEmote) {
      embedBuilder.setTitle(`${character.name} - ${move.name}`);
    } else {
      embedBuilder.setTitle(`${characterEmote} ${character.name} - ${move.name}`);
    }

    const hits = processDuplicateHits(processDuplicateHitboxesForCrouchCancel(move.hits));
    if (hits.length > 20) {
      return this.createErrorEmbed(embedBuilder);
    }
    for (const hit of hits) {
      const hitboxes = hit.hitboxes;
      const characters = dataLoader.data
        .filter((character) => character.characterStatistics.weight > 0)
        .sort(this.orderCharacters.bind(this));
      for (const hitbox of hitboxes) {
        const name = hit.name ?? `Frames ${hit.aggregatedStart.toString()} - ${hit.aggregatedEnd.toString()}`;

        if (hitbox.angle > 179 && hitbox.angle !== 361) {
          embedBuilder.addFields({
            name: `${name} - ${hitbox.name}`,
            value: `Can not be ${this.shortTerm} due to angle being higher than 179 (${hitbox.angle.toString()})`,
          });
          continue;
        } else if (hitbox.angle === 0) {
          embedBuilder.addFields({
            name: `${name} - ${hitbox.name}`,
            value: `Can not be ${this.shortTerm} due to angle being 0`,
          });
          continue;
        } else if (hitbox.setKnockback) {
          this.addSetKnockbackField(embedBuilder, hitbox, dataLoader, name);
          continue;
        }

        let fieldText = '';
        let iterator = 0;
        for (const character of characters) {
          const emote = CharacterEmoji.getEmoteId(character.normalizedName);
          if (!emote) {
            // TODO: For a proper fallback, I should store the small prefix version of character names.
            // For example Fx for Fox
            fieldText += `${character.name[0]} ${this.getCrouchCancelPercentageOrImpossible(hitbox, character)} `;
          } else {
            fieldText += `${emote} ${this.getCrouchCancelPercentageOrImpossible(hitbox, character)} `;
          }
          iterator++;
          if (iterator === 4) {
            iterator = 0;
            fieldText += '\n';
          }
        }
        embedBuilder.addFields({ name: `${name} - ${hitbox.name}`, value: fieldText, inline: false });
      }
    }

    // Discord has a max length size to the embed.
    // With a large amount of hitboxes (like G&W)
    if (embedBuilder.length >= 6000) {
      return this.createErrorEmbed(embedBuilder);
    }
    return [embedBuilder];
  }

  private getCrouchCancelPercentageOrImpossible(hitbox: Hitbox, target: Character): string {
    const crouchCancelPercentage = CrouchCancelCalculator.calculate(hitbox, target, this.knockbackTarget);
    if (crouchCancelPercentage > 0) {
      return `${crouchCancelPercentage.toFixed(2)}%`;
    }

    return '0%';
  }

  private orderCharacters(characterOne: Character, characterTwo: Character): number {
    return characterOne.name.localeCompare(characterTwo.name);
  }

  private orderHitboxes(hitboxOne: Hitbox, hitboxTwo: Hitbox): number {
    return hitboxOne.name.localeCompare(hitboxTwo.name, undefined, { numeric: true, sensitivity: 'base' });
  }

  private addSetKnockbackField(embedBuilder: EmbedBuilder, hitbox: Hitbox, dataLoader: Loader, hitName: string): void {
    const succeedsArray: Character[][] = [[], []];
    for (const character of dataLoader.data
      .filter((character) => character.characterStatistics.weight > 0)
      .sort(this.orderCharacters.bind(this))) {
      if (!CrouchCancelCalculator.meetsKnockbackTarget(hitbox, character, this.knockbackTarget)) {
        succeedsArray[0].push(character);
      } else {
        succeedsArray[1].push(character);
      }
    }

    if (succeedsArray[0].length === 0) {
      embedBuilder.addFields({
        name: `${hitName} - ${hitbox.name}`,
        value: `Can never be ${this.shortTerm} by all characters.`,
      });
      return;
    } else if (succeedsArray[1].length === 0) {
      embedBuilder.addFields({
        name: `${hitName} - ${hitbox.name}`,
        value: `Can always be ${this.shortTerm} by all characters.`,
      });
      return;
    }

    const canText = `**Can always be ${this.shortTerm} by:**\n${succeedsArray[0]
      .map((character) => CharacterEmoji.getEmoteId(character.normalizedName))
      .join(' ')}`;
    const canNotText = `**Can never be ${this.shortTerm} by:**\n${succeedsArray[1]
      .map((character) => CharacterEmoji.getEmoteId(character.normalizedName))
      .join(' ')}`;

    embedBuilder.addFields({
      name: `${hitName} - ${hitbox.name}`,
      value: `${canText}\n${canNotText}`,
    });
  }

  private createErrorEmbed(embedBuilder: EmbedBuilder): EmbedBuilder[] {
    const errorEmbed = this.baseEmbed();
    errorEmbed.setColor(Colors.DarkRed);
    errorEmbed.setTitle(embedBuilder.data.title ?? 'Error');
    errorEmbed.addFields({
      name: 'Too many hitboxes',
      value: `This move has too many hitboxes to be displayed on Discord, either supply a target character or visit our [website](${
        embedBuilder.data.url ?? '#'
      })`,
    });

    return [errorEmbed];
  }
}
