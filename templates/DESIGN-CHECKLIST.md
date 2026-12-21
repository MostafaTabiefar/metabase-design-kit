# Design checklist

Go through this on the preview, in light **and** dark mode, before asking for approval. Write the result next to each line: ✓, ✗ with what to fix, or "n/a".

## The whole dashboard

- [ ] The description says who it is for and what it answers.
- [ ] The first screen answers the main question without scrolling.
- [ ] Sections read: is it fine → how did it move → where → which rows. Each starts with a heading that asks its question.
- [ ] Every row ends at the right edge; nothing overlaps; card heights in a row match.
- [ ] 12 data cards or fewer per tab.
- [ ] Filters have names in words, sensible defaults, and each filters every card it should. Cards it doesn't filter say so.
- [ ] The Definitions card is complete and not cut off.

## Each card

- [ ] The title says what is measured and compared; no column names or abbreviations.
- [ ] Numbers have a format (currency, percent, decimals); chart labels are short and not repeated on the axis.
- [ ] Every KPI has context: change vs a period or a target, with what it is compared to.
- [ ] Bars start at zero; categories are sorted by value; time runs left to right.
- [ ] One blue accent per card; comparison is grey; green and red only mean better and worse.
- [ ] Legends appear only with two or more series, and series keep their colour after filtering.
- [ ] The card still makes sense for the empty period and for one narrow filter value.

## Light and dark

- [ ] Every line, bar and label is readable on the dark card.
- [ ] Amber (`warn`) always has a label or a value next to it.
- [ ] Nothing depends on colour alone (look at it in greyscale once).

## Evidence for the reviewer

- [ ] Design lint: 0 errors (warnings explained).
- [ ] Workflow `check`: passed for this candidate hash, with the cases listed.
- [ ] Screenshots in light and dark mode attached; anything not checked is listed as pending.
