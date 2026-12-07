import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  parseEmoji,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { CustomInteractionType } from '../../shared/interactions/custom-interaction-type.js';
import { Character } from '../../shared/models/character.js';
import { Move } from '../../shared/models/move.js';
import { CharacterEmoji } from '../../shared/utils/character-emoji.js';
import { getMoveLink } from '../../shared/utils/fightcore-link.js';
import { ExpandedHit } from '../../shared/utils/hitbox-utils.js';
import { versionNumber } from '../../shared/version-number.js';
import { createViewOnWebsiteButton } from '../frame-data/components/view-on-website-button.js';
import { getHitName } from '../frame-data/fields/hit-field.js';
import { isKnockbackMode, KnockbackMode, KnockbackModeInfo, knockbackModes } from './knockback-mode.js';
import { getHitboxRows, getResultText, HitboxRow } from './knockback-results.js';

// Discord allows 4000 characters across all text displays in one message
const MAX_BODY_LENGTH = 3400;
// A select menu holds at most 25 options and Melee has 26 characters
const TARGETS_PER_SELECT = 26 / 2;
const ALL_TARGETS = 'all';

export interface KnockbackViewState {
  moveId: number;
  mode: KnockbackMode;
  targetId?: number;
}

export interface KnockbackMessage {
  components: ContainerBuilder[];
  flags: MessageFlags.IsComponentsV2;
}

/**
 * Format: `kb-view:<moveId>:<mode>:<targetId|all>`.
 */
export function createKnockbackViewId(state: KnockbackViewState): string {
  return [CustomInteractionType.KnockbackView, state.moveId, state.mode, state.targetId ?? ALL_TARGETS].join(':');
}

export function parseKnockbackViewId(sections: string[]): KnockbackViewState | undefined {
  const moveId = parseInt(sections[1]);
  const mode = sections[2];
  const targetId = sections[3] === ALL_TARGETS ? undefined : parseInt(sections[3], 10);

  if (Number.isNaN(moveId) || !isKnockbackMode(mode) || Number.isNaN(targetId)) {
    return undefined;
  }

  return { moveId, mode, targetId };
}

/**
 * Builds the Components V2 message for the crouch cancel/ASDI down view.
 * @param characters every selectable target character.
 */
export function buildKnockbackMessage(
  character: Character,
  move: Move,
  mode: KnockbackMode,
  target: Character | undefined,
  characters: Character[]
): KnockbackMessage {
  const info = knockbackModes[mode];
  const state: KnockbackViewState = { moveId: move.id, mode, targetId: target?.id };
  const rows = getHitboxRows(move);
  const container = new ContainerBuilder();

  container.addTextDisplayComponents(new TextDisplayBuilder().setContent(createHeader(character, move, target, info)));
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      target ? createTargetBody(rows, target, info) : createAllCharactersBody(rows, characters, info)
    )
  );

  if (move.gifUrl) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder().setURL(`${move.gifUrl}?version=${versionNumber}`)
      )
    );
    if (move.animationCredit) {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `-# Animation by [${move.animationCredit.name}](${move.animationCredit.url})`
        )
      );
    }
  }

  container.addSeparatorComponents(new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small));
  container.addActionRowComponents(...createTargetSelects(state, characters));
  container.addActionRowComponents(createButtons(state, character, move));
  container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# FightCore Bot Version ${versionNumber}`));

  return { components: [container], flags: MessageFlags.IsComponentsV2 };
}

function createHeader(
  character: Character,
  move: Move,
  target: Character | undefined,
  info: KnockbackModeInfo
): string {
  const title = `${emoteOrEmpty(character)}[${character.name} - ${move.name}](${getMoveLink(character, move)})`;
  const versus = target ? ` vs ${target.name} ${emoteOrEmpty(target)}` : '';
  return `### ${title}${versus}\n-# ${info.longTerm} works until the knockback reaches ${info.knockbackTarget.toString()}.`;
}

/**
 * One line per distinct result, with every hit that shares it on the same line.
 */
function createTargetBody(rows: HitboxRow[], target: Character, info: KnockbackModeInfo): string {
  const results = new Map<string, string>();

  // Group the hits with the hitboxes, keep grouping till one has a different result, then split.
  const processedHits: number[] = [];
  const skippedHits: number[] = [];

  let previousResult = '';
  let groupedHits: ExpandedHit[] = [];

  const pushResults = (): void => {
    if (previousResult === '') {
      return;
    }

    let groupedName: string;

    if (groupedHits.length === 1) {
      groupedName = getHitName(groupedHits[0]);
    } else {
      const start = groupedHits[0].aggregatedStart;
      const end = groupedHits.at(-1)?.aggregatedEnd ?? 0;
      groupedName = `Hits ${start.toString()} - ${end.toString()}`;
    }

    results.set(groupedName, previousResult);
    previousResult = '';
    groupedHits = [];
  };

  for (const row of rows) {
    if (processedHits.includes(row.hit.id)) {
      continue;
    }

    if (skippedHits.includes(row.hit.id)) {
      results.set(row.label, getResultText(row.hitbox, target, info));
      continue;
    }

    const allHitboxesFromHit = rows.filter((innerRow) => row.hit.id === innerRow.hit.id);
    const resultSet = new Set(...[allHitboxesFromHit.map((hitbox) => getResultText(hitbox.hitbox, target, info))]);
    if (resultSet.size === 1) {
      const groupedResult = [...resultSet][0];

      // If the results are not the same as the previous set, push the results.
      // If the previous is empty, it had nothing and does not need to be pushed.
      if (groupedResult !== previousResult && previousResult !== '') {
        pushResults();
      }

      previousResult = groupedResult;
      groupedHits.push(row.hit);
      processedHits.push(row.hit.id);
    } else {
      pushResults();
      results.set(row.label, getResultText(row.hitbox, target, info));
      skippedHits.push(row.hit.id);
    }
  }

  pushResults();
  const lines = [...results].map(([label, result]) => `**${label}**:\t${result}`);
  return `**${info.longTerm}**\n${lines.join('\n')}`;
}

/**
 * Per hitbox: when every character gets the same result (angle, set knockback) it is one line;
 * otherwise characters sharing a result are grouped, falling back to a grid for percentages.
 */
function createAllCharactersBody(rows: HitboxRow[], characters: Character[], info: KnockbackModeInfo): string {
  const blocks: string[] = [];

  const processedHits: number[] = [];
  const skippedHits: number[] = [];

  let previousResult = '';
  let groupedHits: ExpandedHit[] = [];

  const pushResults = (): void => {
    if (previousResult === '') {
      return;
    }

    let groupedName: string;

    if (groupedHits.length === 1) {
      groupedName = getHitName(groupedHits[0]);
    } else {
      const start = groupedHits[0].aggregatedStart;
      const end = groupedHits.at(-1)?.aggregatedEnd ?? 0;
      groupedName = `Hits ${start.toString()} - ${end.toString()}`;
    }

    blocks.push(`**${groupedName}**:\t${previousResult}`);
    previousResult = '';
    groupedHits = [];
  };

  for (const row of rows) {
    if (processedHits.includes(row.hit.id)) {
      continue;
    }

    if (skippedHits.includes(row.hit.id)) {
      continue;
    }

    const allHitboxesFromHit = rows.filter((innerRow) => row.hit.id === innerRow.hit.id);

    const resultMaps: Map<string, Character[]>[] = [];
    for (const rowForHitbox of allHitboxesFromHit) {
      const groups = new Map<string, Character[]>();
      for (const character of characters) {
        const result = getResultText(rowForHitbox.hitbox, character, info);
        groups.set(result, [...(groups.get(result) ?? []), character]);
      }

      resultMaps.push(groups);
    }

    if (resultMaps.every((set) => set.size === 1)) {
      const values = resultMaps.flatMap((map) => [...map.keys()][0]);
      const resultSet = new Set(values);
      if (resultSet.size === 1) {
        if (values[0] !== previousResult && previousResult !== '') {
          pushResults();
        }

        previousResult = values[0];
        groupedHits.push(row.hit);
        processedHits.push(row.hit.id);
        continue;
      }
    }

    pushResults();
    skippedHits.push(row.hit.id);

    let index = 0;
    for (const groups of resultMaps) {
      const correspondingRow = allHitboxesFromHit[index];
      if (groups.size === 1) {
        blocks.push(`**${correspondingRow.label}**: ${[...groups.keys()][0]} for every character`);
      } else if (groups.size <= 3) {
        const lines = [...groups].map(([result, group]) => `${result}: ${group.map(emoteOrEmpty).join(' ')}`);
        blocks.push(`**${correspondingRow.label}**:\n${lines.join('\n')}`);
      } else {
        const cells = characters.map(
          (character) =>
            `${emoteOrEmpty(character)} ${getResultText(correspondingRow.hitbox, character, info).replace('Until ', '')}`
        );
        const lines: string[] = [];
        for (let i = 0; i < cells.length; i += 4) {
          lines.push(cells.slice(i, i + 4).join('  '));
        }
        blocks.push(`**${correspondingRow.label}**:\n${lines.join('\n')}`);
      }

      index++;
    }
  }

  pushResults();

  const body = blocks.join('\n\n');

  if (body.length === 0) {
    return 'This move has no hitboxes.';
  }

  if (body.length > MAX_BODY_LENGTH) {
    return 'This move has too many hitboxes to list for every character. Pick a target below or open the move on FightCore.';
  }

  return body;
}

function createTargetSelects(
  state: KnockbackViewState,
  characters: Character[]
): ActionRowBuilder<StringSelectMenuBuilder>[] {
  const sorted = [...characters].sort((a, b) => a.name.localeCompare(b.name));
  const chunks: Character[][] = [];
  for (let i = 0; i < sorted.length; i += TARGETS_PER_SELECT) {
    chunks.push(sorted.slice(i, i + TARGETS_PER_SELECT));
  }

  return chunks.map((chunk, index) => {
    const first = chunk[0].name[0];
    const last = chunk[chunk.length - 1].name[0];
    const select = new StringSelectMenuBuilder()
      .setCustomId(`${CustomInteractionType.KnockbackView}-target-${index.toString()}`)
      .setPlaceholder(`Target character (${first}-${last})`)
      .addOptions(
        chunk.map((character) => {
          const option = new StringSelectMenuOptionBuilder()
            .setLabel(character.name)
            .setValue(createKnockbackViewId({ ...state, targetId: character.id }))
            .setDefault(character.id === state.targetId);
          const emoji = parseEmoji(CharacterEmoji.getEmoteId(character.normalizedName) ?? '');
          if (emoji?.id) {
            option.setEmoji({ id: emoji.id });
          }
          return option;
        })
      );

    return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);
  });
}

function createButtons(state: KnockbackViewState, character: Character, move: Move): ActionRowBuilder<ButtonBuilder> {
  const modeButtons = Object.values(KnockbackMode).map((mode) =>
    new ButtonBuilder()
      .setCustomId(`${createKnockbackViewId({ ...state, mode })}:mode`)
      .setLabel(knockbackModes[mode].longTerm)
      .setStyle(mode === state.mode ? ButtonStyle.Primary : ButtonStyle.Secondary)
      .setDisabled(mode === state.mode)
  );

  const allButton = new ButtonBuilder()
    .setCustomId(`${createKnockbackViewId({ ...state, targetId: undefined })}:all`)
    .setLabel('All characters')
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(state.targetId === undefined);

  const linkButton = createViewOnWebsiteButton(character, move);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(...modeButtons, allButton, linkButton);
}

export function emoteOrEmpty(character: Character): string {
  const emote = CharacterEmoji.getEmoteId(character.normalizedName);
  // TODO: Use the game character names instead of emotes when not available.
  // This should be built into the emote id function.
  return emote ? `${emote} ` : '';
}
