import { Character } from '../../shared/models/character.js';
import { Hitbox } from '../../shared/models/hitbox.js';
import { Move } from '../../shared/models/move.js';
import {
  ExpandedHit,
  processDuplicateHitboxesForCrouchCancel,
  processDuplicateHits,
} from '../../shared/utils/hitbox-utils.js';
import { getHitName } from '../frame-data/fields/hit-field.js';
import { CrouchCancelCalculator } from './crouch-cancel-calculator.js';
import { KnockbackModeInfo } from './knockback-mode.js';

export interface HitboxRow {
  /** Display label, e.g. `Hits 2–3` or `Hit 1 (id0 & id1)`. */
  label: string;
  hitbox: Hitbox;
  hit: ExpandedHit;
}

/**
 * Flattens a move into one row per distinct hitbox, merging identical hitboxes and hits.
 * Works on a copy: the dedupe helpers rename and splice hitboxes in place,
 * which would otherwise corrupt the shared move data for later commands.
 */
export function getHitboxRows(move: Move): HitboxRow[] {
  const hits = processDuplicateHits(processDuplicateHitboxesForCrouchCancel(structuredClone(move.hits)));
  const rows: HitboxRow[] = [];

  for (const hit of hits) {
    const hitLabel = prettifyHitName(getHitName(hit));
    const hitboxes = [...hit.hitboxes].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    );

    for (const hitbox of hitboxes) {
      rows.push({
        label: hitbox.name === 'All Hitboxes' ? hitLabel : `${hitLabel} (${hitbox.name})`,
        hitbox,
        hit,
      });
    }
  }

  return rows;
}

export function getResultText(hitbox: Hitbox, target: Character, mode: KnockbackModeInfo): string {
  if (hitbox.angle > 179 && hitbox.angle !== 361) {
    return `❌ Never (angle ${hitbox.angle.toString()})`;
  }

  if (hitbox.angle === 0) {
    return '❌ Never (angle 0)';
  }

  if (hitbox.setKnockback) {
    return CrouchCancelCalculator.meetsKnockbackTarget(hitbox, target, mode.knockbackTarget) ? '❌ Never' : '✅ Always';
  }

  const percentage = CrouchCancelCalculator.calculate(hitbox, target, mode.knockbackTarget);
  return percentage > 0 ? `Until ${percentage.toFixed(2)}%` : '❌ Never (0%)';
}

export function prettifyHitName(name: string): string {
  return name
    .replace('ground_hit', 'Hit')
    .replace('air_hit', 'Hit')
    .replace('ground_hits', 'Hits')
    .replace('air_hits', 'Hits');
}
