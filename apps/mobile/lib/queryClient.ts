/**
 * TanStack Query client for server state (CLAUDE.md rule 2). Persistence to MMKV and the
 * offline mutation queue join in FC-20.
 */
import { QueryClient } from '@tanstack/react-query';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Catalog data changes rarely; a minute avoids refetching on every screen change.
        staleTime: 60_000,
        retry: 2,
      },
      mutations: { retry: 0 },
    },
  });
}

export const queryClient = createQueryClient();
