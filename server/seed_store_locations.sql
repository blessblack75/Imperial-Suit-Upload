-- Seed store locations for Mabief Imperial Suits
INSERT OR IGNORE INTO store_locations (id, store_name, address, lat, lng, directions_url, sort_order, active) VALUES
  ('loc_bastos', 'Bastos Showroom', 'Bastos, Yaounde, Cameroon', 3.8585, 11.5154, 'https://www.google.com/maps/search/?api=1&query=3.8585,11.5154', 10, 1),
  ('loc_downtown', 'Downtown Office', 'Downtown Yaounde, Cameroon', 3.8667, 11.5167, 'https://www.google.com/maps/search/?api=1&query=3.8667,11.5167', 20, 1),
  ('loc_douala', 'Douala Branch', 'Douala, Cameroon', 4.0511, 9.7679, 'https://www.google.com/maps/search/?api=1&query=4.0511,9.7679', 30, 1);
