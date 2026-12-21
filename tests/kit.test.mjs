// Offline tests for the kit: tokens, recipes, layout, filter wiring and the design lint.
//   node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, recipes, RECIPES, tokens, format } from '../kit/kit.mjs';
import { lintDesign } from '../tools/lint_design.mjs';
import { checkTokens, contrast } from '../tools/check_tokens.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = (p) => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));
const col = (n) => JSON.stringify(['name', n]);
const design = (rows, extra = {}) => ({ kit: 'metabase-design-kit/v1', name: 'Test', database: 'Sample Database', rows, ...extra });
const kpi = (key, extra = {}) => ({ recipe: 'kpi', key, name: `Metric ${key}`, description: 'A defined metric.', sql: 'SELECT 1 AS v', value: 'v', format: {}, ...extra });

test('the tokens pass the colour checks on both Metabase surfaces', () => {
  const r = checkTokens(tokens);
  assert.equal(r.failed, 0, r.rows.filter(x => x.level === 'FAIL').map(x => x.detail).join('\n'));
  // The only known warning: amber on white is below 3:1, so the kit always labels it.
  assert.deepEqual(r.rows.filter(x => x.level === 'WARN').map(x => x.check), ['role warn on light']);
});

test('the colour checks catch a weak palette and a status colour used as a series', () => {
  const bad = structuredClone(tokens);
  bad.categorical = ['#338ced', '#3a8fe8', tokens.roles.bad];
  const r = checkTokens(bad);
  assert.ok(r.rows.some(x => x.level === 'FAIL' && x.check === 'categorical 1-2 normal'));
  assert.ok(r.rows.some(x => x.level === 'FAIL' && x.check === 'status bad reserved'));
  assert.ok(contrast('#ffffff', '#000000') > 20);
});

test('every recipe builds a card the design lint accepts', () => {
  const cases = {
    kpi: { value: 'v' }, kpi_trend: { value: 'v', date: 'd' }, progress: { value: 'v', goal: 10 },
    trend: { x: 'd', y: 'v', target: 't' }, compare: { x: 'c', current: 'a', previous: 'b' }, ranked: { category: 'c', value: 'v' },
    composition: { x: 'd', series: 's', value: 'v', categories: ['A', 'B', 'Other'] }, bridge: { step: 's', value: 'v' },
    funnel: { step: 's', value: 'v' }, table: { columns: [{ name: 'a', title: 'A' }, { name: 'v', format: { style: 'currency' }, bar: true }], status: [{ column: 'v', operator: '<', value: 0, state: 'bad' }] },
  };
  assert.deepEqual(Object.keys(cases).sort(), [...RECIPES].sort());
  for (const [name, opts] of Object.entries(cases)) {
    const card = recipes[name]({ key: name, name: `The ${name}`, description: 'Defined.', sql: 'SELECT 1 ORDER BY 1', format: {}, ...opts });
    const { _size, ...clean } = card;
    const r = lintDesign({ width: 'full', cards: [{ ...clean, layout: { col: 0, row: 0, w: 12, h: 6 } }] });
    assert.deepEqual(r.errors, [], `${name}: ${r.errors.join('; ')}`);
    assert.deepEqual(r.warnings, [], `${name}: ${r.warnings.join('; ')}`);
  }
});

test('recipes use the role colours and one axis', () => {
  const t = recipes.trend({ key: 't', x: 'd', y: 'v', target: 'goal' }).visualization_settings;
  assert.equal(t.series_settings.v.color, tokens.roles.accent);
  assert.equal(t.series_settings.goal.color, tokens.roles.reference);
  assert.equal(t.series_settings.goal['line.style'], tokens.lines.target);
  assert.equal(t['graph.y_axis.auto_split'], false);
  const c = recipes.composition({ key: 'c', x: 'q', series: 's', value: 'n', categories: ['A', 'B', 'Other'] }).visualization_settings;
  assert.deepEqual(c['graph.series_order'].map(s => s.color), [tokens.categorical[0], tokens.categorical[1], tokens.roles.reference]);
  assert.equal(c['stackable.stack_type'], 'normalized');
  assert.throws(() => recipes.composition({ key: 'c', x: 'q', series: 's', value: 'n', categories: 'ABCDEFG'.split('') }), /at most 6/);
  assert.throws(() => recipes.ranked({ key: 'r', value: 'v' }), /"category" is required/);
});

test('number formats: tables and numbers keep the token decimals, charts leave them to Metabase', () => {
  assert.deepEqual(format({ style: 'currency' }), { number_style: 'currency', currency: 'USD', currency_style: 'symbol', decimals: 0 });
  assert.equal(format({ style: 'percent' }).decimals, 1);
  assert.equal('decimals' in format({ style: 'currency' }, true), false);
  assert.equal(format({ style: 'currency', decimals: 2 }, true).decimals, 2);
  const r = recipes.ranked({ key: 'r', category: 'c', value: 'v', format: { style: 'currency' } });
  assert.equal('decimals' in r.visualization_settings.column_settings[col('v')], false);
  const k = recipes.kpi_trend({ key: 'k', value: 'v', date: 'd', format: { style: 'currency' } }).visualization_settings;
  assert.equal(k.column_settings[col('v')].decimals, 0);
  assert.equal(k.column_settings[col('d')].time_enabled, null);
});

test('layout: free cards share the 24 columns, the last takes the rest, fixed widths are kept', () => {
  const spec = build(design([{ heading: 'Top' }, { cards: [kpi('a'), kpi('b'), kpi('c')] }, { cards: [kpi('d', { w: 14 }), kpi('e')] }]));
  const by = Object.fromEntries(spec.cards.map(c => [c.key, c.layout]));
  assert.deepEqual([by.a.col, by.a.w, by.b.col, by.b.w, by.c.col, by.c.w], [0, 8, 8, 8, 16, 8]);
  assert.deepEqual([by.d.w, by.e.col, by.e.w], [14, 14, 10]);
  assert.equal(by.heading_main_0.h, tokens.grid.headingHeight);
  assert.equal(by.a.row, tokens.grid.headingHeight);
  for (const c of spec.cards) assert.ok(c.layout.col + c.layout.w <= 24, c.key);
  assert.throws(() => build(design([{ cards: [kpi('x', { w: 20 }), kpi('y', { w: 8 })] }])), /don't fit on 24 columns/);
});

test('a definitions card lists every described card and is tall enough for them', () => {
  const spec = build(design([{ cards: [kpi('a'), kpi('b'), kpi('c'), kpi('d')] }, { cards: [kpi('e'), kpi('f')] }]));
  const defs = spec.cards.find(c => c.key === 'definitions_main');
  for (const k of 'abcdef') assert.match(defs.text, new RegExp(`\\*\\*Metric ${k}:\\*\\*`));
  assert.ok(defs.layout.h >= 2 + Math.ceil(6 * 0.5));
  assert.equal(build(design([{ cards: [kpi('a')] }], { definitions: false })).cards.some(c => c.text), false);
});

test('tabs get their own rows and definitions', () => {
  const spec = build({ kit: 'metabase-design-kit/v1', name: 'T', tabs: [{ key: 'one', name: 'One', rows: [{ cards: [kpi('a')] }] }, { key: 'two', name: 'Two', rows: [{ cards: [kpi('b')] }] }] });
  assert.deepEqual(spec.tabs, [{ key: 'one', name: 'One' }, { key: 'two', name: 'Two' }]);
  assert.equal(spec.cards.find(c => c.key === 'b').layout.tab, 'two');
  assert.equal(spec.cards.find(c => c.key === 'b').layout.row, 0);
  assert.ok(spec.cards.find(c => c.key === 'definitions_two').text.includes('Metric b'));
});

test('filters are wired only to cards whose SQL uses the tag, and skip_filters is honoured', () => {
  const tags = { date: { type: 'dimension', field: 'ORDERS.CREATED_AT', 'widget-type': 'date/all-options' } };
  const spec = build(design([{ cards: [kpi('uses', { sql: 'SELECT 1 AS v FROM ORDERS WHERE {{date}}' }), kpi('not', { sql: 'SELECT 1 AS v' }), kpi('skip', { sql: 'SELECT 1 AS v FROM ORDERS WHERE {{date}}', skip_filters: ['d'] })] }],
    { parameters: [{ id: 'd', name: 'Date', type: 'date/all-options' }], tags, filters: { d: 'date' } }));
  const by = Object.fromEntries(spec.cards.map(c => [c.key, c]));
  assert.deepEqual(by.uses.filters, { d: 'date' });
  assert.deepEqual(by.uses.template_tags, tags);
  assert.equal(by.not.filters, undefined);
  assert.equal(by.skip.filters, undefined);
  assert.deepEqual(by.skip.template_tags, tags);
});

test('the design lint catches what the standards forbid', () => {
  const card = (display, vs, extra = {}) => ({ key: 'k', name: 'Revenue by month', description: 'Defined.', display, sql: 'SELECT 1', visualization_settings: vs, layout: { col: 0, row: 0, w: 12, h: 6 }, ...extra });
  const errs = (c) => lintDesign({ width: 'full', cards: [c] }).errors.join('\n');
  const warns = (c) => lintDesign({ width: 'full', cards: [c] }).warnings.join('\n');
  assert.match(errs(card('gauge', {})), /gauge/);
  assert.match(errs(card('bar', { 'graph.y_axis.unpin_from_zero': true, series_settings: { v: { color: tokens.roles.accent } } })), /start at zero/);
  assert.match(errs(card('line', { 'graph.metrics': ['a', 'b'], series_settings: { a: { color: tokens.roles.accent }, b: { color: tokens.roles.reference } } })), /auto_split/);
  assert.match(errs(card('line', { 'graph.y_axis.auto_split': false, series_settings: { a: { color: tokens.roles.accent, axis: 'right' } } })), /right axis/);
  assert.match(errs(card('line', { series_settings: { a: { color: '#123456' } } })), /not a kit colour/);
  assert.match(errs(card('line', { series_settings: { a: { color: tokens.roles.bad } } })), /status colour/);
  assert.match(errs(card('scalar', {}, { description: undefined })), /no description/);
  assert.match(warns(card('pie', {})), /pie/);
  assert.match(warns(card('row', { series_settings: { v: { color: tokens.roles.accent } } }, { sql: 'SELECT a, b FROM t' })), /ORDER BY/);
  assert.match(warns({ key: 'n', text: '<b>hi</b>', layout: { col: 0, row: 0, w: 24, h: 2 } }), /HTML/);
  assert.match(warns(card('scalar', { 'scalar.field': 'v' }, { name: 'total_revenue' })), /looks like a column name[\s\S]*no number format/);
  assert.match(lintDesign({ cards: [] }).warnings.join(), /width/);
});

test('unknown recipes and kit versions are refused', () => {
  assert.throws(() => build(design([{ cards: [{ recipe: 'gauge', key: 'g' }] }])), /unknown recipe "gauge"/);
  assert.throws(() => build({ ...design([]), kit: 'v0' }), /Expected "kit"/);
});

test('the demo spec is up to date with its design and passes the design lint', () => {
  const spec = build(json('examples/demo.design.json'));
  assert.deepEqual(spec, json('examples/demo.spec.json'), 'run: node build/build.mjs examples/demo.design.json examples/demo.spec.json');
  const r = lintDesign(spec);
  assert.deepEqual([r.errors, r.warnings], [[], []]);
});

// Runs only when the sibling repository is checked out next to this one.
const workflow = resolve(ROOT, '../metabase-dashboard-workflow/tools/common.mjs');
test('the demo spec passes the workflow lint', { skip: !existsSync(workflow) && 'metabase-dashboard-workflow is not next to this repo' }, async () => {
  const { lint } = await import(pathToFileURL(workflow).href);
  const r = lint(json('examples/demo.spec.json'));
  assert.deepEqual(r.errors, [], r.errors.join('\n'));
});
