import { QueryClient } from '@tanstack/react-query';

/**
 * Server state in the admin lives in TanStack Query (CLAUDE.md rule 2). Pages render their first
 * data on the server and pass it in as `initialData`; Realtime then keeps it fresh, so a short
 * stale time is enough and nothing refetches on mount.
 */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1 },
      mutations: { retry: 0 },
    },
  });
}
