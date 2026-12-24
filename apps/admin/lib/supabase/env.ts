/**
 * The public Supabase settings (docs/09). Only the URL and anon key: admin actions run as the
 * signed-in admin under RLS, and the service-role key never reaches the admin (CLAUDE.md rule 7).
 */
export function supabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      'Supabase URL and anon key are missing. Copy .env.example to .env.local and fill them in.',
    );
  }
  return { url, anonKey };
}
