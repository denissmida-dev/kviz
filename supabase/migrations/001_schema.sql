-- ============================================================
-- Quiz app schema
-- ============================================================

-- Categories
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Questions
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  time_limit_seconds INT NOT NULL DEFAULT 30,
  points INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Answer options (4 per question, one correct)
CREATE TABLE answer_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  display_order INT NOT NULL DEFAULT 0
);

-- Games (quiz sessions)
CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  join_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'lobby'
    CHECK (status IN ('lobby', 'question', 'reveal', 'finished')),
  current_question_index INT NOT NULL DEFAULT -1,
  question_started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Which questions appear in a game, in order
CREATE TABLE game_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  question_order INT NOT NULL,
  UNIQUE (game_id, question_order)
);

-- Players in a game
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (game_id, name)
);

-- Player answers
CREATE TABLE player_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  game_question_id UUID NOT NULL REFERENCES game_questions(id) ON DELETE CASCADE,
  answer_option_id UUID NOT NULL REFERENCES answer_options(id) ON DELETE CASCADE,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (player_id, game_question_id)
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX idx_questions_category ON questions(category_id);
CREATE INDEX idx_answer_options_question ON answer_options(question_id);
CREATE INDEX idx_game_questions_game ON game_questions(game_id);
CREATE INDEX idx_players_game ON players(game_id);
CREATE INDEX idx_player_answers_game ON player_answers(game_id);
CREATE INDEX idx_player_answers_player ON player_answers(player_id);
CREATE INDEX idx_games_join_code ON games(join_code);

-- ============================================================
-- Row-Level Security
-- ============================================================

-- Categories: read-only for anon
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_categories" ON categories
  FOR SELECT USING (true);

-- Questions: read-only for anon
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_questions" ON questions
  FOR SELECT USING (true);

-- Answer options: read-only for anon
ALTER TABLE answer_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_answer_options" ON answer_options
  FOR SELECT USING (true);

-- Games: read-only for anon
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_games" ON games
  FOR SELECT USING (true);

-- Game questions: read-only for anon
ALTER TABLE game_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_game_questions" ON game_questions
  FOR SELECT USING (true);

-- Players: read-only for anon
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_players" ON players
  FOR SELECT USING (true);

-- Player answers: read-only for anon
ALTER TABLE player_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_read_player_answers" ON player_answers
  FOR SELECT USING (true);

-- ============================================================
-- Realtime publication
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE games;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE player_answers;
