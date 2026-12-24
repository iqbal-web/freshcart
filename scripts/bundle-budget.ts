/**
 * Checks the Android JS bundle from `expo export` against its budget (FC-42, ADR-057).
 * Run with `pnpm bundle:check [export dir]` after
 * `pnpm --filter mobile exec expo export --platform android --output-dir dist`.
 *
 * The bundle is the Hermes bytecode file the app ships. `ceilingBytes` fails the check; it sits a
 * little above today's size, so the bundle cannot grow unnoticed. `goalBytes` is docs/10's
 * budget, reported until the bundle gets there. In CI the result is also written to the job
 * summary.
 */
import { appendFileSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

interface Budget {
  ceilingBytes: number;
  goalBytes: number;
}

interface ExportMetadata {
  fileMetadata: { android?: { bundle: string } };
}

const mb = (bytes: number) => `${(bytes / 1_000_000).toFixed(2)} MB`;

export function verdict(size: number, budget: Budget) {
  const overCeiling = size > budget.ceilingBytes;
  const lines = [
    `Android JS bundle: ${mb(size)}`,
    `Ceiling: ${mb(budget.ceilingBytes)} (${overCeiling ? 'OVER' : 'within'})`,
    `Goal (docs/10): ${mb(budget.goalBytes)} (${size <= budget.goalBytes ? 'met' : `${mb(size - budget.goalBytes)} to go`})`,
  ];
  return { ok: !overCeiling, lines };
}

function main() {
  const dir = process.argv[2] ?? 'apps/mobile/dist';
  const budget = JSON.parse(readFileSync('apps/mobile/bundle-budget.json', 'utf8')) as Budget;
  const metadata = JSON.parse(readFileSync(join(dir, 'metadata.json'), 'utf8')) as ExportMetadata;
  const bundle = metadata.fileMetadata.android?.bundle;
  if (!bundle) throw new Error(`No Android bundle in ${dir}/metadata.json`);

  const { ok, lines } = verdict(statSync(join(dir, bundle)).size, budget);
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Bundle size\n\n${lines.map((l) => `- ${l}`).join('\n')}\n`,
    );
  }
  if (!ok) {
    console.error(
      'Over the ceiling: find what grew (ADR-057 shows how), or raise apps/mobile/bundle-budget.json with a reason in the PR.',
    );
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith('bundle-budget.ts')) main();
