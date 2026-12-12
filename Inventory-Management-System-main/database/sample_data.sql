-- Optional development demo data.
-- This script seeds only an empty items table and is safe to rerun. It never
-- truncates, updates, or deletes existing inventory or transaction records.

SET @stockwise_seed_demo = NOT EXISTS (SELECT 1 FROM items);

INSERT INTO items (item_name, category, description, unit, reorder_level)
SELECT
    'Laptop',
    'Computing Hardware',
    'StockWise sample dataset',
    'Units',
    15
FROM DUAL
WHERE @stockwise_seed_demo = 1;

SET @stockwise_demo_item_id = LAST_INSERT_ID();

INSERT INTO purchase_lots (
    item_id, purchase_date, purchased_quantity, unit_purchase_price,
    total_purchase_cost, remaining_quantity
)
SELECT @stockwise_demo_item_id, '2026-01-10', 10, 30000.00, 300000.00, 10
FROM DUAL
WHERE @stockwise_seed_demo = 1;

INSERT INTO purchase_lots (
    item_id, purchase_date, purchased_quantity, unit_purchase_price,
    total_purchase_cost, remaining_quantity
)
SELECT @stockwise_demo_item_id, '2026-02-15', 15, 35000.00, 525000.00, 15
FROM DUAL
WHERE @stockwise_seed_demo = 1;

INSERT INTO purchase_lots (
    item_id, purchase_date, purchased_quantity, unit_purchase_price,
    total_purchase_cost, remaining_quantity
)
SELECT @stockwise_demo_item_id, '2026-03-20', 20, 40000.00, 800000.00, 20
FROM DUAL
WHERE @stockwise_seed_demo = 1;
