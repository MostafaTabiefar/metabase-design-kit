# References

| Source | Used for |
|---|---|
| SQLBI, Daniele Perilli: [The 15 Rules to Design a Perfect Dashboard](https://sql.bi/dashboard) and the *Dashboard Design Checklist* | The order and names of the 15 rules and the list of charts to question |
| SQLBI and OKVIZ: [The Visuals Reference for Microsoft Power BI](https://sql.bi/visual-reference) (2018) | The question groups in visual-selection.md, mapped here to Metabase displays |
| Metabase: [Dashboards](https://www.metabase.com/docs/latest/dashboards/introduction), [Visualizations](https://www.metabase.com/docs/latest/questions/visualizations/visualizing-results), [SQL parameters](https://www.metabase.com/docs/latest/questions/native-editor/sql-parameters) | Displays, settings, field filters |
| Metabase: [Dashboard filters](https://www.metabase.com/docs/latest/dashboards/filters) | Filter types, defaults, wiring |
| W3C: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), criteria 1.4.1 and 1.4.11 | Not relying on colour alone; 3:1 for graphics |
| Machado, Oliveira and Fernandes (2009), *A Physiologically-based Model for Simulation of Color Vision Deficiency* | The colour-blindness simulation in `tools/check_tokens.mjs` |
| Björn Ottosson: [OKLab](https://bottosson.github.io/posts/oklab/) | Colour distance |

The SQLBI documents are copyright SQLBI and are not part of this repository. The standards here are written in our own words.

The numeric limits without a source (12 data cards per tab, 4 lines per chart, 6 categories, 10 s per query) are this kit's working values. Change them in `tokens/tokens.json` or in the text if your readers need something else.
