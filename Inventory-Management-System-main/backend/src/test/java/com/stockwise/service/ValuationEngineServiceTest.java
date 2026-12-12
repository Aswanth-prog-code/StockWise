package com.stockwise.service;

import com.stockwise.dto.ValuationResultDto;
import com.stockwise.model.Item;
import com.stockwise.model.PurchaseLot;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ValuationEngineServiceTest {

    private final ValuationEngineService valuationEngineService = new ValuationEngineService();

    @Test
    void fifoIssuesOldestLotsFirstWithoutChangingTheInputLots() {
        List<PurchaseLot> lots = List.of(
                lot(1L, "2026-01-01", 3, "10.00"),
                lot(2L, "2026-02-01", 5, "20.00")
        );

        ValuationResultDto result = valuationEngineService.simulateFifoWithQueue(
                item(), lots, 4, false
        );

        assertEquals(0, result.getTotalIssueCost().compareTo(new BigDecimal("50.00")));
        assertEquals(4, result.getClosingStockQuantity());
        assertEquals(0, result.getClosingStockValue().compareTo(new BigDecimal("80.00")));
        assertEquals(3, result.getSteps().get(0).getIssuedQuantity());
        assertEquals(1, result.getSteps().get(1).getIssuedQuantity());
        assertEquals(3, lots.get(0).getRemainingQuantity());
    }

    @Test
    void lifoIssuesNewestLotsFirstWithoutChangingTheInputLots() {
        List<PurchaseLot> lots = List.of(
                lot(1L, "2026-01-01", 3, "10.00"),
                lot(2L, "2026-02-01", 5, "20.00")
        );

        ValuationResultDto result = valuationEngineService.simulateLifoWithStack(
                item(), lots, 4, false
        );

        assertEquals(0, result.getTotalIssueCost().compareTo(new BigDecimal("80.00")));
        assertEquals(4, result.getClosingStockQuantity());
        assertEquals(0, result.getClosingStockValue().compareTo(new BigDecimal("50.00")));
        assertEquals(4, result.getSteps().get(0).getIssuedQuantity());
        assertEquals(0, result.getSteps().get(1).getIssuedQuantity());
        assertEquals(5, lots.get(1).getRemainingQuantity());
    }

    private static Item item() {
        Item item = new Item();
        item.setItemId(1L);
        item.setItemName("Test item");
        return item;
    }

    private static PurchaseLot lot(Long id, String date, int quantity, String unitPrice) {
        PurchaseLot lot = new PurchaseLot();
        lot.setLotId(id);
        lot.setPurchaseDate(LocalDate.parse(date));
        lot.setPurchasedQuantity(quantity);
        lot.setRemainingQuantity(quantity);
        lot.setUnitPurchasePrice(new BigDecimal(unitPrice));
        return lot;
    }
}
