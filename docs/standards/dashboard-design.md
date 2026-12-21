# Dashboard design standards

Rules for a whole dashboard. Rules for one card are in [visual-design.md](visual-design.md), choosing the card is in [visual-selection.md](visual-selection.md), and colour is in [color-and-accessibility.md](color-and-accessibility.md).

The order follows SQLBI's *The 15 Rules to Design a Perfect Dashboard* (Daniele Perilli). The wording, the limits and the Metabase settings are this kit's. Sources are in [references.md](../references.md).

"Checked by" says what verifies the rule: **lint** = `tools/lint_design.mjs`, **kit** = the recipes and the builder already do it, **check** = `metabase-dashboard-workflow`'s `check`, **person** = somebody has to look at the preview.

## The 15 rules

| # | Rule | What it means in Metabase | Checked by |
|---|---|---|---|
| 1 | **Design for a target** | Write one sentence first: who opens this dashboard, what they decide, how often. Put it in the dashboard description. A card that doesn't help that decision goes | person |
| 2 | **Keep everything at a glance** | The first screen (about 20 grid rows at 1440 × 900) answers the main question. At most 12 data cards per tab, and 5 to 9 is better. Detail goes to another tab | lint |
| 3 | **Keep it simple** | No decorative text cards, images, emoji headings or iframes. Metabase draws one border per card; don't add more with text | person |
| 4 | **Align elements** | The 24-column grid, full width, every row filled edge to edge. Four KPIs are `w 6` each; a chart pair is 12 + 12 or 14 + 10 | kit, lint |
| 5 | **Be consistent** | The same metric has the same name, format and colour on every card and tab. Filters keep their order | kit, person |
| 6 | **Highlight the most relevant information** | The most important number is top left and is a KPI. One accent colour (blue); everything for comparison is grey | kit |
| 7 | **Be clear** | Titles say what is measured and compared, in words, not column names. Every card has a description that defines its metric | lint |
| 8 | **Start from zero** | Bars always start at zero (`graph.y_axis.unpin_from_zero` stays false). A line may start elsewhere when the change matters more than the size; then the title says so | lint, kit |
| 9 | **Shorten the numbers** | Compact labels on charts ($54.1k). Full numbers in tables and in the tooltip | kit |
| 10 | **Show the context** | No number stands alone: a KPI shows the change vs the previous period or a target, a trend has its target line | kit, person |
| 11 | **Choose the right colours** | The kit's tokens only. Green, amber and red mean good, late and bad, never a category | lint |
| 12 | **Design dashboards, not reports** | The first tab answers "are we fine, and if not, where?". Long tables go to a later section or tab | person |
| 13 | **Show variations** | Show the difference (vs target, vs previous period) instead of two bars to subtract in the head | kit, person |
| 14 | **Leave the noise off** | No axis titles that repeat the card title, no legend for one series, no value labels on every point of a line | kit |
| 15 | **Pick the right charts** | See [visual-selection.md](visual-selection.md). No gauge, no pie with more than 3 slices, no second axis | lint |

## Dashboard anatomy (24 columns)

```text
row 0   ┌ filters (Metabase draws them above the cards) ─────────────────────────────┐
row 0   ├ heading: the main question ──────────────────────────────────────────── h 1 ┤
row 1   ├ KPI (w 6) ─────┬ KPI (w 6) ─────┬ KPI (w 6) ─────┬ progress vs plan (w 6) ┤ h 3
row 4   ├ heading: how did it move, and where? ────────────────────────────────── h 1 ┤
row 5   ├ trend vs target (w 14) ─────────────────┬ ranked breakdown (w 10) ──────────┤ h 7
row 12  ├ composition (w 12) ─────────────────────┬ second breakdown (w 12) ──────────┤ h 7
row 19  ├ heading: which rows? ────────────────────────────────────────────────── h 1 ┤
row 20  ├ table (w 24) ───────────────────────────────────────────────────────── h 9 ┤
row 29  └ definitions (built from the card descriptions) ─────────────────────── h n ┘
```

Read top to bottom: **is it fine → how did it move → where → which rows**. `examples/demo.design.json` is this layout.

## Tabs are page types

| Tab | Question | Contents | Data cards |
|---|---|---|---|
| Overview | Are we fine? | KPI row, one main trend, 2 to 4 breakdowns | 5 to 9 |
| Analysis | Why? | One topic, comparisons, a bridge (waterfall) | 4 to 8 |
| Detail | Which rows? | One or two tables with status formatting | 1 to 3 |

Dashboard filters apply to every tab. A filter that makes sense on one tab only is mapped only to that tab's cards, and its name says so.

## Filters

- 2 to 4 dashboard filters. Date first, then the most used dimension.
- Every filter has a **default** that gives a useful first view (`past12months`, not "all time").
- Map every filter to every card it should filter; a card it doesn't filter says so in its description ("The category filter does not apply here"). The builder maps a filter to every card whose SQL uses its tag.
- Field filters (`{{date}}` with `type: dimension`) give Metabase's own date and value pickers. Write them bare (`WHERE {{date}}`) on a table that is not aliased.
- Leave *auto-apply filters* on unless the queries are slow; then turn it off so people set several filters before running.

## Trust

- Every card defines its metric in its description. The builder repeats all descriptions in a **Definitions** card at the bottom of each tab, because the info icon is easy to miss and does not print.
- A period that hasn't ended is compared with the same part of the earlier period, never with the full one. "Last full month" is safer than "this month".
- Blank is not zero. Check the empty period: `check` runs an empty case and warns when a card returns no rows in every case.
- Say where a number comes from when two cards could disagree (gross vs net, order date vs ship date).

## Speed is part of the design

- Every data card is one query. Fewer cards make a faster dashboard.
- A card over about 10 s needs attention: an index, a summary table, or a narrower default filter. `check` reports the time of every query for every case.
- Tables: a `LIMIT` in SQL, not 100 000 rows paged in the browser.

## Light or dark?

In Metabase each person chooses light or dark for themselves, and a series keeps one colour in both. So the kit doesn't choose a mode: every token was checked on both surfaces (`node tools/check_tokens.mjs`). Look at the preview in both modes: `tools/screenshot.mjs <id> out.png 1440 dark` in the workflow repo.

## Right-to-left dashboards (Persian, Arabic)

Metabase lays out the grid left to right, and charts keep a left-to-right time axis. Titles, headings and descriptions can be in Persian. Keep one digit style on a dashboard, and check the preview: long Persian titles wrap differently.
