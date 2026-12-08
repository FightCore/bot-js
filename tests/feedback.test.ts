import { expect, test } from 'vitest';

import { createFeedbackPayload, FeedbackPayloadInput } from '../src/features/feedback/feedback-payload.js';
import {
  createFeedbackInteractionId,
  parseMoveEmbedOptions,
} from '../src/shared/interactions/create-interaction-id.js';
import { CustomInteractionType } from '../src/shared/interactions/custom-interaction-type.js';
import { versionNumber } from '../src/shared/version-number.js';
import { createCharacter, createMove } from './create-data.js';

function createInput(overrides: Partial<FeedbackPayloadInput> = {}): FeedbackPayloadInput {
  const character = createCharacter();
  character.id = 5;
  character.name = 'Fox';
  const move = createMove();
  move.id = 123;
  move.name = 'Up Smash';

  return {
    message: 'The hitbox looks wrong',
    shareContact: false,
    user: { id: '999', username: 'tester' },
    guildId: '456',
    character,
    move,
    moveId: 123,
    options: { hitIndex: 2, animationIndex: 0 },
    ...overrides,
  };
}

test('Feedback payload uses the bot source and keeps the message as typed', () => {
  const payload = createFeedbackPayload(createInput());

  expect(payload.source).toBe('fightcore-bot');
  expect(payload.message).toBe('The hitbox looks wrong');
});

test('Feedback payload leaves out contact details without consent', () => {
  const payload = createFeedbackPayload(createInput({ shareContact: false }));

  expect(payload.contactDetails).toBeUndefined();
  expect(JSON.stringify(payload)).not.toContain('999');
});

test('Feedback payload includes contact details with consent', () => {
  const payload = createFeedbackPayload(createInput({ shareContact: true }));

  expect(payload.contactDetails).toBe('discord:tester (999)');
});

test('Feedback payload context holds the move state as strings', () => {
  const payload = createFeedbackPayload(createInput());

  expect(payload.context).toEqual({
    character: 'Fox',
    characterId: '5',
    move: 'Up Smash',
    moveId: '123',
    hitIndex: '2',
    animationIndex: '0',
    guildId: '456',
    botVersion: versionNumber,
  });
});

test('Feedback payload context leaves out unknown values', () => {
  const payload = createFeedbackPayload(
    createInput({ character: undefined, move: undefined, guildId: null, options: {} })
  );

  expect(payload.context).toEqual({ moveId: '123', botVersion: versionNumber });
});

test.each([CustomInteractionType.Feedback, CustomInteractionType.FeedbackModal])(
  'Feedback interaction id %s round-trips the view state',
  (type) => {
    const id = createFeedbackInteractionId(type, 123, { hitIndex: 2, animationIndex: 0 });
    const sections = id.split(':');

    expect(id).toBe(`${type}:123:2:0`);
    expect(sections[0]).toBe(type);
    expect(sections[1]).toBe('123');
    expect(parseMoveEmbedOptions(sections)).toEqual({ hitIndex: 2, animationIndex: 0 });
  }
);

test('Feedback interaction id without view state parses to the default view', () => {
  const id = createFeedbackInteractionId(CustomInteractionType.Feedback, 123, {});

  expect(id).toBe('feedback:123::');
  expect(parseMoveEmbedOptions(id.split(':'))).toEqual({ hitIndex: undefined, animationIndex: undefined });
});
