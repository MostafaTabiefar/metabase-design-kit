# Colour and accessibility standards

## A colour has one job

| Job | Token | Colour | Rule |
|---|---|---|---|
| The metric the card is about | `roles.accent` | `#338ced` | Blue. Actual values, the current period, the one bar you point at |
| Reference: target, plan, previous period, "Other" | `roles.reference` | `#868e9c` | Grey. Dashed when it is a target line |
| Status: good | `roles.good` | `#0aac23` | Only for better. With a sign or a word |
| Status: late, at risk | `roles.warn` | `#e8a100` | Below 3:1 on white: always with a label |
| Status: bad | `roles.bad` | `#dc3c3d` | Only for worse. With a sign or a word |
| Categories | `categorical` 1 to 6, in this order | `#338ced #e76624 #00a888 #c28300 #e24d8b #907eee` | Only when the reader must tell groups apart |
| Size (heat, intensity) | `sequential` | `#cce3fd` → `#0f4a96` | One hue, light to dark |

- Green and red never stand for a category (lint error).
- The same thing keeps its colour on every card and after filtering. Metabase gives out colours by position when a card has none, so the recipes always set them, and `composition` fixes the order of its parts.
- More than 6 categories: show the top ones and "Other". Don't add colours.
- Text never takes a series colour. Metabase's own text colours are fine in both modes.

## One colour for light and dark

Metabase stores one colour per series, and each person picks light or dark mode. So every token must work on **both** card surfaces: white `#ffffff` and dark navy `#0c1c27`. `node tools/check_tokens.mjs` checks:

| Check | Limit | Result |
|---|---|---|
| Neighbouring category colours, normal vision | OKLab distance ≥ 15 | all pass |
| Neighbouring category colours, protanopia, deuteranopia, tritanopia | ≥ 8 (6 to 8 only with labels) | all pass |
| Category and role colours against each surface | 3:1 (WCAG 2.2, 1.4.11) | all pass except `warn` on white (2.2:1), which is always labelled |
| Sequential ramp | lightness falls step by step | pass |
| Status colours | not used as a series colour | pass |

The order was tested for **neighbours**, as in stacked bars and legends. In a scatter chart or a map any two colours can meet, so use only the first three there.

## Accessibility checklist

Per dashboard:

- [ ] Nothing depends on colour alone: status cells have a rule in the description, KPI changes have an arrow and a sign.
- [ ] Titles have no jargon or unexplained abbreviations.
- [ ] Lines that can be confused differ in style too (solid actual, dashed target).
- [ ] Filters have names in words and sensible defaults.
- [ ] Nothing important is only in a tooltip: tooltips don't exist in a PDF export, on a wall screen or for many keyboard users.
- [ ] Looked at once in light mode, once in dark mode, and once in greyscale.
- [ ] Every number a reader needs exactly is also in a table (charts round compact labels).
