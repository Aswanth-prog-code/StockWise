package com.stockwise.service;

import com.stockwise.dto.DashboardSummaryDto;
import com.stockwise.dto.DashboardSummaryDto.ItemDistributionDto;
import com.stockwise.dto.DashboardSummaryDto.ItemValuationCompareDto;
import com.stockwise.dto.ValuationComparisonDto;
import com.stockwise.model.Item;
import com.stockwise.model.PurchaseLot;
import com.stockwise.model.StockIssue;
import com.stockwise.repository.ItemRepository;
import com.stockwise.repository.PurchaseLotRepository;
import com.stockwise.repository.StockIssueRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

@Service
public class DashboardService {

    private final ItemRepository itemRepository;
    private final PurchaseLotRepository purchaseLotRepository;
    private final StockIssueRepository stockIssueRepository;
    private final ValuationEngineService valuationEngineService;

    public DashboardService(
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

    public DashboardSummaryDto getSummary() throws SQLException {
        List<Item> items = itemRepository.findAll(null, null);
        List<PurchaseLot> allLots = purchaseLotRepository.findAll(null, null);
        List<StockIssue> allIssues = stockIssueRepository.findAll(null);

        int totalAvailableStock = 0;
        BigDecimal totalFifoClosing = BigDecimal.ZERO;
        BigDecimal totalLifoClosing = BigDecimal.ZERO;

        List<ItemDistributionDto> distribution = new ArrayList<>();
        List<ItemValuationCompareDto> valuations = new ArrayList<>();
        List<Item> lowStockAlerts = new ArrayList<>();

        for (Item item : items) {
            int avail = item.getAvailableStock() != null ? item.getAvailableStock() : 0;
            totalAvailableStock += avail;

            ItemDistributionDto dist = new ItemDistributionDto();
            dist.setItemId(item.getItemId());
            dist.setItemName(item.getItemName());
            dist.setCategory(item.getCategory());
            dist.setAvailableQuantity(avail);
            distribution.add(dist);

            if (avail <= (item.getReorderLevel() != null ? item.getReorderLevel() : 10)) {
                lowStockAlerts.add(item);
            }

            List<PurchaseLot> itemLots = purchaseLotRepository.findByItemOrderedChronologically(item.getItemId());
            int totalPurchased = itemLots.stream().mapToInt(PurchaseLot::getPurchasedQuantity).sum();
            int totalIssuedForItem = Math.max(0, totalPurchased - avail);

            ValuationComparisonDto comp = valuationEngineService.compareMethods(item, itemLots, totalIssuedForItem);
            BigDecimal fifoVal = comp.getFifoResult().getClosingStockValue();
            BigDecimal lifoVal = comp.getLifoResult().getClosingStockValue();

            totalFifoClosing = totalFifoClosing.add(fifoVal);
            totalLifoClosing = totalLifoClosing.add(lifoVal);

            ItemValuationCompareDto valDto = new ItemValuationCompareDto();
            valDto.setItemId(item.getItemId());
            valDto.setItemName(item.getItemName());
            valDto.setFifoValue(fifoVal);
            valDto.setLifoValue(lifoVal);
            valuations.add(valDto);
        }

        DashboardSummaryDto summary = new DashboardSummaryDto();
        summary.setTotalItems(items.size());
        summary.setTotalAvailableStock(totalAvailableStock);
        summary.setTotalPurchaseLots(allLots.size());
        summary.setTotalStockIssues(allIssues.size());
        summary.setFifoClosingStockValue(totalFifoClosing);
        summary.setLifoClosingStockValue(totalLifoClosing);
        summary.setItemDistribution(distribution);
        summary.setItemValuations(valuations);
        summary.setRecentPurchases(purchaseLotRepository.findRecent(5));
        summary.setRecentIssues(stockIssueRepository.findRecent(5));
        summary.setLowStockAlerts(lowStockAlerts);
        return summary;
    }
}
