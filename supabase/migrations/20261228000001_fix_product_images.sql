-- Normalize image paths and catalog placeholders (matches live DB repair)

UPDATE product_images SET path = replace(path, '%20', ' ') WHERE path LIKE '%20%';

UPDATE product_images pi
SET path = '/catalog/hampi-rift-sofa.webp'
FROM products p
WHERE p.id = pi.product_id AND p.slug = 'hampi-rift-3-seater-sofa' AND pi.path = '/placeholder.svg';

UPDATE product_images pi
SET path = '/collections/Hampi Collection/Hampi rift Collection_page-0004.webp'
FROM products p
WHERE p.id = pi.product_id AND p.slug = 'hampi-rift-dining-table' AND pi.path = '/placeholder.svg';

UPDATE product_images pi
SET path = '/collections/Hampi Collection/Hampi rift Collection_page-0003.webp'
FROM products p
WHERE p.id = pi.product_id AND p.slug = 'hampi-rift-side-table' AND pi.path = '/placeholder.svg';

UPDATE products SET name = 'Still Mandu Bed' WHERE slug = 'still-mandu-bed' AND name LIKE '%$%';

UPDATE products SET is_published = true WHERE is_published = false;