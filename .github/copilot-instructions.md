# Copilot instructions

Before making any change, read `AGENTS.md` at the repository root and follow it. It is the single source of truth for every AI tool in this repository.

The essentials, in case you can only see this file:
- Write a design file with the recipes (`docs/recipes.md`), build it with `node build/build.mjs`, and keep the design lint at 0 errors. Colours come only from `tokens/tokens.json`.
- Test with `node --test tests/*.test.mjs` and `node tools/check_tokens.mjs` after changing the kit or tokens.
- This repository never writes to Metabase: the spec goes through the metabase-dashboard-workflow repository. Use the Sample Database or synthetic data in `examples/`.
