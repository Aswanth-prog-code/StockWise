-- StockWise MySQL 8+ schema.
-- Select the target database before running this file. Repeated runs preserve
-- existing tables and records; the Spring Boot application uses the same schema.

CREATE TABLE IF NOT EXISTS items (
    item_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_name     VARCHAR(150) NOT NULL,
    category      VARCHAR(100) NOT NULL,
    description   TEXT,
    unit          VARCHAR(40) NOT NULL DEFAULT 'Units',
    reorder_level INT NOT NULL DEFAULT 10,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_items_reorder_non_negative CHECK (reorder_level >= 0),
    INDEX idx_items_category (category),
    INDEX idx_items_name (item_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_lots (
    lot_id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_id             BIGINT NOT NULL,
    purchase_date       DATE NOT NULL,
    purchased_quantity  INT NOT NULL,
    unit_purchase_price DECIMAL(14, 2) NOT NULL,
    total_purchase_cost DECIMAL(16, 2) NOT NULL,
    remaining_quantity  INT NOT NULL,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_purchase_lots_item
        FOREIGN KEY (item_id) REFERENCES items(item_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_lots_purchased_qty_positive CHECK (purchased_quantity > 0),
    CONSTRAINT chk_lots_remaining_non_negative CHECK (remaining_quantity >= 0),
    CONSTRAINT chk_lots_remaining_lte_purchased CHECK (remaining_quantity <= purchased_quantity),
    CONSTRAINT chk_lots_unit_price_non_negative CHECK (unit_purchase_price >= 0),
    CONSTRAINT chk_lots_total_cost_non_negative CHECK (total_purchase_cost >= 0),
    INDEX idx_lots_item_date (item_id, purchase_date, lot_id),
    INDEX idx_lots_remaining (item_id, remaining_quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_issues (
    issue_id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_id          BIGINT NOT NULL,
    issue_date       DATE NOT NULL,
    issue_quantity   INT NOT NULL,
    issue_method     ENUM('FIFO', 'LIFO') NOT NULL,
    total_issue_cost DECIMAL(16, 2) NOT NULL,
    created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_stock_issues_item
        FOREIGN KEY (item_id) REFERENCES items(item_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_issues_qty_positive CHECK (issue_quantity > 0),
    CONSTRAINT chk_issues_cost_non_negative CHECK (total_issue_cost >= 0),
    INDEX idx_issues_item_date (item_id, issue_date),
    INDEX idx_issues_method (issue_method)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS issue_details (
    detail_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    issue_id        BIGINT NOT NULL,
    lot_id          BIGINT NOT NULL,
    issued_quantity INT NOT NULL,
    unit_price      DECIMAL(14, 2) NOT NULL,
    subtotal_cost   DECIMAL(16, 2) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_issue_details_issue
        FOREIGN KEY (issue_id) REFERENCES stock_issues(issue_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_issue_details_lot
        FOREIGN KEY (lot_id) REFERENCES purchase_lots(lot_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_details_qty_positive CHECK (issued_quantity > 0),
    CONSTRAINT chk_details_unit_price_non_negative CHECK (unit_price >= 0),
    CONSTRAINT chk_details_subtotal_non_negative CHECK (subtotal_cost >= 0),
    INDEX idx_details_issue (issue_id),
    INDEX idx_details_lot (lot_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
