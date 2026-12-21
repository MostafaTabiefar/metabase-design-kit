// The kit: card recipes, the row layout and the builder that turns a design file into a dashboard spec
// for metabase-dashboard-workflow. Node.js 22+, no packages.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const KIT_VERSION = 'metabase-design-kit/v1';
export const SPEC_VERSION = 'metabase-dashboard-spec/v1';
export const tokens = JSON.parse(readFileSync(resolve(ROOT, 'tokens/tokens.json'), 'utf8'));
const T = tokens, R = tokens.roles;

const col = (name) => JSON.stringify(['name', name]);
const list = (v) => v === undefined ? [] : Array.isArray(v) ? v : [v];
const need = (o, keys, recipe) => { for (const k of keys) if (o[k] === undefined || o[k] === '') throw new Error(`${recipe} "${o.key}": "${k}" is required.`); };

// A number format for one output column: { style: number|currency|percent, currency, decimals, scale, prefix, suffix }.
// In charts (chart = true) the token default for decimals is left out unless given, so compact axis ticks
// such as $1.5k are not rounded to $2k next to a $2k tick.
export function format(f = {}, chart = false) {
  const style = f.style || 'number';
  const out = { number_style: style === 'number' ? 'decimal' : style };
  if (style === 'currency') { out.currency = f.currency || 'USD'; out.currency_style = f.currency_style || 'symbol'; }
  if (f.decimals !== undefined || !chart) out.decimals = f.decimals ?? T.format.decimals[style] ?? 0;
  for (const k of ['scale', 'prefix', 'suffix', 'column_title']) if (f[k] !== undefined) out[k] = f[k];
  return out;
}
const formats = (map, chart = false) => Object.fromEntries(Object.entries(map).filter(([, f]) => f).map(([c, f]) => [col(c), format(f, chart)]));

// Shared settings of every cartesian chart: one axis, bars from zero, no axis titles that repeat the card title.
const cartesian = (o) => ({
  'graph.y_axis.auto_split': false,
  'graph.x_axis.labels_enabled': o.x_title !== undefined,
  ...(o.x_title ? { 'graph.x_axis.title_text': o.x_title } : {}),
  'graph.y_axis.labels_enabled': o.y_title !== undefined,
  ...(o.y_title ? { 'graph.y_axis.title_text': o.y_title } : {}),
  'graph.label_value_formatting': T.format.compactLabels ? 'compact' : 'auto',
});
const base = (o, display, vs, size) => ({
  key: o.key, name: o.name, description: o.description, display, sql: o.sql,
  ...(o.template_tags ? { template_tags: o.template_tags } : {}), ...(o.filters ? { filters: o.filters } : {}),
  ...(o.database !== undefined ? { database: o.database } : {}), ...(o.dashcard_settings ? { dashcard_settings: o.dashcard_settings } : {}),
  visualization_settings: vs, _size: size,
});

// ---------------------------------------------------------------------------------------------------------------
// Recipes. Each takes the card's own fields (key, name, description, sql, ...) plus the recipe options, and returns
// a spec card. Column options name the SQL's output aliases.
export const recipes = {
  // One number. Query: one row with the value column.
  kpi(o) {
    need(o, ['value'], 'kpi');
    return base(o, 'scalar', { 'scalar.field': o.value, column_settings: formats({ [o.value]: o.format || {} }) }, [6, T.grid.kpiHeight]);
  },
  // One number with its change vs the previous period. Query: rows of (date, value), one per period, oldest first.
  kpi_trend(o) {
    need(o, ['value', 'date'], 'kpi_trend');
    const comparisons = [{ id: 'previous', type: o.compare_periods_ago ? 'periodsAgo' : 'previousPeriod', ...(o.compare_periods_ago ? { value: o.compare_periods_ago } : {}) }];
    if (o.target !== undefined) comparisons.push(typeof o.target === 'number' ? { id: 'target', type: 'staticNumber', value: o.target, label: o.target_label || 'Target' }
      : { id: 'target', type: 'anotherColumn', column: o.target, label: o.target_label || 'Target' });
    return base(o, 'smartscalar', { 'scalar.field': o.value, 'scalar.comparisons': comparisons,
      'scalar.compact_primary_number': o.compact !== false, 'scalar.switch_positive_negative': !!o.down_is_good,
      // The caption names the period; hide the time of day (null = "Off" in Metabase's column settings).
      column_settings: { ...formats({ [o.value]: o.format || {} }), [col(o.date)]: { time_enabled: null, ...(o.date_style ? { date_style: o.date_style } : {}) } } }, [6, T.grid.kpiHeight]);
  },
  // Attainment against a goal. Query: one row with the value (and the goal, if it is a column).
  progress(o) {
    need(o, ['value', 'goal'], 'progress');
    return base(o, 'progress', { 'progress.value': o.value, 'progress.goal': o.goal, 'progress.color': R.accent,
      column_settings: formats({ [o.value]: o.format || {} }) }, [6, T.grid.kpiHeight]);
  },
  // Change over time. Query: x (date) and one column per series; target / reference columns optional.
  trend(o) {
    need(o, ['x', 'y'], 'trend');
    const ys = list(o.y);
    const series = {};
    ys.forEach((y, i) => { series[y] = { color: i === 0 ? R.accent : T.categorical[i], display: o.area && i === 0 ? 'area' : 'line', 'line.style': T.lines.actual, 'line.size': T.lines.size, 'line.marker_enabled': false, ...(o.titles?.[y] ? { title: o.titles[y] } : {}) }; });
    for (const ref of list(o.reference)) series[ref] = { color: R.reference, display: 'line', 'line.style': T.lines.actual, 'line.size': 'S', 'line.marker_enabled': false, ...(o.titles?.[ref] ? { title: o.titles[ref] } : {}) };
    if (o.target) series[o.target] = { color: R.reference, display: 'line', 'line.style': T.lines.target, 'line.size': T.lines.size, 'line.marker_enabled': false, title: o.titles?.[o.target] || 'Target' };
    const metrics = [...ys, ...list(o.reference), ...list(o.target)];
    return base(o, 'line', { ...cartesian(o), 'graph.dimensions': [o.x], 'graph.metrics': metrics, series_settings: series,
      ...(o.goal !== undefined ? { 'graph.show_goal': true, 'graph.goal_value': o.goal, 'graph.goal_label': o.goal_label || 'Target' } : {}),
      column_settings: formats(Object.fromEntries(metrics.map(m => [m, o.format || {}])), true) }, [12, T.grid.chartHeight]);
  },
  // Two periods side by side per category. Query: category, current, previous.
  compare(o) {
    need(o, ['x', 'current', 'previous'], 'compare');
    return base(o, 'bar', { ...cartesian(o), 'graph.dimensions': [o.x], 'graph.metrics': [o.previous, o.current],
      series_settings: { [o.current]: { color: R.accent, title: o.titles?.[o.current] || 'This period' }, [o.previous]: { color: R.reference, title: o.titles?.[o.previous] || 'Previous period' } },
      'graph.y_axis.unpin_from_zero': false, column_settings: formats({ [o.current]: o.format || {}, [o.previous]: o.format || {} }, true) }, [12, T.grid.chartHeight]);
  },
  // Who is first. Query: category, value, sorted largest first (fold the tail into "Other" in SQL).
  ranked(o) {
    need(o, ['category', 'value'], 'ranked');
    return base(o, 'row', { ...cartesian(o), 'graph.dimensions': [o.category], 'graph.metrics': [o.value],
      series_settings: { [o.value]: { color: R.accent } }, 'graph.show_values': o.show_values !== false,
      'graph.y_axis.unpin_from_zero': false, column_settings: formats({ [o.value]: o.format || {} }, true) }, [12, T.grid.chartHeight]);
  },
  // Part of a whole for each x (100% stacked by default). Query: long rows x, series, value.
  composition(o) {
    need(o, ['x', 'series', 'value', 'categories'], 'composition');
    if (o.categories.length > T.categorical.length) throw new Error(`composition "${o.key}": at most ${T.categorical.length} categories; fold the rest into "Other" in SQL.`);
    const colors = Object.fromEntries(o.categories.map((c, i) => [c, { color: c === 'Other' ? R.reference : T.categorical[i] }]));
    return base(o, 'bar', { ...cartesian(o), 'graph.dimensions': [o.x, o.series], 'graph.metrics': [o.value],
      'stackable.stack_type': o.normalized === false ? 'stacked' : 'normalized', series_settings: colors,
      'graph.series_order_dimension': o.series, 'graph.series_order': o.categories.map((c, i) => ({ key: c, name: c, color: colors[c].color, enabled: true })),
      column_settings: formats({ [o.value]: o.format || {} }, true) }, [12, T.grid.chartHeight]);
  },
  // What caused the change. Query: step, value (signed), in reading order.
  bridge(o) {
    need(o, ['step', 'value'], 'bridge');
    return base(o, 'waterfall', { ...cartesian(o), 'graph.dimensions': [o.step], 'graph.metrics': [o.value],
      'waterfall.increase_color': R.good, 'waterfall.decrease_color': R.bad, 'waterfall.total_color': R.accent,
      'waterfall.show_total': o.show_total !== false, 'graph.show_values': true,
      column_settings: formats({ [o.value]: o.format || {} }, true) }, [12, T.grid.chartHeight]);
  },
  // How many get through each step. Query: step, value, in step order.
  funnel(o) {
    need(o, ['step', 'value'], 'funnel');
    return base(o, 'funnel', { 'funnel.dimension': o.step, 'funnel.metric': o.value, 'funnel.type': 'funnel',
      column_settings: formats({ [o.value]: o.format || {} }, true) }, [12, T.grid.chartHeight]);
  },
  // Which rows exactly. columns: [{ name, title, format, bar }]; status: [{ column, operator, value, state: good|warn|bad }].
  table(o) {
    need(o, ['columns'], 'table');
    const cs = {};
    for (const c of o.columns) cs[col(c.name)] = { ...(c.format ? format(c.format) : {}), ...(c.title ? { column_title: c.title } : {}), ...(c.bar ? { show_mini_bar: true } : {}) };
    const rules = (o.status || []).map(s => ({ columns: [s.column], type: 'single', operator: s.operator, value: s.value, color: R[s.state], highlight_row: !!s.row }));
    return base(o, 'table', { 'table.columns': o.columns.map(c => ({ name: c.name, enabled: true })), column_settings: cs,
      'table.column_formatting': rules, 'table.pagination': o.pagination !== false }, [24, T.grid.tableHeight]);
  },
};
export const RECIPES = Object.keys(recipes);

// ---------------------------------------------------------------------------------------------------------------
// Build: design file -> dashboard spec. Rows are laid out left to right on the 24-column grid.
export function build(design) {
  if (design.kit !== KIT_VERSION) throw new Error(`Expected "kit": "${KIT_VERSION}".`);
  const tags = design.tags || {}, wire = design.filters || {};
  const cards = [];
  const tabs = design.tabs || null;
  const rowsByTab = tabs ? design.tabs.map(t => ({ tab: t.key, rows: t.rows })) : [{ tab: null, rows: design.rows }];
  for (const { tab, rows } of rowsByTab) {
    let y = 0;
    for (const [ri, row] of (rows || []).entries()) {
      if (row.heading !== undefined) {
        cards.push({ key: row.key || `heading_${tab ?? 'main'}_${ri}`, heading: row.heading, layout: { ...(tab ? { tab } : {}), col: 0, row: y, w: 24, h: T.grid.headingHeight } });
        y += T.grid.headingHeight; continue;
      }
      if (row.note !== undefined) {
        const h = row.h || T.grid.noteHeight;
        cards.push({ key: row.key || `note_${tab ?? 'main'}_${ri}`, text: row.note, ...(row.filters ? { filters: row.filters } : {}), layout: { ...(tab ? { tab } : {}), col: 0, row: y, w: 24, h } });
        y += h; continue;
      }
      const built = row.cards.map(c => {
        if (c.text !== undefined) return { key: c.key, text: c.text, ...(c.filters ? { filters: c.filters } : {}), _size: [c.w || 12, c.h || T.grid.noteHeight], w: c.w };
        const fn = recipes[c.recipe];
        if (!fn) throw new Error(`card "${c.key}": unknown recipe "${c.recipe}". Recipes: ${RECIPES.join(', ')}.`);
        const card = fn(autoWire(c, tags, wire));
        card.w = c.w;
        return card;
      });
      const fixed = built.reduce((s, c) => s + (c.w || 0), 0), free = built.filter(c => !c.w).length;
      const share = free ? Math.floor((24 - fixed) / free) : 0;
      let x = 0;
      const h = row.h || Math.max(...built.map(c => c._size[1]));
      built.forEach((c, i) => {
        let w = c.w || share;
        if (i === built.length - 1 && !c.w) w = 24 - x;           // the last free card takes the rest
        if (w < 1 || x + w > 24) throw new Error(`Row ${ri + 1}: the cards don't fit on 24 columns.`);
        const { _size, w: _w, ...card } = c;
        cards.push({ ...card, layout: { ...(tab ? { tab } : {}), col: x, row: y, w, h } });
        x += w;
      });
      y += h;
    }
    if (design.definitions !== false) {
      const defs = cards.filter(c => c.description && (c.layout.tab ?? null) === tab).map(c => `**${c.name}:** ${c.description}`);
      if (defs.length) {
        const h = 2 + Math.ceil(defs.length * 0.5);                 // about 26 px a line; a cut-off footer hides definitions
        cards.push({ key: `definitions_${tab ?? 'main'}`, text: `**Definitions**\n\n${defs.join('  \n')}`, layout: { ...(tab ? { tab } : {}), col: 0, row: y, w: 24, h } });
      }
    }
  }
  return {
    spec: SPEC_VERSION, name: design.name, ...(design.description ? { description: design.description } : {}),
    ...(design.database !== undefined ? { database: design.database } : {}),
    collection_id: design.collection_id ?? null, width: design.width || 'full', auto_apply_filters: design.auto_apply_filters !== false,
    ...(tabs ? { tabs: tabs.map(t => ({ key: t.key, name: t.name })) } : {}),
    parameters: design.parameters || [], cards,
  };
}

// Give a card the shared template tags its SQL uses, and map the dashboard filters to them.
function autoWire(c, tags, wire) {
  const used = [...String(c.sql || '').matchAll(/\{\{\s*([\w]+)\s*\}\}/g)].map(m => m[1]);
  const template_tags = { ...Object.fromEntries(used.filter(n => tags[n]).map(n => [n, tags[n]])), ...(c.template_tags || {}) };
  const filters = { ...Object.fromEntries(Object.entries(wire).filter(([pid, tag]) => used.includes(tag) && !(c.skip_filters || []).includes(pid))), ...(c.filters || {}) };
  return { ...c, ...(Object.keys(template_tags).length ? { template_tags } : {}), ...(Object.keys(filters).length ? { filters } : {}) };
}
