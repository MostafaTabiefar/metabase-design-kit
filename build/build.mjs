// Build a dashboard spec from a design file, then check it against the kit's standards.
//   node build/build.mjs <design.json> [out.spec.json]     default output: next to the input, .spec.json
// The spec is what metabase-dashboard-workflow lints, checks, stages and promotes.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from '../kit/kit.mjs';
import { lintDesign } from '../tools/lint_design.mjs';

export function main(args = process.argv.slice(2)) {
  const [input, output] = args;
  if (!input) { console.error('usage: node build/build.mjs <design.json> [out.spec.json]'); return 2; }
  const design = JSON.parse(readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
  const spec = build(design);
  const out = output || input.replace(/(\.design)?\.json$/i, '.spec.json');
  writeFileSync(out, JSON.stringify(spec, null, 2) + '\n', 'utf8');
  const r = lintDesign(spec);
  r.warnings.forEach(w => console.log('WARN  ' + w));
  r.errors.forEach(e => console.log('ERROR ' + e));
  console.log(`wrote ${out}: ${spec.cards.length} cards; design lint ${r.errors.length} error(s), ${r.warnings.length} warning(s)`);
  return r.errors.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exitCode = main();
