import { injectable } from 'inversify';

@injectable()
export class FailureStore {
  private failures: Map<string, string>;

  public constructor() {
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
    this.failures.delete(messageId);
  }

  public contains(messageId: string): boolean {
    return this.failures.has(messageId);
  }
}
