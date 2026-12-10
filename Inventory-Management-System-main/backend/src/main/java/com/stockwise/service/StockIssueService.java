package com.stockwise.service;

import com.stockwise.dto.StockIssueRequest;
import com.stockwise.model.StockIssue;
import com.stockwise.repository.StockIssueRepository;
import org.springframework.stereotype.Service;

import java.sql.SQLException;
import java.util.List;

@Service
public class StockIssueService {

    private final StockIssueRepository stockIssueRepository;
    private final ItemService itemService;

    public StockIssueService(StockIssueRepository stockIssueRepository, ItemService itemService) {
        this.stockIssueRepository = stockIssueRepository;
        this.itemService = itemService;
    }

    public StockIssue issueStock(StockIssueRequest req) throws SQLException {
        itemService.getItemById(req.getItemId());
        if (req.getIssueQuantity() == null || req.getIssueQuantity() <= 0) {
            throw new IllegalArgumentException("Issue quantity must be greater than zero.");
        }
        String method = req.getIssueMethod().trim().toUpperCase();
        if (!"FIFO".equals(method) && !"LIFO".equals(method)) {
            throw new IllegalArgumentException("Issue method must be FIFO or LIFO.");
        }
        return stockIssueRepository.executeTransactionalIssue(
                req.getItemId(),
                req.getIssueDate(),
                req.getIssueQuantity(),
                method
        );
    }

    public List<StockIssue> getIssues(Long itemId) throws SQLException {
        return stockIssueRepository.findAll(itemId);
    }
}
