import { MoveEmbedOptions } from '../../features/frame-data/move-embed-options.js';
import { CustomInteractionType } from './custom-interaction-type.js';

/**
 * Creates the interaction id for selecting a view of a move.
 * The id contains the full view state so that changing one part of the view does not reset the others.
 * Format: `hit-select:<moveId>:<hitIndex>`.
 */
export function createHitSelectInteractionId(moveId: number, options: MoveEmbedOptions): string {
  return [CustomInteractionType.HitSelect, moveId, options.hitIndex ?? '', options.animationIndex ?? ''].join(':');
}

export function createMoveSelectInteractionId(
  moveId: number,
  hitIndex: number | undefined,
  animationIndex: number | undefined
): string {
  return [CustomInteractionType.HitSelect, moveId, hitIndex ?? '', animationIndex ?? ''].join(':');
}

export function createFeedbackInteractionId(
  type: CustomInteractionType.Feedback | CustomInteractionType.FeedbackModal,
  moveId: number,
  options: MoveEmbedOptions
): string {
  return [type, moveId, options.hitIndex ?? '', options.animationIndex ?? ''].join(':');
}

/**
 * Parses the view state from the sections of an interaction id created by `createHitSelectInteractionId`.
 * @param sections the interaction id split on `:`.
 * @returns the view state contained in the interaction id.
 */
export function parseMoveEmbedOptions(sections: string[]): MoveEmbedOptions {
  return {
    hitIndex: parseOptionalIndex(sections[2]),
    animationIndex: parseOptionalIndex(sections[3]),
  };
}

function parseOptionalIndex(value: string | undefined): number | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }

  const index = parseInt(value, 10);
  return Number.isNaN(index) ? undefined : index;
}
