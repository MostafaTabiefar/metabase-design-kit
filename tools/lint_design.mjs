// Check a dashboard spec (built by the kit, written by hand, or exported from a live dashboard with
// metabase-dashboard-workflow) against the kit's standards. Offline, no packages.
//   node tools/lint_design.mjs <spec.json>      exit 1 on an ERROR
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tokens } from '../kit/kit.mjs';

const VIRTUAL = ['heading', 'text', 'link', 'iframe'];
const isData = (c) => !VIRTUAL.some(k => c[k] !== undefined);
const lower = (s) => String(s).toLowerCase();
const PALETTE = new Set([...Object.values(tokens.roles), ...tokens.categorical, ...tokens.sequential].map(lower));
const STATUS = new Set([tokens.roles.good, tokens.roles.bad, tokens.roles.warn].map(lower));

// Every colour a card's settings set, with where it is set.
export function colours(vs = {}) {
  const out = [];
  for (const [name, s] of Object.entries(vs.series_settings || {})) if (s?.color) out.push({ where: `series "${name}"`, color: s.color, series: true });
  for (const s of vs['graph.series_order'] || []) if (s?.color) out.push({ where: `series order "${s.name}"`, color: s.color, series: true });
  for (const k of ['progress.color', 'waterfall.increase_color', 'waterfall.decrease_color', 'waterfall.total_color']) if (vs[k]) out.push({ where: k, color: vs[k], status: k.startsWith('waterfall.in') || k.startsWith('waterfall.de') });
  for (const r of vs['table.column_formatting'] || []) for (const c of [r.color, ...(r.colors || [])].filter(Boolean)) out.push({ where: 'conditional formatting', color: c, status: true });
  for (const s of vs['gauge.segments'] || []) if (s.color) out.push({ where: 'gauge segment', color: s.color, status: true });
  for (const s of vs['scalar.segments'] || []) if (s.color) out.push({ where: 'number segment', color: s.color, status: true });
  return out;
}

export function lintDesign(spec) {
  const E = [], W = [];
  const cards = spec.cards || [];
  if (spec.width !== 'full') W.push('Dashboard width is not "full": on wide screens the cards sit in a narrow column.');
  const tabs = new Map();
  for (const c of cards) { const t = c.layout?.tab ?? '(dashboard)'; tabs.set(t, [...(tabs.get(t) || []), c]); }
  for (const [tab, list] of tabs) {
    const data = list.filter(isData);
    if (data.length > tokens.grid.maxDataCardsPerTab) W.push(`${tab}: ${data.length} data cards. Keep a tab to ${tokens.grid.maxDataCardsPerTab} or fewer (5 to 9 is better); move detail to another tab.`);
    const top = [...list].sort((a, b) => a.layout.row - b.layout.row || a.layout.col - b.layout.col)[0];
    if (top && isData(top) && data.length > 4) W.push(`${tab}: no heading at the top. Start sections with a heading row.`);
  }
  for (const c of cards) {
    const where = `card "${c.key}"`;
    if (c.text !== undefined && /<\/?[a-z][^>]*>/i.test(c.text)) W.push(`${where}: HTML in a text card is shown as text, not rendered. Use Markdown.`);
    if (c.iframe !== undefined) W.push(`${where}: iframe cards load only hosts on the admin's allowed list and can't be checked offline.`);
    if (!isData(c)) continue;
    const vs = c.visualization_settings || {};
    if (!c.description) E.push(`${where}: no description. Define the metric: what is counted, which rows, which period.`);
    if (!c.name || /^[A-Z0-9_]+$|^[a-z0-9]+(_[a-z0-9]+)+$/.test(c.name)) W.push(`${where}: the title "${c.name}" looks like a column name. Say what is measured, in words.`);
    if (c.display === 'gauge') E.push(`${where}: gauge. Use "progress" (one value vs a goal) or a number with a target comparison.`);
    if (c.display === 'pie') W.push(`${where}: pie. Sorted row bars read more precisely; keep a pie to a meaningful whole with 3 slices or fewer.`);
    if (c.display === 'area' && vs['stackable.stack_type']) W.push(`${where}: stacked area. Only the lowest band has a straight base; use lines or a 100% stacked bar.`);
    if (['bar', 'row', 'combo', 'waterfall'].includes(c.display) && vs['graph.y_axis.unpin_from_zero'] === true) E.push(`${where}: bars must start at zero.`);
    if (['bar', 'row', 'line', 'area', 'combo'].includes(c.display) && (vs['graph.metrics'] || []).length > 1 && vs['graph.y_axis.auto_split'] !== false) E.push(`${where}: several metrics without "graph.y_axis.auto_split": false. Metabase may draw a second axis; one axis per chart.`);
    if (Object.values(vs.series_settings || {}).some(s => s?.axis === 'right')) E.push(`${where}: a series on a right axis. One axis per chart: make two charts.`);
    if (c.display === 'combo') W.push(`${where}: combo chart. Only when both measures share a unit, on one axis.`);
    if (['bar', 'row'].includes(c.display) && (vs['graph.dimensions'] || []).length > 1 && !vs['stackable.stack_type'] && !(vs['graph.series_order'] || []).length) W.push(`${where}: grouped bars with a breakout and no fixed series order: colours follow the data order and change when a filter changes.`);
    if (c.display === 'row' && c.sql && !/order\s+by/i.test(c.sql)) W.push(`${where}: a ranking without ORDER BY. Sort largest first in SQL.`);
    if (['scalar', 'smartscalar'].includes(c.display)) {
      const field = vs['scalar.field'];
      if (field && !(vs.column_settings || {})[JSON.stringify(['name', field])]) W.push(`${where}: no number format for "${field}". Set currency, percent or decimals.`);
    }
    for (const x of colours(vs)) {
      if (!PALETTE.has(lower(x.color))) E.push(`${where}: ${x.where} uses ${x.color}, which is not a kit colour (tokens/tokens.json).`);
      else if (x.series && STATUS.has(lower(x.color)) && lower(x.color) !== lower(tokens.roles.accent)) E.push(`${where}: ${x.where} uses a status colour (${x.color}). Green, amber and red mean good, late and bad only.`);
    }
    const series = Object.values(vs.series_settings || {});
    if (c.display === 'line' && series.length > 4) W.push(`${where}: ${series.length} lines. More than 4 can't be followed; use small multiples or a table.`);
    if (series.length > 1 && series.every(s => !s?.color)) W.push(`${where}: several series without colours: Metabase assigns them by position, so they change between charts.`);
    if (!series.length && ['bar', 'row', 'line', 'area'].includes(c.display)) W.push(`${where}: no series colour. Metabase picks one; set the accent (the kit's recipes do).`);
  }
  return { errors: E, warnings: W };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const path = process.argv[2];
  if (!path) { console.error('usage: node tools/lint_design.mjs <spec.json>'); process.exit(2); }
  const spec = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  const r = lintDesign(spec);
  r.warnings.forEach(w => console.log('WARN  ' + w));
  r.errors.forEach(e => console.log('ERROR ' + e));
  console.log(`design lint: ${r.errors.length} error(s), ${r.warnings.length} warning(s)`);
  process.exitCode = r.errors.length ? 1 : 0;
}
