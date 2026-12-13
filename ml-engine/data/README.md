
# SISIQ ML Dataset Documentation

## Purpose

This dataset supports the development of machine learning models for predicting physicochemical properties of fish-scale-derived catalytically graphitized bio-carbon.

## Data Sources

- Experimental: Results measured from laboratory experiments.
- Literature: Measurements extracted from published scientific studies.
- Simulated: Artificial data generated for software development and testing.

Each record must identify its data source.

## Unit of Observation

One row represents one material synthesis or experimental batch.

## Input Features

- Raw precursor characteristics
- Pretreatment conditions
- Pre-carbonization parameters
- Graphitization conditions
- Catalyst loading
- Process atmosphere

## Prediction Targets

- Graphitic ordering
- Carbon purity
- Final ash content
- BET specific surface area
- Residual iron catalyst
- Production yield

These are candidate prediction targets. Their inclusion in the schema does not mean a validated model currently exists for them.

## Data Quality Rules

1. Do not invent missing experimental measurements.
2. Preserve original source references.
3. Record units and measurement methods.
4. Do not combine incompatible measurement definitions without justification.
5. Identify simulated data explicitly.
6. Record uncertainty and limitations when available.
7. Evaluate each prediction target independently.

## Model Validation

Models must be evaluated using appropriate train/test separation and cross-validation.

Potential metrics:
- MAE
- RMSE
- R²

A model's accuracy must be measured before its predictions are presented as reliable.

## Scientific Limitations

A model trained on general biomass data may not generalize to fish-scale-derived graphitized carbon.

Experimental validation is required before using model predictions as manufacturing recommendations.