import 'reflect-metadata';

import { expect, test } from 'vitest';
import winston from 'winston';

import { Loader } from '../src/shared/data/loader.js';

test('Ensure data is locally loaded', () => {
  // Create a silent unit test logger.
  const logger = winston.createLogger({
    transports: [
      // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
      new winston.transports.Console({
        // Set the level to silent to prevent any output
        level: 'silent',
      }),
    ],
  });
  const loader = new Loader(logger);
  loader.ensureLoaded();
  expect(loader.data).toBeDefined();
  expect(loader.isOnlineData).toBe(false);
});
