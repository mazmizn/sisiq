-- Safe migration for persistent manual lab validation scores
-- Run this in Supabase SQL Editor if the lab_results table does not exist yet.

CREATE TABLE IF NOT EXISTS public.lab_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prediction_id UUID NOT NULL UNIQUE REFERENCES public.prediction_history(id) ON DELETE CASCADE,
    lab_score DOUBLE PRECISION NOT NULL CHECK (lab_score >= 0 AND lab_score <= 100),
    provenance TEXT NOT NULL DEFAULT 'manual_lab_entry',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_results_prediction_id
    ON public.lab_results (prediction_id);
