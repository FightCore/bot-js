import { injectable } from 'inversify';

import { FeedbackPayload } from './feedback-payload.js';

const requestTimeoutMs = 30_000;

/**
 * Sends feedback to the Feedback Hub.
 */
@injectable()
export class FeedbackHubClient {
  public isConfigured(): boolean {
    return !!process.env.FEEDBACK_HUB_URL;
  }

  /**
   * Posts the feedback to the Feedback Hub.
   * @throws when the Feedback Hub is not configured, times out or responds with a non-success status.
   */
  public async send(payload: FeedbackPayload): Promise<void> {
    const baseUrl = process.env.FEEDBACK_HUB_URL;
    if (!baseUrl) {
      throw new Error('FEEDBACK_HUB_URL is not configured');
    }

    const response = await fetch(new URL('feedback-items', baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(requestTimeoutMs),
    });

    if (!response.ok) {
      throw new Error(`Feedback Hub responded with ${response.status.toString()} ${response.statusText}`);
    }
  }
}
