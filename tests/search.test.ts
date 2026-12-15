import 'reflect-metadata';

import { fail } from 'node:assert';

import { describe, expect, test } from 'vitest';
import winston from 'winston';

import { AliasParser } from '../src/shared/data/alias-parser.js';
import { Loader } from '../src/shared/data/loader.js';
import { Search } from '../src/shared/data/search.js';
import { SearchResultType } from '../src/shared/models/search/search-result-type.js';
import { FullSearch } from '../src/shared/search/full-search.js';
import { CharacterSearchStep } from '../src/shared/search/steps/character-search-step.js';
import { FindMoveSearchStep } from '../src/shared/search/steps/find-move-search-step.js';
import { HelpSearchStep } from '../src/shared/search/steps/help-search-step.js';
import { MoveIdSearchStep } from '../src/shared/search/steps/move-id-search-step.js';
import { MoveListSearchStep } from '../src/shared/search/steps/move-list-search-step.js';
import { SingleMoveSearchStep } from '../src/shared/search/steps/single-move-search-step.js';
import { UniqueMoveSearchStep } from '../src/shared/search/steps/unique-move-search-step.js';

test('Ensure search works with characters', () => {
  const search = setupSearch();
  const marth = search.searchCharacter(['Marth']);
  expect(marth).toBeDefined();
  expect(marth?.name).toBe('Marth');
  expect(marth?.normalizedName).toBe('marth');
});

test('Ensure search works with an alias', () => {
  const search = setupSearch();
  const puff = search.searchCharacter(['Puff']);
  expect(puff).toBeDefined();
  expect(puff?.name).toBe('Jigglypuff');
  expect(puff?.normalizedName).toBe('jigglypuff');
});

test('Ensure move search works for a basic move', () => {
  const search = setupFullSearch();
  const move = search.search('marth fsmash');
  expect(move).toBeDefined();
  expect(move.type).toBe(SearchResultType.Move);

  if (move.type !== SearchResultType.Move) {
    fail(`Expected SearchResultType.Move, but got ${move.type.toString()}`);
  }

  expect(move.move.name).toBe('Forward Smash');
  expect(move.character.name).toBe('Marth');
});

describe('Ensure move search works with different cases', () => {
  const cases = [
    ['Marth usmash', 'Marth', 'Up Smash'],
    ['fox shine', 'Fox', 'Reflector'],
    ['shine', 'Fox', 'Reflector'],
    ['falcon knee', 'Captain Falcon', 'Forward Air'],
    ['gnw hammer', 'Mr. Game & Watch', 'Judgement'],
    ['rest', 'Jigglypuff', 'Rest'],
  ];

  test.each(cases)(
    'Ensure move search works for %s',
    (query: string, expectedCharacter: string, expectedMove: string) => {
      const search = setupFullSearch();
      const move = search.search(query);
      expect(move).toBeDefined();
      expect(move.type).toBe(SearchResultType.Move);

      if (move.type !== SearchResultType.Move) {
        fail(`Expected SearchResultType.Move, but got ${move.type.toString()}`);
      }

      expect(move.move.name).toBe(expectedMove);
      expect(move.character.name).toBe(expectedCharacter);
    }
  );
});

describe('Ensure character aliases resolve to the correct character', () => {
  const cases: [string, string][] = [
    ['koopa', 'Bowser'],
    ['cptfalcon', 'Captain Falcon'],
    ['dk', 'Donkey Kong'],
    ['doc', 'Dr. Mario'],
    ['ganon', 'Ganondorf'],
    ['icies', 'Ice Climbers'],
    ['shiek', 'Sheik'],
    ['ylink', 'Young Link'],
    ['mew2', 'Mewtwo'],
    ['gnw', 'Mr. Game & Watch'],
  ];

  test.each(cases)('Ensure alias "%s" resolves to %s', (alias, expectedName) => {
    const search = setupSearch();
    const character = search.searchCharacter([alias]);
    expect(character).toBeDefined();

    expect(character?.name).toBe(expectedName);
  });
});

describe('Ensure character autocomplete results contain no duplicates', () => {
  // Autocomplete splits on spaces, so a trailing space or a two word name gives multiple words.
  const cases: [string, string][] = [
    ['samus ', 'Samus'],
    ['sam us', 'Samus'],
    ['samus samus samus', 'Samus'],
    ['captain falcon', 'Captain Falcon'],
  ];

  test.each(cases)('Ensure "%s" returns %s only once', (query, expectedName) => {
    const search = setupSearch();
    const names = search.searchForCharacter(query.split(' ')).map((character) => character.name);

    expect(names[0]).toBe(expectedName);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('Ensure character-specific move aliases resolve to the correct move', () => {
  const cases = [
    ['falcon knee', 'Captain Falcon', 'Forward Air'],
    ['falcon stomp', 'Captain Falcon', 'Down Air'],
    ['falcon punch', 'Captain Falcon', 'Falcon Punch'],
    ['donkeykong punch', 'Donkey Kong', 'Giant Punch'],
    ['donkeykong superpunch', 'Donkey Kong', 'Giant Punch'],
    ['donkeykong megapunch', 'Donkey Kong', 'Giant Punch'],
    ['donkeykong ultrapunch', 'Donkey Kong', 'Giant Punch'],
    ['drmario pill', 'Dr. Mario', 'Megavitamins'],
    ['drmario cape', 'Dr. Mario', 'Super Sheet'],
    ['falco laser', 'Falco', 'Blaster'],
    ['falco shine', 'Falco', 'Reflector'],
    ['falco aerialblaster', 'Falco', 'Blaster (Air)'],
    ['falco aeriallaser', 'Falco', 'Blaster (Air)'],
    ['falco drill', 'Falco', 'Down Air'],
    ['falco illusion', 'Falco', 'Falco Phantasm'],
    ['fox shine', 'Fox', 'Reflector'],
    ['fox laser', 'Fox', 'Blaster'],
    ['fox aerialblaster', 'Fox', 'Blaster (Air)'],
    ['fox aeriallaser', 'Fox', 'Blaster (Air)'],
    ['fox drill', 'Fox', 'Down Air'],
    ['fox phantasm', 'Fox', 'Fox Illusion'],
    ['ganondorf stomp', 'Ganondorf', 'Down Air'],
    ['jigglypuff drill', 'Jigglypuff', 'Down Air'],
    ['kirby suck', 'Kirby', 'Swallow'],
    ['kirby succ', 'Kirby', 'Swallow'],
    ['kirby inhale', 'Kirby', 'Swallow'],
    ['kirby swallow', 'Kirby', 'Swallow'],
    ['kirby copy', 'Kirby', 'Swallow'],
    ['kirby absorb', 'Kirby', 'Swallow'],
    ['kirby ingest', 'Kirby', 'Swallow'],
    ['link tether', 'Link', 'Hookshot'],
    ['link arrow', 'Link', 'Bow'],
    ['link boomerang', 'Link', 'Boomerang'],
    ['link bomb', 'Link', 'Bomb'],
    ['mrgame&watch hammer', 'Mr. Game & Watch', 'Judgement'],
    ['pichu jolt', 'Pichu', 'Thunder Jolt'],
    ['pichu lightning', 'Pichu', 'Thunder'],
    ['pikachu jolt', 'Pikachu', 'Thunder Jolt'],
    ['pikachu lightning', 'Pikachu', 'Thunder'],
    ['princesspeach turnip', 'Peach', 'Vegetable'],
    ['roy parry', 'Roy', 'Counter'],
    ['samus rocket', 'Samus', 'Homing Missle'],
    ['samus tether', 'Samus', 'Air Grapple'],
    ['sheik boostgrab', 'Sheik', 'Dashgrab'],
    ['younglink hookshot', 'Young Link', 'Tether'],
    ['younglink arrow', 'Young Link', 'Fire Bow'],
    ['younglink boomerang', 'Young Link', 'Boomerang'],
    ['younglink bomb', 'Young Link', 'Bomb'],
  ];

  test.each(cases)('Ensure "%s" resolves to %s / %s', (query, expectedCharacter, expectedMove) => {
    const search = setupFullSearch();
    const move = search.search(query);
    expect(move).toBeDefined();
    expect(move.type).toBe(SearchResultType.Move);

    if (move.type !== SearchResultType.Move) {
      fail(`Expected SearchResultType.Move, but got ${move.type.toString()}`);
    }

    expect(move.character.name).toBe(expectedCharacter);
    expect(move.move.name).toBe(expectedMove);
  });
});

describe('Ensure global move aliases resolve consistently across characters', () => {
  const cases = [
    ['fox b', 'Fox', 'Blaster'],
    ['marth b', 'Marth', 'Shield Breaker'],
    ['fox tech', 'Fox', 'Tech-Neutral'],
    ['marth tech', 'Marth', 'Tech-Neutral'],
    ['fox techin', 'Fox', 'Tech-Roll Forward'],
    ['marth techin', 'Marth', 'Tech-Roll Forward'],
    ['fox techout', 'Fox', 'Tech-Roll Backward'],
    ['marth techout', 'Marth', 'Tech-Roll Backward'],
    ['fox sidesmash', 'Fox', 'Forward Smash'],
    ['marth sidesmash', 'Marth', 'Forward Smash'],
    ['fox sidespecial', 'Fox', 'Fox Illusion'],
    ['marth sidespecial', 'Marth', 'Sword Dance (1, Side)'],
    ['fox downspecial', 'Fox', 'Reflector'],
    ['marth downspecial', 'Marth', 'Counter'],
    ['fox upspecial', 'Fox', 'Fire Fox'],
    ['marth upspecial', 'Marth', 'Dolphin Slash'],
    ['fox aerialneutralspecial', 'Fox', 'Blaster (Air)'],
    ['marth aerialneutralspecial', 'Marth', 'Shield Breaker'],
    ['fox aerialsidespecial', 'Fox', 'Fox Illusion (Air)'],
    ['marth aerialsidespecial', 'Marth', 'Sword Dance (1, Side) (Air)'],
    ['fox aerialupspecial', 'Fox', 'Fire Fox (Air)'],
    ['marth aerialupspecial', 'Marth', 'Dolphin Slash (Air)'],
    ['fox shieldgrab', 'Fox', 'Grab'],
    ['marth shieldgrab', 'Marth', 'Grab'],
    ['fox froll', 'Fox', 'Roll forwards'],
    ['marth froll', 'Marth', 'Roll forwards'],
    ['fox broll', 'Fox', 'Roll backwards'],
    ['marth broll', 'Marth', 'Roll backwards'],
    ['fox stomp', 'Fox', 'Down Air'],
    ['marth stomp', 'Marth', 'Down Air'],
    ['fox runninggrab', 'Fox', 'Dashgrab'],
    ['marth runninggrab', 'Marth', 'Dashgrab'],
    ['fox getupback', 'Fox', 'Getup-Attack (Back)'],
    ['marth getupback', 'Marth', 'Getup-Attack (Back)'],
    ['fox getupattack', 'Fox', 'Getup-Attack (Stomach)'],
    ['marth getupattack', 'Marth', 'Getup-Attack (Stomach)'],
    ['fox jabs', 'Fox', 'Rapid Jabs'],
    ['marth jabs', 'Marth', 'Jab 1'],
  ];

  test.each(cases)('Ensure "%s" resolves to %s / %s', (query, expectedCharacter, expectedMove) => {
    const search = setupFullSearch();
    const move = search.search(query);
    expect(move).toBeDefined();
    expect(move.type).toBe(SearchResultType.Move);

    if (move.type !== SearchResultType.Move) {
      fail(`Expected SearchResultType.Move, but got ${move.type.toString()}`);
    }

    expect(move.character.name).toBe(expectedCharacter);
    expect(move.move.name).toBe(expectedMove);
  });
});

describe('Ensure common misspellings and shorthand still resolve', () => {
  const cases = [
    ['marfh fsmash', 'Marth', 'Forward Smash'],
    ['figglypuf rest', 'Jigglypuff', 'Rest'],
    ['phalcon knee', 'Captain Falcon', 'Forward Air'],
    ['shiek ftilt', 'Sheik', 'Forward Tilt'],
    ['gameandwatch bair', 'Mr. Game & Watch', 'Back Air'],
    ['g&w bair', 'Mr. Game & Watch', 'Back Air'],
    ['gnw judgement', 'Mr. Game & Watch', 'Judgement'],
    ['iceclimber upb', 'Ice Climbers', 'Belay'],
    ['ics upb', 'Ice Climbers', 'Belay'],
    ['mewtoo shadowball', 'Mewtwo', 'Shadow Ball'],
    ['ganon fsmash', 'Ganondorf', 'Forward Smash'],
    ['jiggs rest', 'Jigglypuff', 'Rest'],
    ['puff bair', 'Jigglypuff', 'Back Air'],
    ['foxx shine', 'Fox', 'Reflector'],
    ['falko laser', 'Falco', 'Blaster'],
    ['drmairo pill', 'Dr. Mario', 'Megavitamins'],
    ['doc pills', 'Dr. Mario', 'Megavitamins'],
    ['kirbi fair', 'Kirby', 'Forward Air'],
    ['pika thunder', 'Pikachu', 'Thunder'],
    ['pikachu thunderjolt', 'Pikachu', 'Thunder Jolt'],
    ['samus charge shot', 'Samus', 'Charge Shot'],
    ['zelda dsmash', 'Zelda', 'Down Smash'],
    ['roi fsmash', 'Roy', 'Forward Smash'],
    ['ness pk fire', 'Ness', 'PK Fire'],
  ];

  test.each(cases)('Ensure "%s" resolves to %s / %s', (query, expectedCharacter, expectedMove) => {
    const search = setupFullSearch();
    const move = search.search(query);
    expect(move).toBeDefined();
    expect(move.type).toBe(SearchResultType.Move);

    if (move.type !== SearchResultType.Move) {
      fail(`Expected SearchResultType.Move, but got ${move.type.toString()}`);
    }
    expect(move.character.name).toBe(expectedCharacter);
    expect(move.move.name).toBe(expectedMove);
  });
});

function createSilentLogger(): winston.Logger {
  return winston.createLogger({
    transports: [
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
      new winston.transports.Console({
        // Set the level to silent to prevent any output
        level: 'silent',
      }),
    ],
  });
}

function createAliasParser(logger: winston.Logger): AliasParser {
  const loader = new Loader(logger);
  loader.ensureLoaded();
  return new AliasParser(loader);
}

function setupSearch(): Search {
  return new Search(createAliasParser(createSilentLogger()));
}

function setupFullSearch(): FullSearch {
  const logger = createSilentLogger();
  const aliasParser = createAliasParser(logger);

  return new FullSearch(
    [
      new UniqueMoveSearchStep(aliasParser, logger),
      new HelpSearchStep(),
      new CharacterSearchStep(aliasParser),
      new MoveListSearchStep(),
      new SingleMoveSearchStep(aliasParser),
      new FindMoveSearchStep(aliasParser),
      new MoveIdSearchStep(aliasParser),
    ],
    new Search(aliasParser)
  );
}
