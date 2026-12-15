import {
  Client,
  DiscordAPIError,
  Events,
  GatewayIntentBits,
  Interaction,
  InteractionType,
  Message,
  PartialMessage,
  Partials,
  RESTJSONErrorCodes,
} from 'discord.js';
import { Container, inject, injectable } from 'inversify';
import { Logger } from 'winston';

import { RegisterCommands } from './shared/commands/register-commands.js';
import { Symbols } from './shared/config/symbols.js';
import { FailureStore } from './shared/data/failure-store.js';
import { Loader } from './shared/data/loader.js';
import { AutoCompleteInteractionHandler } from './shared/interactions/auto-complete-interaction-handler.js';
import { CommandInteractionHandler } from './shared/interactions/command-interaction-handler.js';
import { ComponentInteractionHandler } from './shared/interactions/component-interaction-handler.js';
import { MessageInteractionHandler } from './shared/interactions/message-interaction-handler.js';
import { ModalInteractionHandler } from './shared/interactions/modal-interaction-handler.js';

const SLOW_INTERACTION_THRESHOLD_MS = 2000;

@injectable()
export class DiscordClient {
  private client: Client;

  public constructor(
    @inject(Loader) private dataLoader: Loader,
    @inject(Symbols.Logger) private logger: Logger,
    private failureStore: FailureStore,
    private container: Container
  ) {
    const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.DirectMessages, GatewayIntentBits.GuildMessages];

    if (process.env.PREFIX) {
      this.logger.info('Prefix is used, enabling Message Content intent');
      intents.push(GatewayIntentBits.MessageContent);
    }

    this.dataLoader.ensureLoaded();

    this.client = new Client({
      intents: intents,
      partials: [Partials.Channel],
    });

    this.client.on(Events.MessageCreate, (message) => {
      this.handleMessage(message).catch((error: unknown) => {
        this.logger.error('Error handling message', error);
      });
    });

    this.client.on(Events.InteractionCreate, (message) => {
      this.handleInteraction(message).catch((error: unknown) => {
        this.logger.error('Error handling interaction', error);
      });
    });

    this.client.on(Events.MessageUpdate, (oldMessage, newMessage) => {
      this.handleMessageUpdate(oldMessage, newMessage).catch((error: unknown) => {
        this.logger.error('Error handling message update', error);
      });
    });

    this.client.on(Events.ShardDisconnect, (closeEvent, shardId) => {
      this.logger.warn('Shard {shardId} disconnected with code {code}', { shardId, code: closeEvent.code });
    });

    this.client.on(Events.ShardReconnecting, (shardId) => {
      this.logger.warn('Shard {shardId} reconnecting', { shardId });
    });

    this.client.on(Events.ShardResume, (shardId, replayedEvents) => {
      this.logger.info('Shard {shardId} resumed, replaying {replayedEvents} events', { shardId, replayedEvents });
    });

    this.client.on(Events.ShardError, (error, shardId) => {
      this.logger.error('Shard {shardId} encountered an error', { shardId, error });
    });

    this.client.once('clientReady', () => {
      this.logger.info('Client ready!');
      this.container.bind<Client>(Symbols.Client).toConstantValue(this.client);
      this.container
        .get<RegisterCommands>(RegisterCommands)
        .register()
        .catch((error: unknown) => {
          this.logger.error('Error registering commands', error);
        });
    });
  }

  public login(): void {
    this.client.login(process.env.TOKEN).catch((error: unknown) => {
      this.logger.error('Error logging in', error);
    });
  }

  private async handleInteraction(interaction: Interaction): Promise<void> {
    const receivedAt = Date.now();
    try {
      await this.routeInteraction(interaction);
    } finally {
      this.logInteractionTiming(interaction, receivedAt);
    }
  }

  private logInteractionTiming(interaction: Interaction, receivedAt: number): void {
    const ageOnArrival = receivedAt - interaction.createdTimestamp;
    const handlingDuration = Date.now() - receivedAt;

    // Log too late logs as a warning rather than debug.
    const level = ageOnArrival + handlingDuration > SLOW_INTERACTION_THRESHOLD_MS ? 'warn' : 'debug';
    this.logger.log(
      level,
      'Interaction {interactionType} arrived after {ageOnArrival}ms, handled in {handlingDuration}ms',
      {
        interactionType: InteractionType[interaction.type],
        ageOnArrival,
        handlingDuration,
      }
    );
  }

  private async routeInteraction(interaction: Interaction): Promise<void> {
    const commandInteractionHandler = this.container.get<CommandInteractionHandler>(CommandInteractionHandler);
    const componentInteractionHandler = this.container.get<ComponentInteractionHandler>(ComponentInteractionHandler);
    const autoCompleteInteractionHandler =
      this.container.get<AutoCompleteInteractionHandler>(AutoCompleteInteractionHandler);
    try {
      if (
        !interaction.isButton() &&
        !interaction.isStringSelectMenu() &&
        !interaction.isCommand() &&
        !interaction.isModalSubmit() &&
        !interaction.isAutocomplete()
      ) {
        this.logger.warn('Interaction not supported');
        return;
      }

      if (interaction.isChatInputCommand()) {
        await commandInteractionHandler.handle(interaction);
        return;
      }

      if (interaction.isButton() || interaction.isStringSelectMenu()) {
        await componentInteractionHandler.handle(interaction);
      }

      if (interaction.isAutocomplete()) {
        await autoCompleteInteractionHandler.handle(interaction);
      }

      if (interaction.isModalSubmit()) {
        await this.container.get<ModalInteractionHandler>(ModalInteractionHandler).handle(interaction);
      }
    } catch (error) {
      if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownInteraction) {
        // Discord's 3 second window had passed, the user can click again so no error message is needed.
        this.logger.warn('Interaction expired before it could be answered', { error });
        return;
      }

      if (interaction.isModalSubmit()) {
        // The user has usually been thanked already, so only log the error.
        this.logger.error('Error handling modal submit', error);
      } else if (interaction.isButton() || interaction.isStringSelectMenu()) {
        await componentInteractionHandler.handleError(error, interaction.message);
      } else if (interaction.isCommand()) {
        await commandInteractionHandler.handleError(error, interaction);
      }
    }
  }

  private async handleMessage(message: Message | PartialMessage): Promise<void> {
    const handler = this.container.get<MessageInteractionHandler>(MessageInteractionHandler);
    await handler.handleMessage(message as Message, false);
  }

  private async handleMessageUpdate(
    _oldMessage: Message | PartialMessage,
    newMessage: Message | PartialMessage
  ): Promise<void> {
    if (!this.failureStore.contains(newMessage.id)) {
      return;
    }
    const handler = this.container.get<MessageInteractionHandler>(MessageInteractionHandler);
    await handler.handleMessage(newMessage as Message, true);
  }
}
