#!/usr/bin/env node
// Checks the colours in tokens/tokens.json against both Metabase surfaces. Metabase keeps one colour per series for
// light and dark mode, so every colour has to work on white and on the dark card at the same time.
//
//   node tools/check_tokens.mjs [tokens.json]      exit 1 when a check FAILs
//
// Checks (OKLab distance x100, colour-vision deficiency simulated with Machado et al. 2009, severity 1.0):
//   categorical, adjacent pairs: normal vision >= 15 (FAIL below); protan / deutan / tritan >= 8 (WARN 6-8, FAIL < 6)
//   categorical and role colours: contrast with each surface >= 3:1 (WARN below: such a colour needs a value label)
//   sequential: lightness falls steadily from the first step to the last (FAIL otherwise)
//   status colours good / bad are not in the categorical list (FAIL: they are reserved for status)
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => v / 255); };
const lin = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const linear = (h) => hex(h).map(lin);
const mul = (m, v) => m.map(r => Math.min(1, Math.max(0, r[0] * v[0] + r[1] * v[1] + r[2] * v[2])));

const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};

export function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
export const deltaE = (a, b, vision = 'normal') => {
  const f = (h) => oklab(vision === 'normal' ? linear(h) : mul(CVD[vision], linear(h)));
  const [x, y] = [f(a), f(b)];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
const luminance = (h) => { const [r, g, b] = linear(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function checkTokens(tokens) {
  const rows = [];
  const add = (level, check, detail) => rows.push({ level, check, detail });
  const cat = tokens.categorical || [];
  const surfaces = { light: tokens.surfaces.light, dark: tokens.surfaces.dark };

  for (let i = 0; i + 1 < cat.length; i++) {
    const [a, b] = [cat[i], cat[i + 1]];
    const n = deltaE(a, b);
    add(n < 15 ? 'FAIL' : 'ok', `categorical ${i + 1}-${i + 2} normal`, `${a} / ${b}: dE ${n.toFixed(1)} (>= 15)`);
    for (const v of Object.keys(CVD)) {
      const d = deltaE(a, b, v);
      add(d < 6 ? 'FAIL' : d < 8 ? 'WARN' : 'ok', `categorical ${i + 1}-${i + 2} ${v}`, `${a} / ${b}: dE ${d.toFixed(1)} (>= 8; 6-8 needs labels)`);
    }
  }
  const named = [...cat.map((c, i) => [`categorical ${i + 1}`, c]), ...Object.entries(tokens.roles).map(([k, c]) => [`role ${k}`, c])];
  for (const [name, c] of named) for (const [s, bg] of Object.entries(surfaces)) {
    const r = contrast(c, bg);
    add(r < 3 ? 'WARN' : 'ok', `${name} on ${s}`, `${c} on ${bg}: ${r.toFixed(2)}:1 (>= 3; below needs a value label)`);
  }
  const L = (tokens.sequential || []).map(h => oklab(linear(h))[0]);
  const steady = L.every((l, i) => i === 0 || l < L[i - 1] - 0.03);
  add(steady ? 'ok' : 'FAIL', 'sequential order', `lightness ${L.map(l => l.toFixed(2)).join(' > ')}`);
  for (const k of ['good', 'bad']) {
    const c = tokens.roles[k]?.toLowerCase();
    add(cat.map(x => x.toLowerCase()).includes(c) ? 'FAIL' : 'ok', `status ${k} reserved`, `${c} is ${cat.includes(c) ? '' : 'not '}a series colour`);
  }
  return { rows, failed: rows.filter(r => r.level === 'FAIL').length, warned: rows.filter(r => r.level === 'WARN').length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = resolve(process.argv[2] || resolve(ROOT, 'tokens/tokens.json'));
  const { rows, failed, warned } = checkTokens(JSON.parse(readFileSync(file, 'utf8')));
  for (const r of rows) if (r.level !== 'ok' || process.argv.includes('--all')) console.log(`${r.level.padEnd(4)}  ${r.check.padEnd(30)} ${r.detail}`);
  console.log(`${rows.length} checks: ${failed} FAIL, ${warned} WARN${process.argv.includes('--all') ? '' : ' (--all lists the passing ones)'}`);
  process.exit(failed ? 1 : 0);
}
