# Global Health Insights

An interactive dashboard of how the pandemic hit seven countries: cases, deaths, and two rates that tell the story.

- **Mortality rate**: deaths ÷ cases, or how deadly it was.
- **Infection rate**: cases ÷ population, or how far it spread.

It started as a menu-driven Python script (`healthcae_database.py`) and grew into a website.

## What it does

- **Look up a country:** type a name (it matches as you type) or pick one. You see its population, cases, deaths, both rates, its ranks, and how it compares with the overall rate.
- **Top 3 by mortality rate**, shown as a podium.
- **Charts:**
  - a bar chart that switches between mortality and infection rate;
  - a bubble chart of spread vs. severity, sized by population;
  - a donut of each country's share of all deaths;
  - hover any chart for details, and click a country to open it.
- **All the data** in a table you can sort by any column.

## How it works

```
analysis.py  ──(pandas, numpy)──▶  data.json  ──(fetch)──▶  index.html + app.js + style.css
```

1. `analysis.py` builds the table with **pandas**, works out both rates with **numpy** (rounded to 2 places), ranks the countries, and exports everything to `data.json`.
2. The website loads `data.json` and draws every section from it. It's plain HTML, CSS and JavaScript, with the charts drawn by hand in SVG and CSS (no chart library).

## Run it

```bash
python3 analysis.py              # recompute data.json after changing the data
python3 -m http.server 8000      # then open http://localhost:8000
```

## Built with

Python · pandas · numpy · HTML · CSS · JavaScript · SVG

---

Figures are approximate totals, used for learning and illustration.
Made by [Gurjeet Singh](https://github.com/Gurjeet-1002).
