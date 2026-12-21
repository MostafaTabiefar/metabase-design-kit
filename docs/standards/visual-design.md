# Card design standards

Rules for one card. The recipes apply most of them; the list says what is left for you.

## Every data card

- [ ] **Title** says what is measured and compared, in under 60 characters: "Revenue by month vs monthly target", not "SUM(TOTAL) by CREATED_AT". Not a column name (lint warns).
- [ ] **Description** defines the metric: what is counted, which rows, which period, what is left out (lint error when missing). It shows under the info icon and in the Definitions card.
- [ ] **SQL returns named columns** (`AS revenue`), and the settings name those aliases. A setting that names a column the query doesn't return draws a blank card; `check` fails it.
- [ ] **Sorted on purpose** in SQL: by value for categories, by time for time.
- [ ] **Number format** on the value column: currency, percent or decimals (`format` in the recipe).
- [ ] **Colours** from the tokens only (lint error otherwise).
- [ ] **Empty period** tried (`check`'s empty case).

## KPI (`kpi`, `kpi_trend`, `progress`)

- 4 in a row (`w 6`), all built the same way. 3 or 6 also work; 5 leaves uneven widths.
- The query for `kpi_trend` returns one row per period, oldest first; the card shows the last row and compares it with the row before (or with N periods ago, or a target).
- The date column must be a real date or timestamp type. A computed date that the database returns as text gives "Group only by a time field" (SQLite does this; see `docs/metabase-limits.md`).
- For metrics where lower is better (cost, returns, delivery time), set `down_is_good`: a fall is then green.
- Say what the change is compared with in the title or description ("compared with the month before").
- Compare a running period with the same part of the earlier one, or use the last full period.

## Line chart (`trend`)

- For time. Never connect separate categories.
- At most 4 lines. Actual is solid blue. Target or plan is a dashed grey series (`target`), or a dotted goal line (`goal`). Last year is thin grey (`reference`).
- No markers, no value on every point. Leave out the running period, or say it is partial.

## Bars (`compare`, `ranked`, `composition`)

- Horizontal bars (`ranked`) for categories, sorted largest first. Show the top N; fold the rest into "Other" in SQL and put it last.
- Vertical bars (`compare`) for up to about 12 periods, or current vs previous per category.
- From zero, always. One colour for one series.
- `composition`: at most 6 parts, fixed order and colours, "Other" grey. Each bar is 100% unless `normalized: false`.
- Value labels (`graph.show_values`) on short rankings, not on long time series.

## Waterfall (`bridge`) and funnel (`funnel`)

- Bridge: rows in reading order (start, the drivers, end). Increases green, decreases red, total blue: these are status colours and say better or worse.
- Funnel: real steps that lose people, in step order.

## Table (`table`)

- Titles in words for every column (`title`), formats for every number.
- Mini bars (`bar: true`) on the column the table is sorted by.
- Status formatting (`status`) for the cells that need action, with the status colours, and the rule written in the description ("Ratings below 3 are marked").
- A `LIMIT` in SQL; paginate for more than about 10 rows.

## Headings and text

- One heading per section, phrased as the question the cards below answer.
- Text cards are Markdown. Metabase shows HTML as plain text (lint warns), so no `<div>`, colours or fonts.
- Keep notes short; definitions go in card descriptions, and the builder collects them.
