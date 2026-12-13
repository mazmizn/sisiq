
from src.optimize_graphitization import optimize_material

base_input = {
    "precursor_moisture_pct": 8.5,
    "precursor_ash_pct": 12.0,
    "precursor_mineral_pct": 10.0,
    "precursor_organic_pct": 65.0,
    "precarbonization_temp_C": 450,
    "precarbonization_time_min": 60,
    "graphitization_temp_C": 1000,
    "graphitization_time_min": 120,
    "heating_rate_C_min": 5,
    "iron_catalyst_ratio_pct": 10,
    "fish_species": "Tilapia",
    "atmosphere": "Argon",
    "demineralization_method": "Acid",
    "purification_method": "Acid",
}

result = optimize_material(base_input)

print("\nBEST CANDIDATE")
print(result["best_candidate"])

print("\nTOP 5 CANDIDATES")
for candidate in result["top_candidates"]:
    print(candidate)