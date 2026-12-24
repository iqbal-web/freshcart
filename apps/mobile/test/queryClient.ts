import { QueryClient } from '@tanstack/react-query';

/**
 * A QueryClient for tests: no retries, and no garbage-collection timers (gcTime Infinity), which
 * would otherwise keep Jest running for minutes after the last test.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
}
