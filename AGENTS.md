# AGENTS.md: Metabase design kit

These are instructions for any AI coding assistant or chat model working with this repository: Claude Code, OpenAI Codex / ChatGPT, Gemini CLI, Cursor, GitHub Copilot and others. Tool-specific files (`CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/`) only point here, and both skill copies (`.claude/skills/`, `.agents/skills/`) follow this file. Keep every rule in this file and in `docs/`.

## What this repository is

A **design system for Metabase dashboards**: colour tokens checked for light and dark mode, design standards, one "recipe" per kind of question, and a builder that lays cards out on Metabase's 24-column grid:

```
request ─► design file (rows of recipes) ─► build/build.mjs ─► spec + design lint ─► metabase-dashboard-workflow: lint, prepare, check, stage, promote
```

A **design file** (`*.design.json`) says what each card shows; the builder sets the display, colours, formats, filter wiring and positions, and writes a **spec**. The spec goes to Metabase only through the sibling **metabase-dashboard-workflow** repository, which checks every query and stages a preview before anything goes live. This repository never talks to Metabase.

## File map

| Path | Read it when |
|---|---|
| `docs/design-system.md` | **Always, before writing a design file.** Tokens, the design file format, rows and layout |
| `docs/recipes.md` | Choosing and filling a recipe: options and the query each one expects |
| `docs/standards/dashboard-design.md` | Planning a dashboard: the 15 rules, anatomy, tabs, filters |
| `docs/standards/visual-selection.md` | Choosing the card for a question |
| `docs/standards/visual-design.md` | Per-card rules: titles, descriptions, formats, sorting |
| `docs/standards/color-and-accessibility.md` | Colour jobs, light and dark, the accessibility checklist |
| `docs/metabase-limits.md` | Something renders blank or wrong, or you want HTML, a theme or a custom chart |
| `tokens/tokens.json` | The only place colours, sizes and format defaults are written |
| `kit/kit.mjs` | The recipes and the layout builder |
| `templates/REQUEST.md` | The request is missing essentials |
| `templates/DESIGN-CHECKLIST.md` | Reviewing a preview before approval |
| `examples/demo.design.json` | A complete design on Metabase's Sample Database |

## Commands

```bash
node build/build.mjs <name>.design.json [<name>.spec.json]   # design -> spec, then the design lint
node tools/lint_design.mjs <spec.json>                       # check any spec against the standards (exit 1 on ERROR)
node tools/check_tokens.mjs [--all]                          # colour checks on both Metabase surfaces
node --test tests/*.test.mjs                                 # after changing kit, tokens or tools
node tools/build_ai_bundle.mjs                               # after changing AGENTS.md, docs/ or templates/
```

Then, from the workflow repository (`../metabase-dashboard-workflow`): `lint`, `prepare`, `check --cases`, `stage`, and `promote --approved` after the user approves. Node.js 22+, no packages. If you cannot run commands, give the user the design file, the commands and the expected result, and mark every check as **pending**.

## Choose the task

- **New dashboard:** fill the gaps with `templates/REQUEST.md` (audience, the decision it supports, metric definitions, filters, database). Get the schema with the workflow repo's `schema` command. Plan the rows top to bottom (is it fine → how did it move → where → which rows), pick one recipe per question, write `work/<name>.design.json`, build, then hand the spec to the workflow.
- **Restyle an existing dashboard:** export it with the workflow (`export <id>`), run `node tools/lint_design.mjs work/base.spec.json`, and fix what it reports in the spec (keep `card_id`, `dashcard_id` and tab ids). Or rebuild it as a design file with the same card keys.
- **Review a design or a preview:** run the design lint, then go through `templates/DESIGN-CHECKLIST.md` on the screenshots in light and dark mode.
- **Change the kit:** edit tokens, recipes or lint rules, run `check_tokens` and the tests, rebuild the demo (`node build/build.mjs examples/demo.design.json examples/demo.spec.json`) and look at it in Metabase in both modes.

## Rules

1. **Use the recipes and tokens.** Never type a hex colour into a card; never use green, amber or red for a category. A colour the tokens don't have is a lint error.
2. **Every data card has a `name` that says what is measured and a `description` that defines it.** Use the user's definitions; if there are none, ask, and write down the one you used.
3. **Fill the 24-column grid.** Rows end at column 24; four KPIs are `w 6`. Keep a tab to 12 data cards or fewer (5 to 9 is better).
4. **One axis per chart, bars from zero, no gauge.** Two measures with different units are two cards.
5. **Settings name the SQL's output aliases.** `AS revenue` in the SQL, `"value": "revenue"` in the recipe. Sort in SQL.
6. **Filters:** shared tags in `tags`, mapping in `filters`. Field filters are written bare (`WHERE {{date}}`) on a table that is **not aliased**. A card a filter doesn't apply to says so in its description.
7. **Design lint must report 0 errors** before the spec goes to the workflow. Warnings need a reason, written in the request or the handoff.
8. **Look at the preview in light and dark mode** before asking for approval (`tools/screenshot.mjs` in the workflow repo). Report design lint, query checks and visual inspection separately: pending is not passed.
9. **Never write to Metabase from this repository.** Staging and promotion go through metabase-dashboard-workflow and its approval rules.
10. **Examples and screenshots that get shared use the Sample Database or synthetic data.** Real designs, SQL and screenshots stay in `work/` (git-ignored).
11. **Work in the user's language.** Ask only for what blocks the next step, and ask for missing essentials together.

## Mistakes to avoid

- A `kpi_trend` whose date column is computed as text: "Group only by a time field". Return a real date or timestamp (`date_trunc` on a warehouse; see `docs/metabase-limits.md` for SQLite).
- `composition` with more than 6 parts, or parts that change order between filters: fold the tail into "Other" and list `categories` in a fixed order.
- HTML in a note or text card: Metabase shows the tags as text. Use Markdown.
- A row whose fixed widths add up to more than 24: the builder refuses it.
- Editing `examples/demo.spec.json` by hand: edit the design file and build again (a test compares them).
- Changing a token without running `node tools/check_tokens.mjs`: a colour can pass on white and fail on the dark card.

## When you are done

- [ ] The design built with 0 design-lint errors, and every warning has a reason.
- [ ] The spec passed the workflow's `lint` and `check` with at least two cases when there are filters.
- [ ] The preview was looked at in light and dark mode, and `templates/DESIGN-CHECKLIST.md` was gone through.
- [ ] No real data, SQL or screenshots left `work/`.
- [ ] If you changed the kit: `check_tokens`, the tests and the demo rebuild pass. If you changed `AGENTS.md`, `docs/` or `templates/`, you re-ran `node tools/build_ai_bundle.mjs`.
