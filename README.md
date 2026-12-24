<div align="center">

# Metabase Design Kit

**A design system for Metabase dashboards: colour tokens checked for light and dark mode and colour blindness, design standards, one recipe per kind of question, a 24-column layout builder and a design lint. Write what each card shows; the kit sets the chart, colours, formats, filters and positions.**

[![Metabase](https://img.shields.io/badge/Metabase-66%2B%2C%20open%20source-509EE3?logo=metabase&logoColor=white)](docs/metabase-limits.md)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B%2C%20no%20dependencies-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Colours](https://img.shields.io/badge/colours-WCAG%20%C2%B7%20CVD%20checked%2C%20light%20%2B%20dark-338CED)](docs/standards/color-and-accessibility.md)
[![AGENTS.md](https://img.shields.io/badge/AGENTS.md-Claude%20%C2%B7%20Codex%20%C2%B7%20Gemini%20%C2%B7%20Cursor%20%C2%B7%20Copilot-6E56CF)](AGENTS.md)
[![Tests](https://img.shields.io/badge/tests-18%20passing-2EA44F)](tests/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**English** · [فارسی](README.fa.md)

<img src="assets/screenshots/demo-light.png" alt="The kit's demo dashboard on Metabase's Sample Database in light mode: section headings, four KPIs (revenue and orders with change vs last month, average order value, revenue vs plan), revenue by month against a target line, revenue by category, a 100% stacked bar of orders by customer source, top vendors, a product table with mini bars and red status cells, and a definitions card" width="900">

</div>

---

## Why a design kit for Metabase?

Metabase makes a chart in seconds, and a dashboard of thirty seconds-each charts shows it: a different blue on every card, red used for "Category 3", a second y-axis, a gauge, half the grid empty, no word on what "revenue" means. The open-source edition has no instance theme, so every colour has to be set card by card, and it has to work in **both** light and dark mode because each person picks their own.

This kit turns the rules into code. You (or an AI model) write a **design file**: rows of cards, each with its SQL and a recipe such as `kpi_trend` or `ranked`. The builder produces a dashboard spec with the right display, colours, formats, filter wiring and positions, and the lint stops what the standards forbid. The spec goes live through the sibling [metabase-dashboard-workflow](../../../metabase-dashboard-workflow), which checks every query and stages a preview for approval.

```
design file ─► build/build.mjs ─► spec + design lint ─► workflow: lint ─► check ─► stage [PREVIEW] ─► promote --approved
```

<img src="assets/screenshots/demo-dark.png" alt="The same dashboard in Metabase's dark mode, with the same colours, all readable on the dark cards" width="900">

*The same dashboard in dark mode. Metabase keeps one colour per series, so every token was checked on both card surfaces.*

## Features

| | Feature | Description |
|---|---|---|
| 🎨 | **Checked colour tokens** | One accent, a reference grey, good / warn / bad, 6 categorical colours and a sequential ramp. Checked on white and dark navy for contrast and for protanopia, deuteranopia and tritanopia (`tools/check_tokens.mjs`) |
| 🧩 | **10 recipes** | `kpi`, `kpi_trend`, `progress`, `trend`, `compare`, `ranked`, `composition`, `bridge`, `funnel`, `table`: one per question, with the kit's settings ([docs/recipes.md](docs/recipes.md)) |
| 📐 | **24-column layout** | Rows of cards fill the grid edge to edge; headings, notes and tabs; an automatic Definitions card from the card descriptions |
| 🔗 | **Filter wiring** | Shared template tags and filters, mapped to every card whose SQL uses them |
| 🧹 | **Design lint** | Errors for gauges, second axes, bars not from zero, colours outside the tokens, status colours as series, cards without a definition; warnings for pies, stacked areas, HTML in text, unsorted rankings and more |
| 📏 | **Standards** | SQLBI's 15 rules mapped to Metabase, chart selection, card rules, colour and accessibility ([docs/standards/](docs/standards/)) |
| ⚠️ | **Metabase limits** | What the open-source edition can't do (themes, custom charts, HTML), and how the kit works around it ([docs/metabase-limits.md](docs/metabase-limits.md)) |
| 🤖 | **Any AI tool** | One `AGENTS.md` for Claude Code, Codex, Gemini CLI, Cursor and Copilot, a skill, and single-file bundles for chat apps |

## Quick start

```bash
cd metabase-design-kit                         # after cloning
node build/build.mjs examples/demo.design.json examples/demo.spec.json
node tools/check_tokens.mjs
node --test tests/*.test.mjs
```

Node.js 22+, no packages. To put the demo on a Metabase (it uses the **Sample Database** that ships with every instance), use the workflow repository next to this one:

```bash
cd ../metabase-dashboard-workflow
node tools/workflow.mjs prepare ../metabase-design-kit/examples/demo.spec.json "Design kit demo"
node tools/workflow.mjs check --cases ../metabase-design-kit/examples/demo.cases.json
node tools/workflow.mjs stage
```

A prompt for Claude Code or Codex with both repositories open:

```text
Design a Metabase dashboard for the sales team on the "Sample Database" with the design kit: revenue and
orders vs last month, average order value and revenue vs a $250k plan as KPIs, revenue by month against
a $20k target, revenue by category and top vendors, and a product table. Order date and category filters.
Build it, check it with the workflow, stage a preview and send me screenshots in light and dark mode.
```

## A design file

```json
{
  "kit": "metabase-design-kit/v1",
  "name": "Sales overview",
  "database": "Sample Database",
  "parameters": [{ "id": "date", "name": "Order date", "type": "date/all-options", "default": "past12months" }],
  "tags": { "date": { "type": "dimension", "field": "ORDERS.CREATED_AT", "widget-type": "date/all-options" } },
  "filters": { "date": "date" },
  "rows": [
    { "heading": "Who sells the most?" },
    { "cards": [
      { "recipe": "ranked", "key": "revenue_by_category", "name": "Revenue by category",
        "description": "Sum of order totals per product category, largest first.",
        "sql": "SELECT PRODUCTS.CATEGORY AS category, SUM(ORDERS.TOTAL) AS revenue FROM ORDERS JOIN PRODUCTS ON PRODUCTS.ID = ORDERS.PRODUCT_ID WHERE {{date}} GROUP BY 1 ORDER BY 2 DESC",
        "category": "category", "value": "revenue", "format": { "style": "currency", "currency": "USD" } }
    ] }
  ]
}
```

Every key: [docs/design-system.md](docs/design-system.md). The full demo: [examples/demo.design.json](examples/demo.design.json).

## Tools

| File | Purpose |
|---|---|
| [`kit/kit.mjs`](kit/kit.mjs) | Tokens, recipes, layout builder, filter wiring |
| [`build/build.mjs`](build/build.mjs) | Design file → spec, then the design lint |
| [`tools/lint_design.mjs`](tools/lint_design.mjs) | Checks any spec (built, hand-written or exported from a live dashboard) against the standards |
| [`tools/check_tokens.mjs`](tools/check_tokens.mjs) | Contrast and colour-blindness checks of the tokens on both Metabase surfaces |
| [`tools/build_ai_bundle.mjs`](tools/build_ai_bundle.mjs) | Packs the instructions into `ai/context-lite.md` and `ai/context-full.md` |

## FAQ

### Why not a Metabase theme?

Instance-wide appearance and chart colours are a paid feature, and custom visualizations too. The kit uses only what the open-source edition has: colours set on each series, built-in displays, Markdown text. It works on paid editions as well.

### Can I restyle a dashboard that already exists?

Yes. Export it with the workflow (`export <id>`), run `node tools/lint_design.mjs work/base.spec.json`, and fix what it reports in the spec, or rebuild it as a design file with the same card keys so the workflow updates it in place.

### Can I change the colours?

Change `tokens/tokens.json`, run `node tools/check_tokens.mjs` (it fails on colours that can't be told apart or don't show on the dark card), then the tests, and rebuild.

### Does it work in Persian?

Titles, headings and descriptions can be in Persian. Metabase lays out the grid and the time axis left to right; see the RTL note in [dashboard-design.md](docs/standards/dashboard-design.md).

## Repository structure

```
metabase-design-kit/
├── AGENTS.md                        # instructions for every AI tool (single source of truth)
├── CLAUDE.md  GEMINI.md             # pointers to AGENTS.md
├── .claude/  .agents/               # skills
├── .cursor/rules/  .github/         # Cursor and Copilot pointers
├── ai/                              # generated single-file context for chat apps
├── tokens/tokens.json               # colours, grid, formats
├── kit/kit.mjs                      # recipes and layout builder
├── build/build.mjs                  # design file -> spec
├── tools/                           # design lint, token checks, bundle builder
├── docs/                            # design system, recipes, standards, Metabase limits, references
├── templates/                       # request and design checklist
├── examples/                        # demo design, spec and cases on the Sample Database
├── assets/screenshots/              # the demo in light and dark mode
└── tests/                           # offline tests
```

## Contributing

Ideas, bug reports and improvements are welcome. Run `node tools/check_tokens.mjs` and `node --test tests/*.test.mjs` before sending a change.

## Install the agent skill

```bash
npx skills add MostafaTabiefar/metabase-design-kit
```

This adds the skill to Claude Code, Codex, Cursor, Gemini CLI or another agent through the open [skills CLI](https://skills.sh). The skill uses this repository's tools and docs, so also clone the repository (`git clone https://github.com/MostafaTabiefar/metabase-design-kit`) and open your agent in that folder.

## License

Released under the [MIT License](LICENSE). The standards are written in our own words; sources are in [docs/references.md](docs/references.md).
