---
name: metabase-design-kit
description: Design Metabase dashboards that read well in light and dark mode. Plan the rows (KPIs, trend, breakdowns, table), pick a recipe per question (kpi, kpi_trend, progress, trend, compare, ranked, composition, bridge, funnel, table), write a design file, build it into a dashboard spec on the 24-column grid with checked colour tokens, and lint it against the design standards. Use for any request to design, restyle, review or standardize a Metabase dashboard, its colours, chart choice or layout.
---

# Metabase design kit

The repository root is three folders above this skill (it holds `AGENTS.md` and `build/build.mjs`). Run every command from that root and follow [AGENTS.md](../../../AGENTS.md): it is the single source of truth for every AI tool. This skill is the short task checklist. It needs the whole repository, so don't copy this folder on its own.

## Never

- Never type a hex colour into a card or use green, amber or red for a category: use the recipes and [tokens/tokens.json](../../../tokens/tokens.json).
- Never write to Metabase from this repository. Staging and promotion go through the sibling metabase-dashboard-workflow repository.

## Steps

1. **Understand the request.** Who decides what with this dashboard, the questions in order, the metric definitions, filters and database. Missing essentials: [templates/REQUEST.md](../../../templates/REQUEST.md), asked together.
2. **Plan the rows** with [docs/standards/dashboard-design.md](../../../docs/standards/dashboard-design.md): is it fine → how did it move → where → which rows. Pick one recipe per question with [docs/standards/visual-selection.md](../../../docs/standards/visual-selection.md).
3. **Write the design file.** Read [docs/design-system.md](../../../docs/design-system.md) and [docs/recipes.md](../../../docs/recipes.md). Every data card gets a name that says what is measured and a description that defines it. SQL returns named columns; the recipe names them.
4. **Build.** `node build/build.mjs work/<name>.design.json work/<name>.spec.json` must report 0 design-lint errors. Explain every warning or fix it.
5. **Check and stage** with the workflow repo: `lint`, `prepare`, `check --cases`, `stage`. Read [docs/metabase-limits.md](../../../docs/metabase-limits.md) when a card fails or renders blank.
6. **Look at it** in light and dark mode (the workflow's `tools/screenshot.mjs`) and go through [templates/DESIGN-CHECKLIST.md](../../../templates/DESIGN-CHECKLIST.md). Share the preview, the screenshots and every pending check, then wait for approval before promotion.
