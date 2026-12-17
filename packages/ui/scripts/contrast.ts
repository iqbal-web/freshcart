/**
 * `pnpm a11y:contrast`: prints every token colour pair with its WCAG ratio and
 * exits non-zero if any pair is below AA. See docs/05-design-guidelines.md §1.
 */
import { checkContrast } from '../src/contrast';

const results = checkContrast();
const rows = results.map((r) => ({
  scheme: r.scheme,
  pair: `${r.fg} on ${r.bg}`,
  ratio: r.ratio.toFixed(2),
  min: r.min,
  result: r.passes ? 'pass' : 'FAIL',
  use: r.use,
}));

console.table(rows);

const failures = results.filter((r) => !r.passes);
if (failures.length > 0) {
  console.error(`${failures.length} colour pair(s) below WCAG AA.`);
  process.exit(1);
}
