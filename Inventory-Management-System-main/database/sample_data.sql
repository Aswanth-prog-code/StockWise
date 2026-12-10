-- =============================================================================
-- STOCKWISE - Sample Demonstration Dataset
-- Matches Section 14 Specification:
--   Item: Laptop
--   Lot 1: 10 units x 30,000 = 3,00,000
--   Lot 2: 15 units x 35,000 = 5,25,000
--   Lot 3: 20 units x 40,000 = 8,00,000
--   Total Original Snapshot: 45 units = 16,25,000
-- =============================================================================

USE stockwise_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE issue_details;
TRUNCATE TABLE stock_issues;
TRUNCATE TABLE purchase_lots;
TRUNCATE TABLE items;
SET FOREIGN_KEY_CHECKS = 1;

-- Sample Item: Laptop
INSERT INTO items (item_id, item_name, category, description, unit, reorder_level)
VALUES
  (1, 'Laptop', 'Computing Hardware', 'Enterprise 14-inch workstation laptop for inventory valuation demo', 'Units', 15);

-- Sample Purchase Lots (Total = 45 units, Rs. 16,25,000)
INSERT INTO purchase_lots (lot_id, item_id, purchase_date, purchased_quantity, unit_purchase_price, total_purchase_cost, remaining_quantity)
VALUES
  (1, 1, '2026-01-10', 10, 30000.00, 300000.00, 10),
  (2, 1, '2026-02-15', 15, 35000.00, 525000.00, 15),
  (3, 1, '2026-03-20', 20, 40000.00, 800000.00, 20);

-- Note:
-- To execute the sample 18-unit stock issue via FIFO or LIFO without altering the
-- original 45-unit snapshot beforehand, use the FIFO Valuation, LIFO Valuation,
-- or FIFO vs LIFO Comparison pages (which evaluate 18 units independently using
-- Queue and Stack), OR submit an 18-unit issue from Stock Issue Management.
--
-- If you wish to pre-seed the 18-unit FIFO issue directly in SQL, uncomment below:
-- INSERT INTO stock_issues (issue_id, item_id, issue_date, issue_quantity, issue_method, total_issue_cost)
-- VALUES (1, 1, '2026-04-05', 18, 'FIFO', 580000.00);
-- INSERT INTO issue_details (issue_id, lot_id, issued_quantity, unit_price, subtotal_cost)
-- VALUES
--   (1, 1, 10, 30000.00, 300000.00),
--   (1, 2, 8,  35000.00, 280000.00);
-- UPDATE purchase_lots SET remaining_quantity = 0 WHERE lot_id = 1;
-- UPDATE purchase_lots SET remaining_quantity = 7 WHERE lot_id = 2;
