import { ActionRowBuilder, ButtonBuilder, EmbedBuilder, StringSelectMenuBuilder } from 'discord.js';
import { Move } from '../../shared/models/move.js';

export interface MoveEmbedCreator {
  createEmbed(): EmbedBuilder[];

  createComponents(possibleMoves?: Move[]): ActionRowBuilder<StringSelectMenuBuilder | ButtonBuilder>[];

  addComponentsOnEdit(): boolean;
}
