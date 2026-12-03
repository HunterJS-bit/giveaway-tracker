-- Seed categories (canonical Serbian slugs)
INSERT INTO categories (id, slug, name, description, icon, color, created_at) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'tehnologija', 'Tehnologija', 'Giveaways sa tech uređajima i gadgetima.', '💻', '#3498db', NOW()),
('550e8400-e29b-41d4-a716-446655440002', 'lepota', 'Lepota', 'Kozmetika, parfemi i beauty proizvodi.', '💄', '#8e44ad', NOW()),
('550e8400-e29b-41d4-a716-446655440003', 'automobili', 'Automobili', 'Automobilski dodaci, testovi i nagradne igre.', '🚗', '#1abc9c', NOW()),
('550e8400-e29b-41d4-a716-446655440004', 'putovanja', 'Putovanja', 'Osvoji putovanje, hotel ili avionske karte.', '✈️', '#f1c40f', NOW()),
('550e8400-e29b-41d4-a716-446655440005', 'hrana-i-pice', 'Hrana i Piće', 'Restorani, dostava i food giveaways.', '🍕', '#e67e22', NOW()),
('550e8400-e29b-41d4-a716-446655440006', 'gaming', 'Gaming', 'Igrice, konzole i gaming oprema.', '🎮', '#e74c3c', NOW()),
('550e8400-e29b-41d4-a716-446655440007', 'moda', 'Moda', 'Garderoba, obuća i modni dodaci.', '👗', '#a0ce4e', NOW()),
('550e8400-e29b-41d4-a716-446655440008', 'dom-i-basta', 'Dom i Bašta', 'Nameštaj, dekor i kućanski aparati.', '🏠', '#34495e', NOW())
ON CONFLICT (slug) DO NOTHING;
