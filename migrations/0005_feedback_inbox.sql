CREATE TABLE player_feedback (
 id BIGSERIAL PRIMARY KEY,
 category TEXT NOT NULL DEFAULT 'Suggestion',
 game_name TEXT,
 contact TEXT,
 message TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX player_feedback_created_at ON player_feedback(created_at DESC);
