/**
 * Settings for the E2E helpers. Local Supabase prints them (`supabase status -o env`); CI puts
 * them in the job's environment. The service-role key is local Supabase's own and is used only
 * by these helpers to arrange and check data, never by the admin (CLAUDE.md rule 7).
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Start local Supabase and export it.`);
  return value;
}

export const e2eEnv = {
  supabaseUrl: () => process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321',
  serviceRoleKey: () => required('SUPABASE_SERVICE_ROLE_KEY'),
  mailpitUrl: () => process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324',
};
