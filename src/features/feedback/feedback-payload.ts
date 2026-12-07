import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { versionNumber } from '../../shared/version-number.js';
import { MoveEmbedOptions } from '../frame-data/move-embed-options.js';

export const feedbackSource = 'fightcore-bot';

/**
 * The body sent to the Feedback Hub's `POST /feedback-items` endpoint.
 */
export interface FeedbackPayload {
  message: string;
  source: typeof feedbackSource;
  contactDetails?: string;
  context: Record<string, string>;
}

export interface FeedbackPayloadInput {
  message: string;
  shareContact: boolean;
  user: { id: string; username: string };
  guildId: string | null;
  character?: Character;
  move?: Move;
  moveId: number;
  options: MoveEmbedOptions;
}

/**
 * Creates the Feedback Hub payload for feedback given on a move.
 * Contact details are only included when the user agreed to share them.
 */
export function createFeedbackPayload(input: FeedbackPayloadInput): FeedbackPayload {
  const context: Record<string, string | undefined> = {
    character: input.character?.name,
    characterId: input.character?.id.toString(),
    move: input.move?.name,
    moveId: input.moveId.toString(),
    hitIndex: input.options.hitIndex?.toString(),
    animationIndex: input.options.animationIndex?.toString(),
    guildId: input.guildId ?? undefined,
    botVersion: versionNumber,
  };

  const payload: FeedbackPayload = {
    message: input.message,
    source: feedbackSource,
    context: Object.fromEntries(
      Object.entries(context).filter((entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== '')
    ),
  };

  if (input.shareContact) {
    payload.contactDetails = `discord:${input.user.username} (${input.user.id})`;
  }

  return payload;
}
