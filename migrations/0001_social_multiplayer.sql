CREATE TABLE player_profiles (
 user_id TEXT PRIMARY KEY,
 display_name TEXT NOT NULL,
 display_name_key TEXT NOT NULL UNIQUE,
 avatar_key TEXT NOT NULL DEFAULT 'comet',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE friend_requests (
 id BIGSERIAL PRIMARY KEY,
 sender_id TEXT NOT NULL,
 recipient_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK(sender_id<>recipient_id),
 UNIQUE(sender_id,recipient_id)
);
CREATE INDEX friend_requests_recipient_status ON friend_requests(recipient_id,status);
CREATE INDEX friend_requests_sender_status ON friend_requests(sender_id,status);
CREATE TABLE duel_matches (
 id BIGSERIAL PRIMARY KEY,
 player_one_id TEXT NOT NULL,
 player_two_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','cancelled')),
 round_no INTEGER NOT NULL DEFAULT 1,
 scores JSONB NOT NULL DEFAULT '[0,0]'::jsonb,
 remaining JSONB NOT NULL DEFAULT '[355,355]'::jsonb,
 submissions JSONB NOT NULL DEFAULT '{}'::jsonb,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK(player_one_id<>player_two_id)
);
CREATE TABLE duel_challenges (
 id BIGSERIAL PRIMARY KEY,
 challenger_id TEXT NOT NULL,
 challenged_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','expired')),
 match_id BIGINT REFERENCES duel_matches(id),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK(challenger_id<>challenged_id)
);
CREATE INDEX duel_challenges_inbox ON duel_challenges(challenged_id,status,created_at DESC);
CREATE INDEX duel_challenges_sender ON duel_challenges(challenger_id,created_at DESC);