# Chapter 5 – Interfaces and Physical Design (complete system, 12 modules)

| What | Where |
|---|---|
| Screen list with purpose points (61 screens, built + designed) | [screens.md](screens.md) |
| Screen images, 390×844 @2x | [screens/](screens/) – `mNN-…` = module number |
| Data dictionary, 34 tables | [data-dictionary.md](data-dictionary.md) |
| Complete ERD | [erd-complete.png](erd-complete.png) · [erd-complete.pdf](erd-complete.pdf) (zoomable) |
| ERD per module | [erd-by-module/](erd-by-module/) (Module 4 has no tables of its own; it reads `stations` and `chargers`) |

Modules 1–6 are screenshots of the working app. Modules 7–12 are design mockups in the same
layout, colours and style, for developers to follow.

## Regenerating

```bash
cd docs/chapter5/source
python3 build_docs.py      # data-dictionary.md + ERDs (needs graphviz: apt install graphviz)
python3 mockups.py && node render_mockups.cjs   # Module 7–12 mockups (needs Playwright + mobile/node_modules)
```

`source/schema.py` is the single source for the tables. Change it there and run `build_docs.py` again.
