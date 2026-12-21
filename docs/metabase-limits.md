# What Metabase allows, and how the kit works around it

Tested on Metabase 66 (open-source edition) with the Sample Database. Paid editions add some of what is missing here; the kit does not depend on them.

| Limit | What happens | What the kit does |
|---|---|---|
| **No custom visualizations** in the open-source edition | Only the built-in displays | Recipes use built-in displays only |
| **No instance theme or chart palette** in the open-source edition (appearance settings are a paid feature) | Metabase gives series its own colours by position | Every recipe sets each series colour explicitly from the tokens |
| **One colour per series for light and dark mode** | Light or dark is each person's choice; the stored colour is used in both | Every token is checked on both card surfaces (`tools/check_tokens.mjs`) |
| **HTML in text cards is shown as text** | `<b>` appears literally | Text is Markdown (tables work); lint warns on HTML |
| **Iframe cards** load only hosts the admin allowed; `srcdoc` and `data:` pages fail with "There was a problem rendering this content" | No inline HTML widgets | Not used; lint warns |
| **Smart number needs a real time column** | A date computed as text gives "Group only by a time field…" | `kpi_trend` documents it; `check` fails it before staging |
| **SQLite returns computed dates as text** (`date(x, 'start of month')`, `MIN(x)`, `CAST`) | Only a column read as it is keeps its timestamp type | The demo takes the month's first order time (`SELECT ORDERS.CREATED_AT … GROUP BY date(…)`). Real warehouses return dates from `date_trunc`, so this is a Sample Database quirk |
| **Saved result metadata does not change the query's types** | A card saved with `base_type: type/Date` still runs as text | Not used |
| **Goal line style** is fixed (dotted, grey) | It can't be dashed | Constant targets use `goal`; a target that changes per period is a `target` series, dashed |
| **24-column grid**, row height fixed | A 12-column layout fills only half the width | The builder always fills 24 columns |
| **Compact labels with fixed decimals** round ticks ($1.5k → $2k beside a $2k tick) | Duplicate axis labels | Charts leave decimals to Metabase unless a card sets them |
| **Field filters on aliased tables fail** | `FROM orders o … WHERE {{date}}` → "no such column" | Write the table name; the workflow's lint catches it |

Some of these may change in later Metabase versions. Before relying on a fix, test it on a preview with the workflow (`stage`, then `tools/screenshot.mjs` in light and dark).
