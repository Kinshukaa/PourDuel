ALTER TABLE duel_matches ADD COLUMN round_result JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE duel_matches ADD COLUMN round_ready JSONB NOT NULL DEFAULT '[]'::jsonb;