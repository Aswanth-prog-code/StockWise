package com.stockwise.controller;

import com.stockwise.dto.ValuationComparisonDto;
import com.stockwise.dto.ValuationResultDto;
import com.stockwise.model.Item;
import com.stockwise.model.PurchaseLot;
import com.stockwise.service.ItemService;
import com.stockwise.service.PurchaseLotService;
import com.stockwise.service.ValuationEngineService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.List;

@RestController
@RequestMapping("/api/valuation")
public class ValuationController {

    private final ItemService itemService;
    private final PurchaseLotService purchaseLotService;
    private final ValuationEngineService valuationEngineService;

    public ValuationController(
            ItemService itemService,
            PurchaseLotService purchaseLotService,
            ValuationEngineService valuationEngineService
    ) {
        this.itemService = itemService;
        this.purchaseLotService = purchaseLotService;
        this.valuationEngineService = valuationEngineService;
    }

    @GetMapping("/fifo")
    public ResponseEntity<ValuationResultDto> evaluateFifo(
            @RequestParam Long itemId,
            @RequestParam(defaultValue = "18") int quantity,
            @RequestParam(defaultValue = "false") boolean useRemaining
    ) throws SQLException {
        Item item = itemService.getItemById(itemId);
        List<PurchaseLot> lots = purchaseLotService.getLotsForItemChronological(itemId);
        return ResponseEntity.ok(valuationEngineService.simulateFifoWithQueue(item, lots, quantity, useRemaining));
    }

    @GetMapping("/lifo")
    public ResponseEntity<ValuationResultDto> evaluateLifo(
            @RequestParam Long itemId,
            @RequestParam(defaultValue = "18") int quantity,
            @RequestParam(defaultValue = "false") boolean useRemaining
    ) throws SQLException {
        Item item = itemService.getItemById(itemId);
        List<PurchaseLot> lots = purchaseLotService.getLotsForItemChronological(itemId);
        return ResponseEntity.ok(valuationEngineService.simulateLifoWithStack(item, lots, quantity, useRemaining));
    }

    @GetMapping("/comparison")
    public ResponseEntity<ValuationComparisonDto> compareMethods(
            @RequestParam Long itemId,
            @RequestParam(defaultValue = "18") int quantity
    ) throws SQLException {
        Item item = itemService.getItemById(itemId);
        List<PurchaseLot> lots = purchaseLotService.getLotsForItemChronological(itemId);
        return ResponseEntity.ok(valuationEngineService.compareMethods(item, lots, quantity));
    }
}
