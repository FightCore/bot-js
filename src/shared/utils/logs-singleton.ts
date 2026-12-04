import { SeqTransport } from '@datalust/winston-seq';
import { CommandInteraction, Interaction, Message } from 'discord.js';
import winston, { createLogger, Logger, transports } from 'winston';

// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class LogSingleton {
  private static logger: Logger | undefined;

  public static getLogger(): Logger {
    if (LogSingleton.logger) {
      return LogSingleton.logger;
    }

    const configuredTransports: winston.transport[] = [
      // Problem is within Winston's type definitions for transports.
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
      new winston.transports.Console({
        format: winston.format.simple(),
      }),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
      new transports.File({ filename: 'error.log', level: 'error' }),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
      new transports.File({ filename: 'combined.log' }),
    ];

    // Only add Seq when it is configured
    if (process.env.SEQ_URI) {
      configuredTransports.push(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
        new SeqTransport({
          serverUrl: process.env.SEQ_URI,
          apiKey: process.env.SEQ_API_KEY,
          onError: (e: unknown): void => {
            // Logger failed to create, we need console instead for this.
            // eslint-disable-next-line no-console
            console.error('Error while logging to Seq', e);
          },
        })
      );
    }

    const logLevel = process.env.DEVELOPMENT === 'true' ? 'debug' : 'info';

    LogSingleton.logger = createLogger({
      level: logLevel,
      format: winston.format.combine(
        /* This is required to get errors to log with stack traces. See https://github.com/winstonjs/winston/issues/1498 */
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: { application: process.env.APP_NAME },
      transports: configuredTransports,
    });

    return LogSingleton.logger;
  }

  /**
   * Creates a child logger with Discord interaction context metadata
   */
  public static createContextLogger(interaction: CommandInteraction | Interaction | Message): Logger {
    const baseLogger = LogSingleton.getLogger();

    const metadata: Record<string, string | null | undefined> = {};

    if ('commandName' in interaction) {
      metadata.commandName = interaction.commandName;
    }

    return baseLogger.child(metadata);
  }
}
