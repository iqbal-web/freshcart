/**
 * Catalog queries for Home (FC-15, docs/04 hooks). Screens use these, never the Supabase
 * client. Cached data renders instantly when the user comes back to Home (US-01).
 */
import { fetchBuyAgain, fetchCategories, fetchDeals, fetchPopular, qk } from '@freshcart/api';
import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

const HOUR = 60 * 60 * 1000;

/** Categories barely change, so they stay fresh for an hour (docs/04). */
export const useCategories = () =>
  useQuery({
    queryKey: qk.categories(),
    queryFn: () => fetchCategories(supabase),
    staleTime: HOUR,
  });

export const useDeals = () =>
  useQuery({ queryKey: qk.deals(), queryFn: () => fetchDeals(supabase) });

export const usePopular = () =>
  useQuery({ queryKey: qk.popular(), queryFn: () => fetchPopular(supabase) });

/** Signed-in only: a guest has no orders, so the query never runs for them. */
export function useBuyAgain() {
  const { status } = useSession();
  return useQuery({
    queryKey: qk.buyAgain(),
    queryFn: () => fetchBuyAgain(supabase),
    enabled: status === 'signedIn',
  });
}
