-- Quick setup script for testing store locator
-- Run this in your database to populate sample store locations

-- If using SQLite (local):
INSERT INTO store_locations (id, store_name, address, lat, lng, directions_url, sort_order, active) 
VALUES 
  ('loc_bastos_001', 'Bastos Showroom', 'Bastos, Yaounde, Cameroon', 3.8585, 11.5154, 'https://www.google.com/maps/search/?api=1&query=3.8585,11.5154', 10, 1),
  ('loc_downtown_001', 'Downtown Office', 'Downtown Yaounde, Cameroon', 3.8667, 11.5167, 'https://www.google.com/maps/search/?api=1&query=3.8667,11.5167', 20, 1),
  ('loc_douala_001', 'Douala Branch', 'Douala, Cameroon', 4.0511, 9.7679, 'https://www.google.com/maps/search/?api=1&query=4.0511,9.7679', 30, 1);

-- If using PostgreSQL with settings table JSONB:
UPDATE settings 
SET store_locations = jsonb_build_array(
  jsonb_build_object(
    'id', 'loc_bastos_001',
    'store_name', 'Bastos Showroom',
    'address', 'Bastos, Yaounde, Cameroon',
    'lat', '3.8585',
    'lng', '11.5154',
    'directions_url', 'https://www.google.com/maps/search/?api=1&query=3.8585,11.5154',
    'sort_order', 10,
    'active', true
  ),
  jsonb_build_object(
    'id', 'loc_downtown_001',
    'store_name', 'Downtown Office',
    'address', 'Downtown Yaounde, Cameroon',
    'lat', '3.8667',
    'lng', '11.5167',
    'directions_url', 'https://www.google.com/maps/search/?api=1&query=3.8667,11.5167',
    'sort_order', 20,
    'active', true
  ),
  jsonb_build_object(
    'id', 'loc_douala_001',
    'store_name', 'Douala Branch',
    'address', 'Douala, Cameroon',
    'lat', '4.0511',
    'lng', '9.7679',
    'directions_url', 'https://www.google.com/maps/search/?api=1&query=4.0511,9.7679',
    'sort_order', 30,
    'active', true
  )
)
WHERE id = 1;

-- Verify the data was inserted:
-- SQLite: SELECT * FROM store_locations;
-- PostgreSQL: SELECT store_locations FROM settings WHERE id=1;
