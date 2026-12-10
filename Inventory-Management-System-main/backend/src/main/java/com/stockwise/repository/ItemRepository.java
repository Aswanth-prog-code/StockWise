package com.stockwise.repository;

import com.stockwise.model.Item;
import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class ItemRepository {

    private final DataSource dataSource;

    public ItemRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public List<Item> findAll(String search, String category) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT i.item_id, i.item_name, i.category, i.description, i.unit, i.reorder_level, " +
                "i.created_at, i.updated_at, COALESCE(SUM(p.remaining_quantity), 0) AS available_stock " +
                "FROM items i " +
                "LEFT JOIN purchase_lots p ON i.item_id = p.item_id " +
                "WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append("AND (LOWER(i.item_name) LIKE ? OR LOWER(i.category) LIKE ? OR LOWER(COALESCE(i.description,'')) LIKE ?) ");
            String pattern = "%" + search.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            sql.append("AND i.category = ? ");
            params.add(category.trim());
        }
        sql.append("GROUP BY i.item_id, i.item_name, i.category, i.description, i.unit, i.reorder_level, i.created_at, i.updated_at ");
        sql.append("ORDER BY i.item_id ASC");

        List<Item> items = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    items.add(mapRow(rs));
                }
            }
        }
        return items;
    }

    public Optional<Item> findById(Long itemId) throws SQLException {
        String sql =
                "SELECT i.item_id, i.item_name, i.category, i.description, i.unit, i.reorder_level, " +
                "i.created_at, i.updated_at, COALESCE(SUM(p.remaining_quantity), 0) AS available_stock " +
                "FROM items i " +
                "LEFT JOIN purchase_lots p ON i.item_id = p.item_id " +
                "WHERE i.item_id = ? " +
                "GROUP BY i.item_id, i.item_name, i.category, i.description, i.unit, i.reorder_level, i.created_at, i.updated_at";

        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, itemId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public Item create(Item item) throws SQLException {
        String sql = "INSERT INTO items (item_name, category, description, unit, reorder_level) VALUES (?, ?, ?, ?, ?)";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, item.getItemName());
            ps.setString(2, item.getCategory());
            ps.setString(3, item.getDescription());
            ps.setString(4, item.getUnit());
            ps.setInt(5, item.getReorderLevel() != null ? item.getReorderLevel() : 10);
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    Long newId = keys.getLong(1);
                    return findById(newId).orElseThrow();
                }
            }
        }
        throw new SQLException("Failed to retrieve generated item_id");
    }

    public Optional<Item> update(Long itemId, Item item) throws SQLException {
        String sql = "UPDATE items SET item_name = ?, category = ?, description = ?, unit = ?, reorder_level = ? WHERE item_id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, item.getItemName());
            ps.setString(2, item.getCategory());
            ps.setString(3, item.getDescription());
            ps.setString(4, item.getUnit());
            ps.setInt(5, item.getReorderLevel() != null ? item.getReorderLevel() : 10);
            ps.setLong(6, itemId);
            int affected = ps.executeUpdate();
            if (affected == 0) {
                return Optional.empty();
            }
        }
        return findById(itemId);
    }

    public boolean deleteById(Long itemId) throws SQLException {
        String sql = "DELETE FROM items WHERE item_id = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, itemId);
            return ps.executeUpdate() > 0;
        }
    }

    public List<String> findAllCategories() throws SQLException {
        String sql = "SELECT DISTINCT category FROM items ORDER BY category ASC";
        List<String> categories = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                categories.add(rs.getString("category"));
            }
        }
        return categories;
    }

    private Item mapRow(ResultSet rs) throws SQLException {
        Item item = new Item();
        item.setItemId(rs.getLong("item_id"));
        item.setItemName(rs.getString("item_name"));
        item.setCategory(rs.getString("category"));
        item.setDescription(rs.getString("description"));
        item.setUnit(rs.getString("unit"));
        item.setReorderLevel(rs.getInt("reorder_level"));
        Timestamp created = rs.getTimestamp("created_at");
        Timestamp updated = rs.getTimestamp("updated_at");
        item.setCreatedAt(created != null ? created.toLocalDateTime() : null);
        item.setUpdatedAt(updated != null ? updated.toLocalDateTime() : null);
        item.setAvailableStock(rs.getInt("available_stock"));
        return item;
    }
}
