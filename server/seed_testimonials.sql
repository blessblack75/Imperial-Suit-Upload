-- Insert 5 Testimonials for Mabief Imperial Suits
-- Run this in your PostgreSQL database to populate initial testimonials

INSERT INTO testimonials (name, city, message, rating, active, created_at) VALUES
(
  'Chief Tembi Nkongho',
  'Yaoundé',
  'Imperial Suits transformed my wedding day. The craftsmanship is exceptional, the fit is impeccable, and the team made me feel like royalty. Every detail speaks elegance. Highly recommend!',
  5,
  true,
  NOW() - INTERVAL '45 days'
),
(
  'Mrs. Amina Ousmane',
  'Douala',
  'I attended my husband''s corporate dinner in my custom-tailored suit from Mabief. The compliments didn''t stop all evening! The quality, the prestige, the attention to detail—simply unmatched in Cameroon.',
  5,
  true,
  NOW() - INTERVAL '30 days'
),
(
  'Barr. David Ayuketang',
  'Bafoussam',
  'As a lawyer, my professional wardrobe is crucial. Mabief''s bespoke suits project authority and confidence. I''ve had seven suits made now, and each one exceeds expectations. Best investment in my career.',
  5,
  true,
  NOW() - INTERVAL '20 days'
),
(
  'Stella Mbanda',
  'Limbe',
  'The nationwide delivery is seamless, and the virtual consultation was so personalized. My golden evening gown received standing ovation at the gala. Mabief gives you more than clothes—it gives you presence.',
  5,
  true,
  NOW() - INTERVAL '14 days'
),
(
  'Engr. Cyprien Tchakep',
  'Garoua',
  'I came skeptical about ordering suits online, but Mabief proved that true craftsmanship transcends geography. The customization options are endless, the turnaround is fast, and the final product is museum-quality. Worth every franc.',
  5,
  true,
  NOW() - INTERVAL '7 days'
);

-- Verify the testimonials were inserted
SELECT id, name, city, rating, created_at FROM testimonials ORDER BY created_at DESC;
