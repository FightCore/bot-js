import { BodyFormatter } from '../../../shared/embeds/formatting/body-formatter.js';
import { Move } from '../../../shared/models/move.js';

/**
 * Creates the embed description containing the general frame data of the move.
 * @param move the move to create the description for.
 * @returns the formatted description.
 */
export function createMoveDescription(move: Move): string | undefined {
  const hitFrameData = [];
  if (move.start && move.end) {
    hitFrameData.push({
      title: 'Hit',
      value: `${move.start.toString()}-${move.end.toString()}`,
    });
  } else if (move.start) {
    hitFrameData.push({
      title: 'Hit start',
      value: move.start,
    });
  } else if (move.end) {
    hitFrameData.push({
      title: 'Hit end',
      value: move.end,
    });
  }

  const properties = [
    {
      title: 'Total frames',
      value: move.totalFrames,
    },
    ...hitFrameData,
    {
      title: 'IASA',
      value: move.iasa === 0 ? undefined : move.iasa,
    },
    {
      title: 'Auto cancel before',
      value: move.autoCancelBefore,
    },
    {
      title: 'Auto cancel after',
      value: move.autoCancelAfter,
    },
    {
      title: 'Land lag',
      value: move.landLag,
    },
    {
      title: 'L-canceled land lag',
      value: move.lCanceledLandLag,
    },
    {
      title: 'Landing Fall Special Lag',
      value: move.landingFallSpecialLag,
    },
    {
      title: 'Notes',
      value: move.notes,
    },
  ];

  return BodyFormatter.create(properties);
}
