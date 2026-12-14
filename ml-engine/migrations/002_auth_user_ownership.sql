-- Run after the prediction, optimization, raw-material, and lab result tables exist.
-- Replaces policies on these history tables with per-user access. Existing rows
-- remain intact with NULL user_id and are intentionally hidden from app users.

DO $$
DECLARE
    target_table TEXT;
    existing_policy RECORD;
    table_oid REGCLASS;
BEGIN
    FOREACH target_table IN ARRAY ARRAY[
        'prediction_history',
        'optimization_history',
        'raw_material_assessments',
        'lab_results'
    ]
    LOOP
        IF to_regclass('public.' || quote_ident(target_table)) IS NULL THEN
            RAISE EXCEPTION 'Required table public.% does not exist', target_table;
        END IF;

        EXECUTE format(
            'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL',
            target_table
        );
        table_oid := to_regclass('public.' || quote_ident(target_table));
        IF NOT EXISTS (
            SELECT 1
            FROM pg_constraint AS c
            WHERE c.conrelid = table_oid
              AND c.conname = target_table || '_user_id_fkey'
        ) THEN
            EXECUTE format(
                'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL',
                target_table,
                target_table || '_user_id_fkey'
            );
        END IF;
        EXECUTE format(
            'CREATE INDEX IF NOT EXISTS %I ON public.%I (user_id)',
            'idx_' || target_table || '_user_id',
            target_table
        );
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target_table);

        FOR existing_policy IN
            SELECT p.policyname
            FROM pg_policies AS p
            WHERE p.schemaname = 'public'
              AND p.tablename = target_table
        LOOP
            EXECUTE format(
                'DROP POLICY %I ON public.%I',
                existing_policy.policyname,
                target_table
            );
        END LOOP;

        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)',
            target_table || '_user_ownership',
            target_table
        );
    END LOOP;
END
$$;
