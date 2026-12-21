"""
Global Health Insights: the data engine.

The same pandas analysis as my original menu-driven dashboard (healthcae_database.py):
it builds the table, works out each country's mortality and infection rate, ranks them,
and exports everything to data.json for the website to show.

Run it again after changing the data:  python3 analysis.py
"""

import json

import numpy as np
import pandas as pd

raw_data = {
    "Country": ["India", "USA", "Brazil", "UK", "Germany", "Japan", "South Africa"],
    "Total Cases": [44000000, 103000000, 36000000, 24000000, 38000000, 33000000, 4000000],
    "Total Deaths": [530000, 1120000, 700000, 220000, 170000, 74000, 102000],
    "Population": [1400000000, 331000000, 214000000, 67000000, 83000000, 125000000, 60000000],
}
df = pd.DataFrame(raw_data)

# The two rates, in %, rounded to 2 places (as in the original dashboard)
df["Mortality Rate"] = np.round(df["Total Deaths"] / df["Total Cases"] * 100, 2)
df["Infection Rate"] = np.round(df["Total Cases"] / df["Population"] * 100, 2)

# Rankings: 1 = highest
df["Mortality Rank"] = df["Mortality Rate"].rank(ascending=False, method="min").astype(int)
df["Infection Rank"] = df["Infection Rate"].rank(ascending=False, method="min").astype(int)

top_3 = df.sort_values(by="Mortality Rate", ascending=False).head(3)

summary = {
    "countries": int(len(df)),
    "totalCases": int(df["Total Cases"].sum()),
    "totalDeaths": int(df["Total Deaths"].sum()),
    "totalPopulation": int(df["Population"].sum()),
    # the overall rates, weighted by size (not the average of the percentages)
    "mortalityRate": round(df["Total Deaths"].sum() / df["Total Cases"].sum() * 100, 2),
    "infectionRate": round(df["Total Cases"].sum() / df["Population"].sum() * 100, 2),
}

data = {
    "summary": summary,
    "top3": top_3["Country"].tolist(),
    "countries": [
        {
            "country": row["Country"],
            "cases": int(row["Total Cases"]),
            "deaths": int(row["Total Deaths"]),
            "population": int(row["Population"]),
            "mortalityRate": float(row["Mortality Rate"]),
            "infectionRate": float(row["Infection Rate"]),
            "mortalityRank": int(row["Mortality Rank"]),
            "infectionRank": int(row["Infection Rank"]),
        }
        for _, row in df.iterrows()
    ],
}

with open("data.json", "w") as f:
    json.dump(data, f, indent=2)

print(df.to_string(index=False))
print("\nTop 3 by mortality rate:", ", ".join(data["top3"]))
print("Saved data.json")
