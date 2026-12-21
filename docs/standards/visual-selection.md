# Choosing the card

Start from the question, not from the list of chart types. "Recipe" is the kit's builder (`docs/recipes.md`); "display" is what Metabase stores.

The question groups follow SQLBI and OKVIZ's *The Visuals Reference for Microsoft Power BI* (2018), mapped to what Metabase draws. The choices and notes are this kit's.

| The question | Use (recipe → display) | Acceptable | Avoid in this role |
|---|---|---|---|
| **What is the number?** | `kpi` → `scalar` | – | Gauge, a table with one cell |
| **Is it better or worse than before?** | `kpi_trend` → `smartscalar` (vs previous period, or a target) | `kpi` plus a `trend` | A number without context |
| **Are we on target?** | `progress` → `progress` | `kpi_trend` with a target comparison | Gauge |
| **How did it change over time?** | `trend` → `line` | Bars for 12 periods or fewer (`compare`) | Area, stacked area, combo with two axes |
| **How does this period compare with the last?** | `compare` → `bar` (current blue, previous grey) | `kpi_trend` | Two lines on two axes |
| **Who is first?** (ranking) | `ranked` → `row`, sorted largest first | `table` | Pie, unsorted bars |
| **What is it made of?** (part to whole) | `ranked` with % or `composition` → 100% stacked `bar` | Pie with 3 slices or fewer | Pie with many slices, stacked area, treemap |
| **What caused the change?** | `bridge` → `waterfall` | – | Stacked bars |
| **How many get through each step?** | `funnel` → `funnel` | `ranked` with the conversion rate | Pie |
| **Which rows exactly?** | `table` → `table`, with mini bars and status colours | Pivot table, for exploring | A chart with 50 labels |
| **Are two measures related?** | `scatter` (no recipe; write the card by hand) | Two `trend` cards | Two units on two axes |
| **Where is it?** | `map` (no recipe) | `ranked` by region | A map used for ranking |

## Charts to question

The linter reports the ones marked ● (E = error, W = warning).

| Chart | Why | Instead |
|---|---|---|
| Gauge ● E | Much space, one number, no history | `progress`, or `kpi_trend` with a target |
| Second y-axis ● E | Invents a relation between two scales | Two charts |
| Bars not from zero ● E | Bar length is the value | Start at zero |
| Pie, donut ● W | Angles are hard to compare | `ranked` |
| Stacked area ● W | Only the lowest band has a straight base | Lines, or 100% stacked bars |
| Combo ● W | Usually two units on one picture | Two charts |
| More than 4 lines ● W | Nobody can follow them | Highlight one, grey the rest; or a table |
| Unsorted ranking ● W | The reader sorts in their head | `ORDER BY value DESC` |
| Line over separate categories | Suggests a trend that isn't there | `ranked` |
| Columns for many time periods | Hides the trend | `trend` |
| Waterfall for parts of a whole | Reads as a change | `ranked` |
| Funnel for categories | A funnel means steps that lose people | `ranked` |

## Metabase cards that are not charts

| Card | Use it for | Kit |
|---|---|---|
| Heading | Section titles that ask the question the cards below answer | `{ "heading": "Are we on track?" }` row |
| Text | Notes and definitions, in Markdown | `{ "note": "..." }` row; Definitions card is automatic |
| Link | A link to another dashboard or question | Write it by hand in the spec |
| Iframe | Embedding another page | Avoid: only hosts on the admin's allow list load, and `srcdoc` / `data:` pages fail |
