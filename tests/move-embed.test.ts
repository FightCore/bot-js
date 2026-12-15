import {
  ActionRowBuilder,
  APIButtonComponentWithCustomId,
  APIButtonComponentWithURL,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';
import { expect, test } from 'vitest';

import { MoveEmbedCreator } from '../src/features/frame-data/move-embed-creator.js';
import { createMoveSelectInteractionId } from '../src/shared/interactions/create-interaction-id.js';
import { AlternativeAnimation } from '../src/shared/models/alternative-animation.js';
import { Character } from '../src/shared/models/character.js';
import { Move } from '../src/shared/models/move.js';
import { MoveType } from '../src/shared/models/move-type.js';
import { versionNumber } from '../src/shared/version-number.js';
import { addHitbox, createCharacter, createMove } from './create-data.js';
import { getEmbedJson, getMarth, getMarthFTilt } from './move-embed-data.js';

test('Ensure correct gif is added to embed', () => {
  const baseUrl = 'https://i.fightcore.gg/moves/1.gif';
  const expectedUrl = `${baseUrl}?version=${versionNumber}`;

  const character = createCharacter();
  const move = createMove();
  move.gifUrl = baseUrl;

  const embedCreator = new MoveEmbedCreator(move, character);
  const embeds = embedCreator.createEmbed();
  const embed = embeds[0];

  expect(embed.data.image).toBeDefined();
  expect(embed.data.image?.url).toBe(expectedUrl);
});

test('Ensure link is correct', () => {
  const characterName = 'testchar';
  const characterId = 1;
  const moveName = 'testmove';
  const moveId = 2;
  const expectedUrl = `https://fightcore.gg/characters/${characterId.toString()}/${characterName}/moves/${moveId.toString()}/${moveName}?referer=fightcore_bot`;

  const character = createCharacter();
  character.fightCoreId = characterId;
  character.normalizedName = characterName;
  const move = createMove();
  move.id = moveId;
  move.normalizedName = moveName;
  const embedCreator = new MoveEmbedCreator(move, character);
  const embeds = embedCreator.createEmbed();
  const embed = embeds[0];

  expect(embed.data.url).toBeDefined();
  expect(embed.data.url).toBe(expectedUrl);
});

test('Ensure embeds are generated correctly', () => {
  const marth = getMarth();
  const ftilt = getMarthFTilt();

  const embedCreator = new MoveEmbedCreator(ftilt, marth);
  const embeds = embedCreator.createEmbed();
  const embed = embeds[0];
  const embedJson = embed.toJSON();

  const expectedEmbedJson = getEmbedJson();

  // Remove the timestamp to make sure it can not be different.
  expectedEmbedJson.timestamp = embedJson.timestamp;

  expect(embedJson).toStrictEqual(expectedEmbedJson);
});

function createAlternativeAnimation(index: number): AlternativeAnimation {
  return {
    description: `Alternative ${index.toString()}`,
    gifUrl: `https://i.fightcore.gg/moves/alt-${index.toString()}.gif`,
    webmUrl: `https://i.fightcore.gg/moves/alt-${index.toString()}.webm`,
    pngUrl: `https://i.fightcore.gg/moves/alt-${index.toString()}.png`,
    credit: { name: `Animator ${index.toString()}`, url: `https://example.com/animator-${index.toString()}` },
  };
}

function getExtrasValue(embed: EmbedBuilder): string | undefined {
  return embed.data.fields?.find((field) => field.name === '')?.value;
}

test('Ensure default animation credit is added to embed', () => {
  const move = createMove();
  move.gifUrl = 'https://i.fightcore.gg/moves/1.gif';
  move.animationCredit = { name: 'Default Animator', url: 'https://example.com/default' };

  const embed = new MoveEmbedCreator(move, createCharacter()).createEmbed()[0];

  expect(getExtrasValue(embed)).toBe(
    '-# Hitbox Colors: id0=Red, id1=Green, id2=Purple, id3=Orange\n' +
      '-# Animation by [Default Animator](https://example.com/default)'
  );
});

test('Ensure selected alternative animation gif and credit are used', () => {
  const move = createMove();
  move.gifUrl = 'https://i.fightcore.gg/moves/1.gif';
  move.animationCredit = { name: 'Default Animator', url: 'https://example.com/default' };
  move.alternativeAnimations = [createAlternativeAnimation(0), createAlternativeAnimation(1)];

  const embed = new MoveEmbedCreator(move, createCharacter(), { animationIndex: 1 }).createEmbed()[0];

  expect(embed.data.image?.url).toBe(`https://i.fightcore.gg/moves/alt-1.gif?version=${versionNumber}`);
  expect(getExtrasValue(embed)).toBe(
    '-# Hitbox Colors: id0=Red, id1=Green, id2=Purple, id3=Orange\n' +
      '-# Animation by [Animator 1](https://example.com/animator-1)'
  );
});

test('Ensure out of range animation index falls back to the default animation', () => {
  const move = createMove();
  move.gifUrl = 'https://i.fightcore.gg/moves/1.gif';
  move.animationCredit = { name: 'Default Animator', url: 'https://example.com/default' };
  move.alternativeAnimations = [createAlternativeAnimation(0)];

  const embed = new MoveEmbedCreator(move, createCharacter(), { animationIndex: 5 }).createEmbed()[0];

  expect(embed.data.image?.url).toBe(`https://i.fightcore.gg/moves/1.gif?version=${versionNumber}`);
  expect(getExtrasValue(embed)).toContain('-# Animation by [Default Animator](https://example.com/default)');
});

test('Ensure alternative animation select is added when alternatives exist', () => {
  const move = createMove();
  move.alternativeAnimations = [createAlternativeAnimation(0), createAlternativeAnimation(1)];

  const components = new MoveEmbedCreator(move, createCharacter()).createComponents();

  expect(components).toHaveLength(1);
  const select = components[0].components[0] as StringSelectMenuBuilder;
  expect(select.data.custom_id).toBe('select-alternative-animation');
  expect(select.options.map((option) => option.data.label)).toEqual(['Default', 'Alternative 0', 'Alternative 1']);
});

test('Ensure hit and animation selects are hidden when there are possible moves', () => {
  const move = createMove();
  move.alternativeAnimations = [createAlternativeAnimation(0)];
  const possibleMove = createMove();
  possibleMove.id = 1;
  possibleMove.name = 'Other move';

  const components = new MoveEmbedCreator(move, createCharacter(), { hitIndex: 0 }).createComponents([possibleMove]);

  expect(components).toHaveLength(1);
  const select = components[0].components[0] as StringSelectMenuBuilder;
  expect(select.data.custom_id).toBe('select');
});

const defaultGifUrl = 'https://i.fightcore.gg/moves/default.gif';
const defaultCredit = { name: 'Default Animator', url: 'https://example.com/default' };

function createNamedAlternativeAnimation(name: string): AlternativeAnimation {
  return {
    description: name,
    gifUrl: `https://i.fightcore.gg/moves/${name}.gif`,
    webmUrl: `https://i.fightcore.gg/moves/${name}.webm`,
    pngUrl: `https://i.fightcore.gg/moves/${name}.png`,
    credit: { name: `Animator ${name}`, url: `https://example.com/${name}` },
  };
}

function createGiflessAlternativeAnimation(name: string, gifUrl: '' | null | undefined): AlternativeAnimation {
  // The model types gifUrl as a string, but the data may leave it empty or out.
  return { ...createNamedAlternativeAnimation(name), gifUrl: gifUrl as unknown as string };
}

function createMoveWithAlternatives(alternativeAnimations: AlternativeAnimation[]): Move {
  const move = createMove();
  move.id = 42;
  move.gifUrl = defaultGifUrl;
  move.animationCredit = defaultCredit;
  move.alternativeAnimations = alternativeAnimations;
  return move;
}

function getAlternativeAnimationSelect(move: Move): StringSelectMenuBuilder {
  const components = new MoveEmbedCreator(move, createCharacter()).createComponents();
  expect(components).toHaveLength(1);
  return components[0].components[0] as StringSelectMenuBuilder;
}

const missingGifUrls = [
  ['empty string', ''],
  ['undefined', undefined],
  ['null', null],
] as const;

test('Ensure alternative animations are sorted by description in the select', () => {
  const move = createMoveWithAlternatives([
    createNamedAlternativeAnimation('Charlie'),
    createNamedAlternativeAnimation('Alpha'),
    createNamedAlternativeAnimation('Bravo'),
  ]);

  const select = getAlternativeAnimationSelect(move);

  expect(select.options.map((option) => option.data.label)).toEqual(['Default', 'Alpha', 'Bravo', 'Charlie']);
  expect(select.options.map((option) => option.data.value)).toEqual([
    createMoveSelectInteractionId(move.id, undefined, undefined),
    createMoveSelectInteractionId(move.id, undefined, 0),
    createMoveSelectInteractionId(move.id, undefined, 1),
    createMoveSelectInteractionId(move.id, undefined, 2),
  ]);
});

test('Ensure the embed uses the sorted alternative animation order', () => {
  const move = createMoveWithAlternatives([
    createNamedAlternativeAnimation('Charlie'),
    createNamedAlternativeAnimation('Alpha'),
    createNamedAlternativeAnimation('Bravo'),
  ]);

  const embed = new MoveEmbedCreator(move, createCharacter(), { animationIndex: 0 }).createEmbed()[0];

  expect(embed.data.image?.url).toBe(`https://i.fightcore.gg/moves/Alpha.gif?version=${versionNumber}`);
  expect(getExtrasValue(embed)).toContain('-# Animation by [Animator Alpha](https://example.com/Alpha)');
});

test.each(missingGifUrls)('Ensure alternative animations with a %s gif are left out of the select', (_, gifUrl) => {
  const move = createMoveWithAlternatives([
    createNamedAlternativeAnimation('Alpha'),
    createGiflessAlternativeAnimation('Bravo', gifUrl),
    createNamedAlternativeAnimation('Charlie'),
  ]);

  const select = getAlternativeAnimationSelect(move);

  expect(select.options.map((option) => option.data.label)).toEqual(['Default', 'Alpha', 'Charlie']);
  expect(select.options.map((option) => option.data.value)).toEqual([
    createMoveSelectInteractionId(move.id, undefined, undefined),
    createMoveSelectInteractionId(move.id, undefined, 0),
    createMoveSelectInteractionId(move.id, undefined, 1),
  ]);
});

test.each(missingGifUrls)('Ensure the embed skips alternative animations with a %s gif when indexing', (_, gifUrl) => {
  const move = createMoveWithAlternatives([
    createNamedAlternativeAnimation('Alpha'),
    createGiflessAlternativeAnimation('Bravo', gifUrl),
    createNamedAlternativeAnimation('Charlie'),
  ]);

  const embed = new MoveEmbedCreator(move, createCharacter(), { animationIndex: 1 }).createEmbed()[0];

  expect(embed.data.image?.url).toBe(`https://i.fightcore.gg/moves/Charlie.gif?version=${versionNumber}`);
  expect(getExtrasValue(embed)).toContain('-# Animation by [Animator Charlie](https://example.com/Charlie)');
});

test.each(missingGifUrls)('Ensure no alternative animation select is added when every gif is %s', (_, gifUrl) => {
  const move = addHitbox(
    createMoveWithAlternatives([
      createGiflessAlternativeAnimation('Alpha', gifUrl),
      createGiflessAlternativeAnimation('Bravo', gifUrl),
    ])
  );

  const components = new MoveEmbedCreator(move, createCharacter()).createComponents();

  expect(components).toHaveLength(1);
  expect(getButtonLabels(components[0])).toEqual(['Crouch cancel', 'Feedback', 'View on website']);
});

test.each(missingGifUrls)('Ensure the embed falls back to the default animation when every gif is %s', (_, gifUrl) => {
  const move = createMoveWithAlternatives([
    createGiflessAlternativeAnimation('Alpha', gifUrl),
    createGiflessAlternativeAnimation('Bravo', gifUrl),
  ]);

  const embed = new MoveEmbedCreator(move, createCharacter(), { animationIndex: 0 }).createEmbed()[0];

  expect(embed.data.image?.url).toBe(`${defaultGifUrl}?version=${versionNumber}`);
  expect(getExtrasValue(embed)).toContain('-# Animation by [Default Animator](https://example.com/default)');
});

type ComponentRow = ActionRowBuilder<StringSelectMenuBuilder | ButtonBuilder>;

function getButtons(row: ComponentRow): ButtonBuilder[] {
  return row.components.filter((component) => component instanceof ButtonBuilder);
}

function getButtonLabels(row: ComponentRow): (string | undefined)[] {
  return getButtons(row).map((button) => (button.data as APIButtonComponentWithCustomId).label);
}

function createGroundedSpecialWithAerialVariant(): { character: Character; move: Move; aerialMove: Move } {
  const move = addHitbox(createMove());
  move.id = 10;
  move.normalizedName = 'upb';
  move.type = MoveType.special;

  const aerialMove = createMove();
  aerialMove.id = 11;
  aerialMove.name = 'Aerial Up B';
  aerialMove.normalizedName = 'aupb';
  aerialMove.type = MoveType.special;

  const character = createCharacter();
  character.moves = [move, aerialMove];

  return { character, move, aerialMove };
}

test('Ensure the action bar contains the crouch cancel, feedback and website buttons', () => {
  const character = createCharacter();
  character.fightCoreId = 1;
  character.normalizedName = 'testchar';
  const move = addHitbox(createMove());
  move.id = 2;
  move.normalizedName = 'testmove';

  const components = new MoveEmbedCreator(move, character).createComponents();

  expect(components).toHaveLength(1);
  const [crouchCancel, feedback, website] = getButtons(components[0]);

  const crouchCancelData = crouchCancel.data as APIButtonComponentWithCustomId;
  expect(crouchCancelData.label).toBe('Crouch cancel');
  expect(crouchCancelData.custom_id).toBe('kb-view:2:cc:all:mode');
  expect(crouchCancelData.style).toBe(ButtonStyle.Secondary);

  const feedbackData = feedback.data as APIButtonComponentWithCustomId;
  expect(feedbackData.label).toBe('Feedback');
  expect(feedbackData.custom_id).toBe('feedback:2::');
  expect(feedbackData.style).toBe(ButtonStyle.Secondary);

  const websiteData = website.data as APIButtonComponentWithURL;
  expect(websiteData.label).toBe('View on website');
  expect(websiteData.style).toBe(ButtonStyle.Link);
  expect(websiteData.url).toBe('https://fightcore.gg/characters/1/testchar/moves/2/testmove?referer=fightcore_bot');
});

test('Ensure the crouch cancel button is left out when the move has no hitboxes', () => {
  const components = new MoveEmbedCreator(createMove(), createCharacter()).createComponents();

  expect(components).toHaveLength(1);
  expect(getButtonLabels(components[0])).toEqual(['Feedback', 'View on website']);
});

test('Ensure the feedback button carries the shown animation', () => {
  const character = createCharacter();
  const move = createMove();
  move.id = 2;

  // A selected hit hides the action bar, so only the animation can be carried here.
  const components = new MoveEmbedCreator(move, character, { animationIndex: 3 }).createComponents();

  const feedback = getButtons(components[components.length - 1]).find(
    (button) => (button.data as APIButtonComponentWithCustomId).label === 'Feedback'
  );
  expect((feedback?.data as APIButtonComponentWithCustomId).custom_id).toBe('feedback:2::3');
});

test('Ensure the action bar starts with the aerial button when an aerial variant exists', () => {
  const { character, move, aerialMove } = createGroundedSpecialWithAerialVariant();

  const components = new MoveEmbedCreator(move, character).createComponents();

  expect(components).toHaveLength(1);
  expect(getButtonLabels(components[0])).toEqual(['Aerial version', 'Crouch cancel', 'Feedback', 'View on website']);
  const aerialButton = getButtons(components[0])[0].data as APIButtonComponentWithCustomId;
  expect(aerialButton.custom_id).toBe(`aerial-move:${aerialMove.id.toString()}`);
  expect(aerialButton.style).toBe(ButtonStyle.Primary);
});

test('Ensure the action bar is hidden when the hit select is shown', () => {
  const components = new MoveEmbedCreator(createMove(), createCharacter(), { hitIndex: 0 }).createComponents();

  expect(components).toHaveLength(1);
  const select = components[0].components[0] as StringSelectMenuBuilder;
  expect(select.data.custom_id).toBe('hit-select');
});

test('Ensure the action bar is hidden when the alternative animation select is shown', () => {
  const move = createMoveWithAlternatives([createNamedAlternativeAnimation('Alpha')]);

  const components = new MoveEmbedCreator(move, createCharacter()).createComponents();

  expect(components).toHaveLength(1);
  const select = components[0].components[0] as StringSelectMenuBuilder;
  expect(select.data.custom_id).toBe('select-alternative-animation');
});

test('Ensure the action bar is shown below the possible moves select', () => {
  const possibleMove = createMove();
  possibleMove.id = 1;
  possibleMove.name = 'Other move';

  const components = new MoveEmbedCreator(addHitbox(createMove()), createCharacter()).createComponents([possibleMove]);

  expect(components).toHaveLength(2);
  const select = components[0].components[0] as StringSelectMenuBuilder;
  expect(select.data.custom_id).toBe('select');
  expect(getButtonLabels(components[1])).toEqual(['Crouch cancel', 'Feedback', 'View on website']);
});

test('Ensure the aerial button is left out when the aerial variant is already a possible move', () => {
  const { character, move, aerialMove } = createGroundedSpecialWithAerialVariant();

  const components = new MoveEmbedCreator(move, character).createComponents([aerialMove]);

  expect(components).toHaveLength(2);
  expect(getButtonLabels(components[1])).toEqual(['Crouch cancel', 'Feedback', 'View on website']);
});
