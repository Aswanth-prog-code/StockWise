package com.stockwise.service;

import com.stockwise.dto.LotConsumptionStepDto;
import com.stockwise.dto.ValuationResultDto;
import com.stockwise.model.Item;
import com.stockwise.model.PurchaseLot;
import com.stockwise.model.StockIssue;
import com.stockwise.repository.ItemRepository;
import com.stockwise.repository.PurchaseLotRepository;
import com.stockwise.repository.StockIssueRepository;
import org.springframework.stereotype.Service;

import java.sql.SQLException;
import java.util.List;

@Service
public class ReportService {

    private final ItemRepository itemRepository;
    private final PurchaseLotRepository purchaseLotRepository;
    private final StockIssueRepository stockIssueRepository;
    private final ValuationEngineService valuationEngineService;

    public ReportService(
            ItemRepository itemRepository,
            PurchaseLotRepository purchaseLotRepository,
            StockIssueRepository stockIssueRepository,
            ValuationEngineService valuationEngineService
    ) {
        this.itemRepository = itemRepository;
        this.purchaseLotRepository = purchaseLotRepository;
        this.stockIssueRepository = stockIssueRepository;
        this.valuationEngineService = valuationEngineService;
    }

    public String generateCsv(String reportType) throws SQLException {
        StringBuilder sb = new StringBuilder();
        switch (reportType.toLowerCase()) {
            case "inventory" -> {
                sb.append("Item ID,Item Name,Category,Unit,Available Stock,Reorder Level,Created Date\n");
                for (Item i : itemRepository.findAll(null, null)) {
                    sb.append(i.getItemId()).append(',')
                      .append(escapeCsv(i.getItemName())).append(',')
                      .append(escapeCsv(i.getCategory())).append(',')
                      .append(escapeCsv(i.getUnit())).append(',')
                      .append(i.getAvailableStock()).append(',')
                      .append(i.getReorderLevel()).append(',')
                      .append(i.getCreatedAt() != null ? i.getCreatedAt().toLocalDate() : "").append('\n');
                }
            }
            case "purchases" -> {
                sb.append("Lot ID,Item ID,Item Name,Purchase Date,Purchased Qty,Unit Price,Total Cost,Remaining Qty\n");
                for (PurchaseLot lot : purchaseLotRepository.findAll(null, null)) {
                    sb.append(lot.getLotId()).append(',')
                      .append(lot.getItemId()).append(',')
                      .append(escapeCsv(lot.getItemName())).append(',')
                      .append(lot.getPurchaseDate()).append(',')
                      .append(lot.getPurchasedQuantity()).append(',')
                      .append(lot.getUnitPurchasePrice()).append(',')
                      .append(lot.getTotalPurchaseCost()).append(',')
                      .append(lot.getRemainingQuantity()).append('\n');
                }
            }
            case "issues" -> {
                sb.append("Issue ID,Item ID,Item Name,Issue Date,Issue Qty,Method,Total Issue Cost\n");
                for (StockIssue issue : stockIssueRepository.findAll(null)) {
                    sb.append(issue.getIssueId()).append(',')
                      .append(issue.getItemId()).append(',')
                      .append(escapeCsv(issue.getItemName())).append(',')
                      .append(issue.getIssueDate()).append(',')
                      .append(issue.getIssueQuantity()).append(',')
                      .append(issue.getIssueMethod()).append(',')
                      .append(issue.getTotalIssueCost()).append('\n');
                }
            }
            case "fifo", "lifo" -> {
                boolean isLifo = "lifo".equalsIgnoreCase(reportType);
                sb.append("Item Name,Method,Lot ID,Purchase Date,Unit Price,Issued Qty,Remaining Qty,Issue Cost,Closing Value\n");
                for (Item item : itemRepository.findAll(null, null)) {
                    List<PurchaseLot> lots = purchaseLotRepository.findByItemOrderedChronologically(item.getItemId());
                    int totalPurchased = lots.stream().mapToInt(PurchaseLot::getPurchasedQuantity).sum();
                    int totalRemaining = lots.stream().mapToInt(PurchaseLot::getRemainingQuantity).sum();
                    int issuedQty = Math.max(0, totalPurchased - totalRemaining);
                    ValuationResultDto res = isLifo
                            ? valuationEngineService.simulateLifoWithStack(item, lots, issuedQty, false)
                            : valuationEngineService.simulateFifoWithQueue(item, lots, issuedQty, false);
                    for (LotConsumptionStepDto step : res.getSteps()) {
                        sb.append(escapeCsv(item.getItemName())).append(',')
                          .append(res.getMethod()).append(',')
                          .append(step.getLotId()).append(',')
                          .append(step.getPurchaseDate()).append(',')
                          .append(step.getUnitPrice()).append(',')
                          .append(step.getIssuedQuantity()).append(',')
                          .append(step.getRemainingQuantity()).append(',')
                          .append(step.getStepIssueCost()).append(',')
                          .append(step.getClosingValue()).append('\n');
                    }
                }
            }
            default -> throw new IllegalArgumentException("Unknown report type: " + reportType);
        }
        return sb.toString();
    }

    private String escapeCsv(String val) {
        if (val == null) return "";
        String cleaned = val.replace("\"", "\"\"");
        return "\"" + cleaned + "\"";
    }
}
