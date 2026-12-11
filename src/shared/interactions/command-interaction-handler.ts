import { CommandInteraction } from 'discord.js';
import { inject, injectable, multiInject } from 'inversify';
import { Logger } from 'winston';

import { Command } from '../commands/command.js';
import { Symbols } from '../config/symbols.js';
import { FailureStore } from '../data/failure-store.js';
import { FullSearch } from '../search/full-search.js';
import { LogSingleton } from '../utils/logs-singleton.js';
import { BaseInteractionHandler } from './base-interaction-handler.js';

@injectable()
export class CommandInteractionHandler extends BaseInteractionHandler {
  public constructor(
    search: FullSearch,
    @inject(Symbols.Logger) logger: Logger,
    failureStore: FailureStore,
    @multiInject('Command') private commands: Command[]
  ) {
    super(search, logger, failureStore);
  }

  public async handle(interaction: CommandInteraction): Promise<void> {
    const logger = LogSingleton.createContextLogger(interaction);
    // Acknowledge within Discord's 3 second window before doing any work, commands fill in the reply afterwards.
    await interaction.deferReply();

    const command = this.commands.find((command) => command.commandNames.includes(interaction.commandName));
    if (!command) {
      logger.warn(`Command not recognized {commandName}`, { commandName: interaction.commandName });
      await interaction.deleteReply();
    } else {
      await command.handleCommand(interaction);
    }
  }
}
