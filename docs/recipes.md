# Recipes

One recipe per question. Each turns a card's options into a Metabase display with the kit's colours and settings. Column options name the **output aliases of the SQL** (`AS revenue`), never field ids.

Every card also takes `key`, `name`, `description`, `sql` and the common options in [design-system.md](design-system.md#cards). `format` is `{ "style": "number" | "currency" | "percent", "currency": "USD", "decimals": 0, "scale", "prefix", "suffix" }`.

| Recipe | Display | Default size (w × h) | Query returns |
|---|---|---|---|
| `kpi` | `scalar` | 6 × 3 | one row: the value |
| `kpi_trend` | `smartscalar` | 6 × 3 | one row per period, oldest first: date, value |
| `progress` | `progress` | 6 × 3 | one row: the value |
| `trend` | `line` | 12 × 7 | x (date), one column per series |
| `compare` | `bar` | 12 × 7 | x, current, previous |
| `ranked` | `row` | 12 × 7 | category, value, largest first |
| `composition` | `bar`, 100% stacked | 12 × 7 | long rows: x, series, value |
| `bridge` | `waterfall` | 12 × 7 | step, signed value, in reading order |
| `funnel` | `funnel` | 12 × 7 | step, value, in step order |
| `table` | `table` | 24 × 9 | the columns you list |

## `kpi`: what is the number?

| Option | Required | Meaning |
|---|---|---|
| `value` | yes | The value column |
| `format` | | Number format |

## `kpi_trend`: is it better or worse than before?

| Option | Required | Meaning |
|---|---|---|
| `value`, `date` | yes | Value and period columns. `date` must be a date or timestamp type |
| `compare_periods_ago` | | Compare with N periods ago instead of the previous one (12 for the same month last year) |
| `target`, `target_label` | | A second comparison: a number, or the name of a target column |
| `down_is_good` | | `true` for cost, returns, delays: a fall is green |
| `compact` | | `false` to show the full number |
| `date_style` | | Metabase date style for the caption, e.g. `"MMMM D, YYYY"`. The time of day is always hidden |
| `format` | | Number format |

## `progress`: are we on target?

| Option | Required | Meaning |
|---|---|---|
| `value` | yes | The value column |
| `goal` | yes | The goal, a number |
| `format` | | Number format |

## `trend`: how did it change over time?

| Option | Required | Meaning |
|---|---|---|
| `x`, `y` | yes | Date column; one series column or a list (the first is blue, the others take categorical colours 2, 3, …) |
| `reference` | | Column(s) drawn thin and grey: last year, a benchmark |
| `target` | | A target column, drawn as a dashed grey line |
| `goal`, `goal_label` | | A constant target, drawn as Metabase's dotted goal line |
| `area` | | `true` to fill the first series |
| `titles` | | Legend titles by column: `{ "revenue": "Revenue" }` |
| `x_title`, `y_title` | | Axis titles; off by default because the card title says it |
| `format` | | Number format for every series |

## `compare`: this period vs the last

| Option | Required | Meaning |
|---|---|---|
| `x`, `current`, `previous` | yes | Category or period; the two value columns. Current is blue, previous grey |
| `titles` | | Legend titles (default "This period", "Previous period") |
| `format` | | Number format |

## `ranked`: who is first?

| Option | Required | Meaning |
|---|---|---|
| `category`, `value` | yes | Sort largest first in SQL; fold the tail into "Other" |
| `show_values` | | `false` to hide the value labels |
| `format` | | Number format |

## `composition`: what is it made of?

| Option | Required | Meaning |
|---|---|---|
| `x`, `series`, `value` | yes | Long rows: one per x and part |
| `categories` | yes | The parts, in the order to stack them; at most 6. A part called `Other` is grey |
| `normalized` | | `false` for stacked totals instead of 100% |
| `format` | | Number format |

## `bridge`: what caused the change?

| Option | Required | Meaning |
|---|---|---|
| `step`, `value` | yes | Steps in reading order; increases green, decreases red, total blue |
| `show_total` | | `false` to leave out the total bar |
| `format` | | Number format |

## `funnel`: how many get through each step?

| Option | Required | Meaning |
|---|---|---|
| `step`, `value` | yes | Steps in order |
| `format` | | Number format |

## `table`: which rows exactly?

| Option | Required | Meaning |
|---|---|---|
| `columns` | yes | `[{ "name", "title", "format", "bar": true }]`, in display order. Columns not listed are hidden |
| `status` | | `[{ "column", "operator", "value", "state": "good" \| "warn" \| "bad", "row": true }]`: cell (or row) colour rules. Operators are Metabase's: `<`, `>`, `<=`, `>=`, `=`, `!=` |
| `pagination` | | `false` to scroll instead of paging |

## Not covered by a recipe

Scatter, map, pivot table, link and iframe cards: write them in the spec by hand (see the workflow's `docs/spec.md`), then run `node tools/lint_design.mjs` on the spec to check the colours and the rules.
