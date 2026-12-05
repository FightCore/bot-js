import { EmbedBuilder, StringSelectMenuBuilder } from 'discord.js';
import { expect, test } from 'vitest';

import { MoveEmbedCreator } from '../src/features/frame-data/move-embed-creator.js';
import { AlternativeAnimation } from '../src/shared/models/alternative-animation.js';
import { versionNumber } from '../src/shared/version-number.js';
import { createCharacter, createMove } from './create-data.js';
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
