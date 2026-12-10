package com.stockwise.repository;

import com.stockwise.model.IssueDetail;
import com.stockwise.model.PurchaseLot;
import com.stockwise.model.StockIssue;
import com.stockwise.service.ValuationEngineService;
import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Repository
public class StockIssueRepository {

    private final DataSource dataSource;
    private final ValuationEngineService valuationEngineService;

    public StockIssueRepository(DataSource dataSource, ValuationEngineService valuationEngineService) {
        this.dataSource = dataSource;
        this.valuationEngineService = valuationEngineService;
    }

    /**
     * Executes an atomic stock issue transaction in MySQL via JDBC:
     * 1. Locks item lots with FOR UPDATE to prevent concurrent double deduction.
     * 2. Validates total available remaining_quantity >= requested issueQuantity.
     * 3. Allocates lots using Java Queue (FIFO) or Java Stack (LIFO).
     * 4. Inserts stock_issues record.
     * 5. Inserts issue_details records & updates purchase_lots.remaining_quantity.
     * 6. Commits or rolls back cleanly on any failure.
     */
    public StockIssue executeTransactionalIssue(
            Long itemId,
            LocalDate issueDate,
            int issueQuantity,
            String issueMethod
    ) throws SQLException {
        String lockLotsSql =
                "SELECT p.lot_id, p.item_id, i.item_name, p.purchase_date, p.purchased_quantity, " +
                "p.unit_purchase_price, p.total_purchase_cost, p.remaining_quantity " +
                "FROM purchase_lots p " +
                "INNER JOIN items i ON p.item_id = i.item_id " +
                "WHERE p.item_id = ? AND p.remaining_quantity > 0 " +
                "ORDER BY p.purchase_date ASC, p.lot_id ASC " +
                "FOR UPDATE";

        String insertIssueSql =
                "INSERT INTO stock_issues (item_id, issue_date, issue_quantity, issue_method, total_issue_cost) " +
                "VALUES (?, ?, ?, ?, ?)";

        String insertDetailSql =
                "INSERT INTO issue_details (issue_id, lot_id, issued_quantity, unit_price, subtotal_cost) " +
                "VALUES (?, ?, ?, ?, ?)";

        String updateLotSql =
                "UPDATE purchase_lots SET remaining_quantity = ? WHERE lot_id = ?";

        Connection conn = null;
        try {
            conn = dataSource.getConnection();
            conn.setAutoCommit(false);

            List<PurchaseLot> availableLots = new ArrayList<>();
            int totalAvailable = 0;
            String itemName = null;

            try (PreparedStatement lockPs = conn.prepareStatement(lockLotsSql)) {
                lockPs.setLong(1, itemId);
                try (ResultSet rs = lockPs.executeQuery()) {
                    while (rs.next()) {
                        PurchaseLot lot = new PurchaseLot();
                        lot.setLotId(rs.getLong("lot_id"));
                        lot.setItemId(rs.getLong("item_id"));
                        itemName = rs.getString("item_name");
                        lot.setItemName(itemName);
                        lot.setPurchaseDate(rs.getDate("purchase_date").toLocalDate());
                        lot.setPurchasedQuantity(rs.getInt("purchased_quantity"));
                        lot.setUnitPurchasePrice(rs.getBigDecimal("unit_purchase_price"));
                        lot.setTotalPurchaseCost(rs.getBigDecimal("total_purchase_cost"));
                        lot.setRemainingQuantity(rs.getInt("remaining_quantity"));
                        availableLots.add(lot);
                        totalAvailable += lot.getRemainingQuantity();
                    }
                }
            }

            if (availableLots.isEmpty() || totalAvailable < issueQuantity) {
                throw new IllegalStateException(
                        "Insufficient available stock for item " + itemId +
                        ". Requested: " + issueQuantity + ", Available: " + totalAvailable
                );
            }

            ValuationEngineService.AllocationPlan plan = "LIFO".equalsIgnoreCase(issueMethod)
                    ? valuationEngineService.allocateLiveWithStack(availableLots, issueQuantity)
                    : valuationEngineService.allocateLiveWithQueue(availableLots, issueQuantity);

            Long generatedIssueId;
            try (PreparedStatement issuePs = conn.prepareStatement(insertIssueSql, Statement.RETURN_GENERATED_KEYS)) {
                issuePs.setLong(1, itemId);
                issuePs.setDate(2, Date.valueOf(issueDate));
                issuePs.setInt(3, issueQuantity);
                issuePs.setString(4, issueMethod.toUpperCase());
                issuePs.setBigDecimal(5, plan.totalCost());
                issuePs.executeUpdate();
                try (ResultSet keys = issuePs.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new SQLException("Failed to retrieve generated issue_id");
                    }
                    generatedIssueId = keys.getLong(1);
                }
            }

            try (PreparedStatement detailPs = conn.prepareStatement(insertDetailSql);
                 PreparedStatement updateLotPs = conn.prepareStatement(updateLotSql)) {
                for (ValuationEngineService.AllocatedLot alloc : plan.allocations()) {
                    detailPs.setLong(1, generatedIssueId);
                    detailPs.setLong(2, alloc.lotId());
                    detailPs.setInt(3, alloc.issuedQuantity());
                    detailPs.setBigDecimal(4, alloc.unitPrice());
                    detailPs.setBigDecimal(5, alloc.subtotalCost());
                    detailPs.addBatch();

                    updateLotPs.setInt(1, alloc.newRemainingQuantity());
                    updateLotPs.setLong(2, alloc.lotId());
                    updateLotPs.addBatch();
                }
                detailPs.executeBatch();
                updateLotPs.executeBatch();
            }

            conn.commit();
            return findById(generatedIssueId);
        } catch (RuntimeException | SQLException ex) {
            if (conn != null) {
                try {
                    conn.rollback();
                } catch (SQLException rollbackEx) {
                    ex.addSuppressed(rollbackEx);
                }
            }
            throw ex;
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {
                }
            }
        }
    }

    public List<StockIssue> findAll(Long itemId) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT s.issue_id, s.item_id, i.item_name, s.issue_date, s.issue_quantity, " +
                "s.issue_method, s.total_issue_cost, s.created_at " +
                "FROM stock_issues s " +
                "INNER JOIN items i ON s.item_id = i.item_id " +
                "WHERE 1=1 "
        );
        if (itemId != null) {
            sql.append("AND s.item_id = ? ");
        }
        sql.append("ORDER BY s.issue_date DESC, s.issue_id DESC");

        List<StockIssue> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            if (itemId != null) {
                ps.setLong(1, itemId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    StockIssue issue = mapIssueRow(rs);
                    issue.setDetails(findDetailsByIssueId(conn, issue.getIssueId()));
                    list.add(issue);
                }
            }
        }
        return list;
    }

    public List<StockIssue> findRecent(int limit) throws SQLException {
        String sql =
                "SELECT s.issue_id, s.item_id, i.item_name, s.issue_date, s.issue_quantity, " +
                "s.issue_method, s.total_issue_cost, s.created_at " +
                "FROM stock_issues s " +
                "INNER JOIN items i ON s.item_id = i.item_id " +
                "ORDER BY s.issue_date DESC, s.issue_id DESC LIMIT ?";
        List<StockIssue> list = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    StockIssue issue = mapIssueRow(rs);
                    issue.setDetails(findDetailsByIssueId(conn, issue.getIssueId()));
                    list.add(issue);
                }
            }
        }
        return list;
    }

    public StockIssue findById(Long issueId) throws SQLException {
        String sql =
                "SELECT s.issue_id, s.item_id, i.item_name, s.issue_date, s.issue_quantity, " +
                "s.issue_method, s.total_issue_cost, s.created_at " +
                "FROM stock_issues s " +
                "INNER JOIN items i ON s.item_id = i.item_id " +
                "WHERE s.issue_id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    StockIssue issue = mapIssueRow(rs);
                    issue.setDetails(findDetailsByIssueId(conn, issueId));
                    return issue;
                }
            }
        }
        throw new SQLException("Stock issue not found: " + issueId);
    }

    private List<IssueDetail> findDetailsByIssueId(Connection conn, Long issueId) throws SQLException {
        String sql =
                "SELECT d.detail_id, d.issue_id, d.lot_id, p.purchase_date, d.issued_quantity, d.unit_price, d.subtotal_cost " +
                "FROM issue_details d " +
                "INNER JOIN purchase_lots p ON d.lot_id = p.lot_id " +
                "WHERE d.issue_id = ? " +
                "ORDER BY d.detail_id ASC";
        List<IssueDetail> details = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, issueId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    IssueDetail d = new IssueDetail();
                    d.setDetailId(rs.getLong("detail_id"));
                    d.setIssueId(rs.getLong("issue_id"));
                    d.setLotId(rs.getLong("lot_id"));
                    d.setLotPurchaseDate(rs.getDate("purchase_date").toLocalDate());
                    d.setIssuedQuantity(rs.getInt("issued_quantity"));
                    d.setUnitPrice(rs.getBigDecimal("unit_price"));
                    d.setSubtotalCost(rs.getBigDecimal("subtotal_cost"));
                    details.add(d);
                }
            }
        }
        return details;
    }

    private StockIssue mapIssueRow(ResultSet rs) throws SQLException {
        StockIssue s = new StockIssue();
        s.setIssueId(rs.getLong("issue_id"));
        s.setItemId(rs.getLong("item_id"));
        s.setItemName(rs.getString("item_name"));
        s.setIssueDate(rs.getDate("issue_date").toLocalDate());
        s.setIssueQuantity(rs.getInt("issue_quantity"));
        s.setIssueMethod(rs.getString("issue_method"));
        s.setTotalIssueCost(rs.getBigDecimal("total_issue_cost"));
        Timestamp created = rs.getTimestamp("created_at");
        s.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        return s;
    }
}
