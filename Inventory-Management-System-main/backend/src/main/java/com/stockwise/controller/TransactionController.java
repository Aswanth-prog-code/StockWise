package com.stockwise.controller;

import com.stockwise.dto.TransactionRecordDto;
import com.stockwise.repository.TransactionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionRepository transactionRepository;

    public TransactionController(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    @GetMapping
    public ResponseEntity<List<TransactionRecordDto>> listTransactions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "ALL") String type,
            @RequestParam(required = false, defaultValue = "ALL") String method,
            @RequestParam(required = false, defaultValue = "DESC") String sort
    ) throws SQLException {
        return ResponseEntity.ok(
                transactionRepository.findAllTransactions(search, type, method, sort)
        );
    }
}
