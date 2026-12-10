package com.stockwise.controller;

import com.stockwise.dto.PurchaseLotRequest;
import com.stockwise.model.PurchaseLot;
import com.stockwise.service.PurchaseLotService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.List;

@RestController
@RequestMapping("/api/lots")
public class PurchaseLotController {

    private final PurchaseLotService purchaseLotService;

    public PurchaseLotController(PurchaseLotService purchaseLotService) {
        this.purchaseLotService = purchaseLotService;
    }

    @GetMapping
    public ResponseEntity<List<PurchaseLot>> listLots(
            @RequestParam(required = false) Long itemId,
            @RequestParam(required = false) String search
    ) throws SQLException {
        return ResponseEntity.ok(purchaseLotService.getLots(itemId, search));
    }

    @PostMapping
    public ResponseEntity<PurchaseLot> createLot(@Valid @RequestBody PurchaseLotRequest request) throws SQLException {
        return ResponseEntity.status(HttpStatus.CREATED).body(purchaseLotService.createLot(request));
    }
}
