# Design system

Three layers, each built from the one before:

```text
tokens/tokens.json  ─►  kit/kit.mjs (recipes + layout)  ─►  design file  ─►  build/build.mjs  ─►  spec  ─►  metabase-dashboard-workflow
colours, grid, formats   one card per question            what you write      + design lint          prepare, check, stage, promote
```

## Tokens (`tokens/tokens.json`)

The only place a colour, size or format default is written. Change a token, rebuild, and every dashboard built from a design file follows.

| Group | Keys | Notes |
|---|---|---|
| `surfaces` | `light`, `lightPage`, `dark`, `darkPage` | Metabase's own card and page colours. Used only by the colour checks |
| `roles` | `accent`, `reference`, `good`, `warn`, `bad` | One job each: [color-and-accessibility.md](standards/color-and-accessibility.md) |
| `categorical` | 6 colours, in order | Assigned in this order, never cycled |
| `sequential` | 7 steps, light → dark | One hue |
| `lines` | `actual`, `target`, `projection`, `size` | Line styles by meaning |
| `grid` | `columns` (24), heights of KPI, chart, table, heading and note rows, `maxDataCardsPerTab` | Grid units |
| `format` | default `decimals` per style, `compactLabels` | Charts leave decimals to Metabase unless a card sets them |

After changing colours run `node tools/check_tokens.mjs`, then `node --test tests/*.test.mjs`.

## Design file (`*.design.json`)

A design file says **what** each card shows; the builder decides colours, settings and positions. `examples/demo.design.json` is a complete one.

```json
{
  "kit": "metabase-design-kit/v1",
  "name": "Sales overview",
  "description": "Who it is for and what it answers.",
  "database": "Sample Database",
  "collection_id": null,
  "parameters": [
    { "id": "date", "name": "Order date", "type": "date/all-options", "default": "past12months" },
    { "id": "category", "name": "Category", "type": "string/=" }
  ],
  "tags": {
    "date": { "type": "dimension", "field": "ORDERS.CREATED_AT", "widget-type": "date/all-options" },
    "category": { "type": "dimension", "field": "PRODUCTS.CATEGORY", "widget-type": "string/=" }
  },
  "filters": { "date": "date", "category": "category" },
  "rows": [
    { "heading": "Are we on track?" },
    { "cards": [ { "recipe": "kpi_trend", "key": "revenue", "name": "...", "description": "...", "sql": "...", "date": "month", "value": "revenue" } ] }
  ]
}
```

| Key | Meaning |
|---|---|
| `kit` | Always `metabase-design-kit/v1` |
| `name`, `description` | Dashboard title and the one-sentence purpose |
| `database` | Database name or id, used by every card that doesn't set its own |
| `collection_id` | Where the dashboard goes after promotion (`null` = root collection) |
| `width` | `full` (default) or `fixed` |
| `auto_apply_filters` | Default `true` |
| `parameters` | Dashboard filters, as in the workflow's spec (`docs/spec.md` there) |
| `tags` | Shared template tags. A card gets the tags its SQL uses (`{{date}}`) |
| `filters` | Filter id → tag name. Each filter is mapped to every card whose SQL uses that tag |
| `rows` | The layout, top to bottom (see below). Or `tabs` instead |
| `tabs` | `[{ "key", "name", "rows": [...] }]`, one entry per tab |
| `definitions` | `false` to leave out the automatic Definitions card |

### Rows

| Row | Result |
|---|---|
| `{ "heading": "Text" }` | A full-width heading, 1 unit tall |
| `{ "note": "Markdown", "h": 2 }` | A full-width text card |
| `{ "cards": [ ... ], "h": 7 }` | Cards left to right. Height: the tallest recipe default, or `h` |

Inside a row, a card with `w` keeps that width; the others share what is left, and the last one takes the remainder, so every row ends at column 24. A row that needs more than 24 columns is an error. A card in a row can also be `{ "text": "Markdown", "w": 8 }`.

### Cards

Every card has `recipe`, `key` (unique, stable: the workflow uses it to match cards between versions), `name`, `description` and `sql`, plus the recipe's own options ([recipes.md](recipes.md)). Optional on any card:

| Key | Meaning |
|---|---|
| `w` | Width in grid columns |
| `database` | This card's database, when it differs |
| `template_tags` | Tags for this card only, added to the shared ones |
| `filters` | Extra filter → tag mappings for this card |
| `skip_filters` | Filter ids not to map, although the SQL uses the tag |
| `dashcard_settings` | Raw Metabase dashcard settings, merged as they are |

## Build

```bash
node build/build.mjs examples/demo.design.json examples/demo.spec.json
```

The builder writes the spec and runs the design lint. The spec then goes through the workflow repo: `lint`, `prepare`, `check --cases`, `stage`, and `promote --approved` after review. A spec written by hand or exported from a live dashboard can be checked against the standards with `node tools/lint_design.mjs <spec.json>`.
