package com.stockwise.repository;

import com.stockwise.model.PurchaseLot;
import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class PurchaseLotRepository {

    private final DataSource dataSource;

    public PurchaseLotRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public List<PurchaseLot> findAll(Long itemId, String search) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT p.lot_id, p.item_id, i.item_name, p.purchase_date, p.purchased_quantity, " +
                "p.unit_purchase_price, p.total_purchase_cost, p.remaining_quantity, p.created_at, p.updated_at " +
                "FROM purchase_lots p " +
                "INNER JOIN items i ON p.item_id = i.item_id " +
                "WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();
        if (itemId != null) {
            sql.append("AND p.item_id = ? ");
            params.add(itemId);
        }
        if (search != null && !search.isBlank()) {
            sql.append("AND (LOWER(i.item_name) LIKE ? OR CAST(p.lot_id AS CHAR) LIKE ?) ");
            String pattern = "%" + search.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
        }
        sql.append("ORDER BY p.purchase_date ASC, p.lot_id ASC");

        List<PurchaseLot> lots = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lots.add(mapRow(rs));
                }
            }
        }
        return lots;
    }

    public List<PurchaseLot> findByItemOrderedChronologically(Long itemId) throws SQLException {
        String sql =
                "SELECT p.lot_id, p.item_id, i.item_name, p.purchase_date, p.purchased_quantity, " +
                "p.unit_purchase_price, p.total_purchase_cost, p.remaining_quantity, p.created_at, p.updated_at " +
                "FROM purchase_lots p " +
                "INNER JOIN items i ON p.item_id = i.item_id " +
                "WHERE p.item_id = ? " +
                "ORDER BY p.purchase_date ASC, p.lot_id ASC";

        List<PurchaseLot> lots = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, itemId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lots.add(mapRow(rs));
                }
            }
        }
        return lots;
    }

    public Optional<PurchaseLot> findById(Long lotId) throws SQLException {
        String sql =
                "SELECT p.lot_id, p.item_id, i.item_name, p.purchase_date, p.purchased_quantity, " +
                "p.unit_purchase_price, p.total_purchase_cost, p.remaining_quantity, p.created_at, p.updated_at " +
                "FROM purchase_lots p " +
                "INNER JOIN items i ON p.item_id = i.item_id " +
                "WHERE p.lot_id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, lotId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public PurchaseLot create(PurchaseLot lot) throws SQLException {
        String sql =
                "INSERT INTO purchase_lots (item_id, purchase_date, purchased_quantity, unit_purchase_price, total_purchase_cost, remaining_quantity) " +
                "VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setLong(1, lot.getItemId());
            ps.setDate(2, Date.valueOf(lot.getPurchaseDate()));
            ps.setInt(3, lot.getPurchasedQuantity());
            ps.setBigDecimal(4, lot.getUnitPurchasePrice());
            ps.setBigDecimal(5, lot.getTotalPurchaseCost());
            ps.setInt(6, lot.getRemainingQuantity());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    Long newId = keys.getLong(1);
                    return findById(newId).orElseThrow();
                }
            }
        }
        throw new SQLException("Failed to retrieve generated lot_id");
    }

    public List<PurchaseLot> findRecent(int limit) throws SQLException {
        String sql =
                "SELECT p.lot_id, p.item_id, i.item_name, p.purchase_date, p.purchased_quantity, " +
                "p.unit_purchase_price, p.total_purchase_cost, p.remaining_quantity, p.created_at, p.updated_at " +
                "FROM purchase_lots p " +
                "INNER JOIN items i ON p.item_id = i.item_id " +
                "ORDER BY p.purchase_date DESC, p.lot_id DESC LIMIT ?";
        List<PurchaseLot> lots = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lots.add(mapRow(rs));
                }
            }
        }
        return lots;
    }

    private PurchaseLot mapRow(ResultSet rs) throws SQLException {
        PurchaseLot lot = new PurchaseLot();
        lot.setLotId(rs.getLong("lot_id"));
        lot.setItemId(rs.getLong("item_id"));
        lot.setItemName(rs.getString("item_name"));
        lot.setPurchaseDate(rs.getDate("purchase_date").toLocalDate());
        lot.setPurchasedQuantity(rs.getInt("purchased_quantity"));
        lot.setUnitPurchasePrice(rs.getBigDecimal("unit_purchase_price"));
        lot.setTotalPurchaseCost(rs.getBigDecimal("total_purchase_cost"));
        lot.setRemainingQuantity(rs.getInt("remaining_quantity"));
        Timestamp created = rs.getTimestamp("created_at");
        Timestamp updated = rs.getTimestamp("updated_at");
        lot.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        lot.setUpdatedAt(updated != null ? updated.toLocalDateTime() : null);
        return lot;
    }
}
