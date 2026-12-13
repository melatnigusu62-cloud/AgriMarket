INSERT INTO users (name, email, password_hash, phone, role, location) VALUES
('System Admin', 'admin@agrimarket.edu.et', 'admin123', '+251911000001', 'ADMIN', 'Injibara University'),
('Abebe Bekele', 'abebe.seller@agrimarket.edu.et', 'seller123', '+251918112233', 'SELLER', 'Injibara Town'),
('Dawit Tadesse', 'dawit.buyer@agrimarket.edu.et', 'buyer123', '+251920778899', 'BUYER', 'Injibara University');

INSERT INTO categories (category_name, description) VALUES
('Grains & Cereals', 'Teff, maize, wheat, barley'),
('Vegetables', 'Potatoes, onions, tomatoes, garlic'),
('Honey & Dairy', 'Natural Awi Zone honey and dairy');

INSERT INTO products (seller_id, category_id, product_name, description, price, quantity, unit, location) VALUES
(2, 1, 'White Magna Teff', 'Cleaned white teff harvested in Awi Zone.', 135.00, 500, 'kg', 'Injibara Town'),
(2, 2, 'Fresh Injibara Potato', 'Organic highland potatoes.', 42.00, 800, 'kg', 'Injibara Town');