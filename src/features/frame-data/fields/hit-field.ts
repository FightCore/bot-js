import { APIEmbedField } from 'discord.js';

import { BodyFormatter } from '../../../shared/embeds/formatting/body-formatter.js';
import { LineProperty } from '../../../shared/embeds/formatting/line-property.js';
import { Hitbox } from '../../../shared/models/hitbox.js';
import { Move } from '../../../shared/models/move.js';
import { ExpandedHit } from '../../../shared/utils/hitbox-utils.js';
import { createHitlagFields } from '../field-creator/hitlag-field-creator.js';
import { ShieldAdvantageFieldCreator } from '../field-creator/shield-advantage-field-creator.js';

/**
 * Gets the display name of a hit, falling back to its frame range.
 * @param hit the hit to get the name for.
 * @returns the display name of the hit.
 */
export function getHitName(hit: ExpandedHit): string {
  const name =
    hit.name === undefined || hit.name === ''
      ? `Frames ${hit.aggregatedStart.toString()} - ${hit.aggregatedEnd.toString()}`
      : hit.name;
  if (name === 'unknown') {
    return 'All hits';
  }

  return name;
}

/**
 * Creates the embed field containing all hitbox information of a single hit.
 * @param hit the hit to create the field for.
 * @param move the move the hit belongs to.
 * @returns the embed field for the hit.
 */
export function createHitField(hit: ExpandedHit, move: Move): APIEmbedField {
  let text = '';
  if (hit.timings.length > 1) {
    text += `**Hits**: ${hit.timings.join(', ')}\n`;
  }

  text += formatHitboxes(hit.hitboxes);

  const hitlagInfo = createHitlagFields(hit.hitboxes);
  if (hitlagInfo) {
    text += `\n${hitlagInfo}`;
  }

  const shieldAdvantageInfo = ShieldAdvantageFieldCreator.createShieldAdvantageField(hit.hitboxes, move);
  if (shieldAdvantageInfo) {
    text += `\n${shieldAdvantageInfo}`;
  }

  return {
    name: getHitName(hit),
    value: text,
    inline: true,
  };
}

function formatHitboxes(hitboxes: Hitbox[]): string {
  // Copy before sorting to not reorder the hitboxes of the original move.
  const sortedHitboxes = [...hitboxes].sort((a, b) => a.name.localeCompare(b.name));
  const properties: LineProperty[] = [
    {
      title: 'Name',
      value: sortedHitboxes.map((hitbox) => hitbox.name).join('/'),
    },
    {
      title: 'Damage',
      value: sortedHitboxes.map((hitbox) => hitbox.damage).join('/'),
    },
    {
      title: 'Angle',
      value: sortedHitboxes.map((hitbox) => hitbox.angle).join('/'),
    },
    {
      title: 'Effect',
      // Filter out the "Normal" effects cause they don't say anything.
      value: sortedHitboxes
        .map((hitbox) => (hitbox.effect === 'Normal' || hitbox.effect === '' ? null : hitbox.effect))
        .join('/'),
    },
    {
      title: 'Base knockback',
      value: sortedHitboxes.map((hitbox) => hitbox.baseKnockback).join('/'),
    },
    {
      title: 'Knockback growth',
      value: sortedHitboxes.map((hitbox) => hitbox.knockbackGrowth).join('/'),
    },
    {
      title: 'Set knockback',
      value: sortedHitboxes.map((hitbox) => hitbox.setKnockback).join('/'),
    },
    {
      title: 'Shieldstun',
      value: sortedHitboxes.map((hitbox) => hitbox.shieldstun).join('/'),
    },
  ];

  return BodyFormatter.create(properties) ?? '';
}
