import { CommandInteraction, Message } from 'discord.js';
import { inject } from 'inversify';
import { Logger } from 'winston';

import { Symbols } from '../config/symbols.js';
import { FailureStore } from '../data/failure-store.js';
import { ErrorEmbedCreator } from '../embeds/error-embed-creator.js';
import { FullSearch } from '../search/full-search.js';

export class BaseInteractionHandler {
  public constructor(
    protected search: FullSearch,
    @inject(Symbols.Logger) protected logger: Logger,
    @inject(FailureStore) protected failureStore: FailureStore
  ) {}

  /**
   * Handles any error thrown by the operating client.
   * @param error the error thrown while processing the message.
   * @param message the message to reply to.
   */
  public async handleError(error: unknown, message: Message | CommandInteraction): Promise<void> {
    try {
      this.logger.error(error);
      const response = { embeds: ErrorEmbedCreator.createErrorEmbed() };
      if (message instanceof Message || (!message.deferred && !message.replied)) {
        await message.reply(response);
      } else if (message.replied) {
        // Keep the content that was already sent and add the error below it.
        await message.followUp(response);
      } else {
        await message.editReply(response);
      }
    } catch (error: unknown) {
      this.logger.error(`An internal error occurred when trying to respond with an error.`, error);
    }
  }
}
