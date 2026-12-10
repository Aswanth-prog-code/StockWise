package com.stockwise.repository;

import com.stockwise.dto.TransactionRecordDto;
import org.springframework.stereotype.Repository;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

@Repository
public class TransactionRepository {

    private final DataSource dataSource;

    public TransactionRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public List<TransactionRecordDto> findAllTransactions(
            String search,
            String typeFilter,
            String methodFilter,
            String sortDirection
    ) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT * FROM (" +
                "  SELECT CONCAT('PUR-', p.lot_id) AS transaction_id, p.lot_id AS reference_id, " +
                "         p.item_id, i.item_name, 'PURCHASE' AS transaction_type, " +
                "         p.purchase_date AS tx_date, p.purchased_quantity AS quantity, " +
                "         'N/A' AS method, p.total_purchase_cost AS total_cost " +
                "  FROM purchase_lots p INNER JOIN items i ON p.item_id = i.item_id " +
                "  UNION ALL " +
                "  SELECT CONCAT('ISS-', s.issue_id) AS transaction_id, s.issue_id AS reference_id, " +
                "         s.item_id, i.item_name, 'ISSUE' AS transaction_type, " +
                "         s.issue_date AS tx_date, s.issue_quantity AS quantity, " +
                "         s.issue_method AS method, s.total_issue_cost AS total_cost " +
                "  FROM stock_issues s INNER JOIN items i ON s.item_id = i.item_id " +
                ") AS ledger WHERE 1=1 "
        );

        List<Object> params = new ArrayList<>();

        if (search != null && !search.isBlank()) {
            sql.append("AND (LOWER(ledger.transaction_id) LIKE ? OR LOWER(ledger.item_name) LIKE ?) ");
            String pattern = "%" + search.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
        }
        if (typeFilter != null && !typeFilter.isBlank() && !"ALL".equalsIgnoreCase(typeFilter)) {
            sql.append("AND ledger.transaction_type = ? ");
            params.add(typeFilter.trim().toUpperCase());
        }
        if (methodFilter != null && !methodFilter.isBlank() && !"ALL".equalsIgnoreCase(methodFilter)) {
            sql.append("AND ledger.method = ? ");
            params.add(methodFilter.trim().toUpperCase());
        }

        String dir = "ASC".equalsIgnoreCase(sortDirection) ? "ASC" : "DESC";
        sql.append("ORDER BY ledger.tx_date ").append(dir).append(", ledger.reference_id ").append(dir);

        List<TransactionRecordDto> records = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    TransactionRecordDto dto = new TransactionRecordDto();
                    dto.setTransactionId(rs.getString("transaction_id"));
                    dto.setReferenceId(rs.getLong("reference_id"));
                    dto.setItemId(rs.getLong("item_id"));
                    dto.setItemName(rs.getString("item_name"));
                    dto.setTransactionType(rs.getString("transaction_type"));
                    dto.setTransactionDate(rs.getDate("tx_date").toLocalDate());
                    dto.setQuantity(rs.getInt("quantity"));
                    dto.setMethod(rs.getString("method"));
                    dto.setTotalCost(rs.getBigDecimal("total_cost"));
                    records.add(dto);
                }
            }
        }
        return records;
    }
}
