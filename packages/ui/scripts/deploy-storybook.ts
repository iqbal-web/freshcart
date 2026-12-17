/**
 * Deploys the built Storybook (storybook-static/) to the `freshcart-storybook` Vercel project.
 * Run `pnpm build-storybook` first, or use `pnpm deploy:storybook`, which does both.
 * Needs the Vercel CLI, logged in (`vercel login`); in CI the CLI reads VERCEL_TOKEN itself.
 * The IDs below are identifiers, not secrets: deploying still needs an authorised account.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const VERCEL_ORG_ID = 'team_NsDd089KLjxb4o1QEOaj69iZ';
const VERCEL_PROJECT_ID = 'prj_XjxMiYTD8wvVLNgPComr2nPG08vf';
const OUTPUT_DIR = 'storybook-static';

if (!existsSync(`${OUTPUT_DIR}/index.html`)) {
  console.error(`No ${OUTPUT_DIR}/index.html. Run \`pnpm build-storybook\` first.`);
  process.exit(1);
}

// Deploy from a copy outside the repo: from inside it, Vercel attaches git commit metadata and
// blocks the deploy when the commit author's email is not a member of the Vercel team.
// One fixed folder, cleared at the start of each run: Windows keeps it locked for a while after
// the CLI exits, so removing it at the end is unreliable.
const stage = join(tmpdir(), 'freshcart-storybook-deploy');
rmSync(stage, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
cpSync(OUTPUT_DIR, stage, { recursive: true });

const result = spawnSync('vercel', ['deploy', '--prod', '--yes'], {
  cwd: stage,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, VERCEL_ORG_ID, VERCEL_PROJECT_ID },
});
process.exit(result.status ?? 1);
