import { inject, injectable } from 'inversify';
import { Logger } from 'winston';

import { Symbols } from '../config/symbols.js';

@injectable()
export class FailureStore {
  private failures: Map<string, string>;

  public constructor(@inject(Symbols.Logger) private logger: Logger) {
    this.failures = new Map<string, string>();

    // Set an interval to clear the failures every hour.
    setInterval(
      () => {
        this.failures.clear();
      },
      1000 * 60 * 60
    );
  }

  public add(messageId: string, responseId: string): void {
    this.failures.set(messageId, responseId);
  }

  public get(messageId: string): string | undefined {
    return this.failures.get(messageId);
  }

  public remove(messageId: string): void {
    if (this.failures.delete(messageId)) {
      this.logger.info(`Failure store removed {messageId}`, {
        messageId,
      });
    }
  }

  public contains(messageId: string): boolean {
    return this.failures.has(messageId);
  }
}
