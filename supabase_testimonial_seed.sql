INSERT INTO testimonials (id, name, city, message, rating, sort_order, active, created_at)
VALUES
  ('test_supabase_1', 'Aline Bile', 'Douala', 'The suit arrived faster than expected and the fit was spectacular. Mabief keeps winning my wardrobe.', 5, 10, true, NOW()),
  ('test_supabase_2', 'Jean-Marc Foh', 'Yaoundé', 'I ordered a tuxedo for a gala and the attention to detail made me feel like royalty. Exceptional craftsmanship!', 5, 20, true, NOW()),
  ('test_supabase_3', 'Nadine Essang', 'Bafoussam', 'Mabief’s styling advice gave me confidence at every event. Every stitch is precise and luxurious.', 4, 30, true, NOW()),
  ('test_supabase_4', 'Tessa Mebe', 'Kribi', 'From the virtual fittings to the final delivery, the experience radiated class. I keep returning for more.', 5, 40, true, NOW()),
  ('test_supabase_5', 'Didier Tapia', 'Bamenda', 'Alert, responsive, and always on point. My clients ask who dressed me every time I walk in.', 5, 50, true, NOW())
ON CONFLICT (id) DO NOTHING;
