INSERT INTO categories (slug, name, description, image_url, sort_order)
VALUES
  ('shalwar-kameez', 'Shalwar Kameez', 'Structured unstitched and tailored Pakistani silhouettes.', '/images/suit-dusty-blue.svg', 1),
  ('shirts', 'Shirts', 'Crisp Oxford, twill, and evening shirts with clean proportions.', '/images/shirt-navy.svg', 2),
  ('trousers', 'Trousers', 'Breathable chinos and pleated trousers in versatile neutrals.', '/images/trouser-beige.svg', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (
  category_id, slug, title, subtitle, description, fabric_info, care_info,
  price_pkr, compare_at_pkr, badge, is_featured, is_active
)
SELECT c.id, p.slug, p.title, p.subtitle, p.description, p.fabric_info, p.care_info,
       p.price_pkr, p.compare_at_pkr, p.badge, p.is_featured, TRUE
FROM (
  VALUES
    ('shalwar-kameez', 'dusty-blue-wash-wear-suit', 'Dusty Blue Wash & Wear Suit', 'Wrinkle-resistant drape for all-day wear', 'Tailored for Pakistani climate with a clean matte finish that resists clinging and iron shine.', '65% Polyester, 35% Viscose Blend (4.5m)', 'Gentle wash cold, steam or low-heat iron inside out', 5490, 6500, 'Bestseller', TRUE),
    ('shirts', 'midnight-twill-button-down', 'Midnight Twill Button-Down', 'Down-shoulder modern cut', 'Structured collar and breathable weave built to pair effortlessly with beige or charcoal trousers.', '100% Combed Cotton Twill', 'Machine wash 30C, hang dry in shade', 3690, 4200, 'New Drop', TRUE),
    ('trousers', 'sand-beige-tailored-chino', 'Sand Beige Tailored Chino', 'Clean drape, zero stiffness', 'Mid-rise tapered trouser engineered for daily commutes, office hours, and smart-casual evenings.', '97% Cotton, 3% Elastane', 'Wash with similar colors, warm iron', 3990, NULL, 'Essential', TRUE)
) AS p(cat_slug, slug, title, subtitle, description, fabric_info, care_info, price_pkr, compare_at_pkr, badge, is_featured)
JOIN categories c ON c.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO product_images (product_id, url, alt_text, sort_order)
SELECT id, '/images/suit-dusty-blue.svg', 'Dusty Blue Wash & Wear Suit front view', 0
FROM products WHERE slug = 'dusty-blue-wash-wear-suit'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = products.id);

INSERT INTO product_images (product_id, url, alt_text, sort_order)
SELECT id, '/images/shirt-navy.svg', 'Midnight Twill Button-Down front view', 0
FROM products WHERE slug = 'midnight-twill-button-down'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = products.id);

INSERT INTO product_images (product_id, url, alt_text, sort_order)
SELECT id, '/images/trouser-beige.svg', 'Sand Beige Tailored Chino front view', 0
FROM products WHERE slug = 'sand-beige-tailored-chino'
AND NOT EXISTS (SELECT 1 FROM product_images WHERE product_id = products.id);

INSERT INTO product_variants (product_id, sku, size, color, color_hex, stock_qty)
SELECT id, 'WS-SK-DB-M', 'M', 'Dusty Blue', '#64748b', 18 FROM products WHERE slug = 'dusty-blue-wash-wear-suit'
UNION ALL
SELECT id, 'WS-SK-DB-L', 'L', 'Dusty Blue', '#64748b', 22 FROM products WHERE slug = 'dusty-blue-wash-wear-suit'
UNION ALL
SELECT id, 'WS-SH-NV-M', 'M', 'Midnight Navy', '#1e293b', 15 FROM products WHERE slug = 'midnight-twill-button-down'
UNION ALL
SELECT id, 'WS-SH-NV-L', 'L', 'Midnight Navy', '#1e293b', 14 FROM products WHERE slug = 'midnight-twill-button-down'
UNION ALL
SELECT id, 'WS-TR-BG-32', '32', 'Sand Beige', '#d6c7b2', 20 FROM products WHERE slug = 'sand-beige-tailored-chino'
UNION ALL
SELECT id, 'WS-TR-BG-34', '34', 'Sand Beige', '#d6c7b2', 16 FROM products WHERE slug = 'sand-beige-tailored-chino'
ON CONFLICT (sku) DO NOTHING;
