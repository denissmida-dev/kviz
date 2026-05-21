-- ============================================================
-- Seed: kategorie "Státy" + 5 otázek
-- ============================================================

INSERT INTO categories (id, name) VALUES
  ('a1b2c3d4-0000-0000-0000-000000000001', 'Státy');

-- Q1
INSERT INTO questions (id, category_id, text) VALUES
  ('a0000000-0000-0000-0000-000000000001',
   'a1b2c3d4-0000-0000-0000-000000000001',
   'Jaké je hlavní město Austrálie?');
INSERT INTO answer_options (question_id, text, is_correct, display_order) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Sydney',    false, 0),
  ('a0000000-0000-0000-0000-000000000001', 'Melbourne', false, 1),
  ('a0000000-0000-0000-0000-000000000001', 'Canberra',  true,  2),
  ('a0000000-0000-0000-0000-000000000001', 'Brisbane',  false, 3);

-- Q2
INSERT INTO questions (id, category_id, text) VALUES
  ('a0000000-0000-0000-0000-000000000002',
   'a1b2c3d4-0000-0000-0000-000000000001',
   'Která země má tvar boty?');
INSERT INTO answer_options (question_id, text, is_correct, display_order) VALUES
  ('a0000000-0000-0000-0000-000000000002', 'Španělsko',  false, 0),
  ('a0000000-0000-0000-0000-000000000002', 'Itálie',     true,  1),
  ('a0000000-0000-0000-0000-000000000002', 'Řecko',      false, 2),
  ('a0000000-0000-0000-0000-000000000002', 'Portugalsko', false, 3);

-- Q3
INSERT INTO questions (id, category_id, text) VALUES
  ('a0000000-0000-0000-0000-000000000003',
   'a1b2c3d4-0000-0000-0000-000000000001',
   'Ve které zemi se nachází Machu Picchu?');
INSERT INTO answer_options (question_id, text, is_correct, display_order) VALUES
  ('a0000000-0000-0000-0000-000000000003', 'Mexiko',    false, 0),
  ('a0000000-0000-0000-0000-000000000003', 'Kolumbie',  false, 1),
  ('a0000000-0000-0000-0000-000000000003', 'Peru',      true,  2),
  ('a0000000-0000-0000-0000-000000000003', 'Chile',     false, 3);

-- Q4
INSERT INTO questions (id, category_id, text) VALUES
  ('a0000000-0000-0000-0000-000000000004',
   'a1b2c3d4-0000-0000-0000-000000000001',
   'Která země je rozlohou největší na světě?');
INSERT INTO answer_options (question_id, text, is_correct, display_order) VALUES
  ('a0000000-0000-0000-0000-000000000004', 'Kanada', false, 0),
  ('a0000000-0000-0000-0000-000000000004', 'Čína',   false, 1),
  ('a0000000-0000-0000-0000-000000000004', 'USA',    false, 2),
  ('a0000000-0000-0000-0000-000000000004', 'Rusko',  true,  3);

-- Q5
INSERT INTO questions (id, category_id, text) VALUES
  ('a0000000-0000-0000-0000-000000000005',
   'a1b2c3d4-0000-0000-0000-000000000001',
   'Která země má na vlajce javorový list?');
INSERT INTO answer_options (question_id, text, is_correct, display_order) VALUES
  ('a0000000-0000-0000-0000-000000000005', 'Kanada',      true,  0),
  ('a0000000-0000-0000-0000-000000000005', 'Nový Zéland', false, 1),
  ('a0000000-0000-0000-0000-000000000005', 'Irsko',       false, 2),
  ('a0000000-0000-0000-0000-000000000005', 'Japonsko',    false, 3);
