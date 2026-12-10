package com.stockwise.controller;

import com.stockwise.dto.StockIssueRequest;
import com.stockwise.model.StockIssue;
import com.stockwise.service.StockIssueService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.List;

@RestController
@RequestMapping("/api/issues")
public class StockIssueController {

    private final StockIssueService stockIssueService;

    public StockIssueController(StockIssueService stockIssueService) {
        this.stockIssueService = stockIssueService;
    }

    @GetMapping
    public ResponseEntity<List<StockIssue>> listIssues(
            @RequestParam(required = false) Long itemId
    ) throws SQLException {
        return ResponseEntity.ok(stockIssueService.getIssues(itemId));
    }

    @PostMapping
    public ResponseEntity<StockIssue> createIssue(@Valid @RequestBody StockIssueRequest request) throws SQLException {
        return ResponseEntity.status(HttpStatus.CREATED).body(stockIssueService.issueStock(request));
    }
}
