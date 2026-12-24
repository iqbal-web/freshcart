/**
 * Points both apps at local Supabase (FC-47): reads the URL and anon key from
 * `supabase status`, then writes `apps/mobile/.env.local` and `apps/admin/.env.local`.
 * `pnpm local:up` starts local Supabase and runs this; `pnpm local:env` runs it again alone.
 *
 * Both files take priority over `.env` and are git-ignored, so a hosted setup in `.env` is left
 * alone: delete the two files to go back to it. A file this script did not write is never
 * overwritten.
 *
 * The phone reaches the computer at its LAN address, not 127.0.0.1, which on an emulator or a
 * phone would be the device itself. Pass `--host <address>` to choose another one, for example
 * `10.0.2.2` for the Android emulator when no LAN is available.
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';

const MARK = '# Written by `pnpm local:env` (scripts/local-env.ts). Delete to go back to .env.';

/** `KEY="value"` lines from `supabase status -o env`. */
export function parseStatus(output: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z_]+)="?(.*?)"?$/.exec(line.trim());
    if (match) values[match[1]] = match[2];
  }
  return values;
}

/** The first non-internal IPv4 address, or null without a network. */
function lanAddress(): string | null {
  for (const addresses of Object.values(networkInterfaces())) {
    const found = addresses?.find((a) => a.family === 'IPv4' && !a.internal);
    if (found) return found.address;
  }
  return null;
}

export function envFiles(status: Record<string, string>, phoneHost: string) {
  const url = status.API_URL;
  const key = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('supabase status gave no API_URL or anon key');
  const phoneUrl = new URL(url);
  phoneUrl.hostname = phoneHost;
  const origin = phoneUrl.origin;
  return {
    'apps/mobile/.env.local': [
      MARK,
      `EXPO_PUBLIC_SUPABASE_URL=${origin}`,
      `EXPO_PUBLIC_SUPABASE_ANON_KEY=${key}`,
      'EXPO_PUBLIC_APP_ENV=development',
      '',
    ].join('\n'),
    'apps/admin/.env.local': [
      MARK,
      `NEXT_PUBLIC_SUPABASE_URL=${new URL(url).origin}`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY=${key}`,
      '',
    ].join('\n'),
  };
}

function main() {
  const hostFlag = process.argv.indexOf('--host');
  const phoneHost =
    hostFlag === -1 ? (lanAddress() ?? '127.0.0.1') : (process.argv[hostFlag + 1] ?? '');
  if (!phoneHost) throw new Error('--host needs an address');

  let output: string;
  try {
    output = execSync('pnpm exec supabase status -o env', { encoding: 'utf8' });
  } catch {
    throw new Error('Local Supabase is not running: start it with `pnpm exec supabase start`');
  }

  for (const [path, content] of Object.entries(envFiles(parseStatus(output), phoneHost))) {
    if (existsSync(path) && !readFileSync(path, 'utf8').startsWith(MARK)) {
      throw new Error(`${path} exists and was not written by this script; move it away first`);
    }
    writeFileSync(path, content);
    console.log(`wrote ${path}`);
  }
  console.log(`The phone will reach Supabase at ${phoneHost}.`);
}

if (process.argv[1]?.endsWith('local-env.ts')) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
