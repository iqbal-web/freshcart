/**
 * TanStack Query client for server state (CLAUDE.md rule 2). The cache is persisted to the
 * device (lib/queryPersistence.ts), so cached data is kept for a day instead of five minutes.
 */
import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Catalog data changes rarely; a minute avoids refetching on every screen change.
        staleTime: 60_000,
        // At least the persisted maxAge, or restored data would be collected straight away.
        gcTime: 24 * 60 * 60 * 1000,
        retry: 2,
      },
      mutations: { retry: 0 },
    },
  });
}

export const queryClient = createQueryClient();
