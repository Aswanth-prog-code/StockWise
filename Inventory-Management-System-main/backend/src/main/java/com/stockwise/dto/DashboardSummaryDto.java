package com.stockwise.dto;

import com.stockwise.model.Item;
import com.stockwise.model.PurchaseLot;
import com.stockwise.model.StockIssue;

import java.math.BigDecimal;
import java.util.List;

public class DashboardSummaryDto {
    private int totalItems;
    private int totalAvailableStock;
    private int totalPurchaseLots;
    private int totalStockIssues;
    private BigDecimal fifoClosingStockValue;
    private BigDecimal lifoClosingStockValue;
    private List<ItemDistributionDto> itemDistribution;
    private List<ItemValuationCompareDto> itemValuations;
    private List<PurchaseLot> recentPurchases;
    private List<StockIssue> recentIssues;
    private List<Item> lowStockAlerts;

    public int getTotalItems() { return totalItems; }
    public void setTotalItems(int totalItems) { this.totalItems = totalItems; }

    public int getTotalAvailableStock() { return totalAvailableStock; }
    public void setTotalAvailableStock(int totalAvailableStock) { this.totalAvailableStock = totalAvailableStock; }

    public int getTotalPurchaseLots() { return totalPurchaseLots; }
    public void setTotalPurchaseLots(int totalPurchaseLots) { this.totalPurchaseLots = totalPurchaseLots; }

    public int getTotalStockIssues() { return totalStockIssues; }
    public void setTotalStockIssues(int totalStockIssues) { this.totalStockIssues = totalStockIssues; }

    public BigDecimal getFifoClosingStockValue() { return fifoClosingStockValue; }
    public void setFifoClosingStockValue(BigDecimal fifoClosingStockValue) { this.fifoClosingStockValue = fifoClosingStockValue; }

    public BigDecimal getLifoClosingStockValue() { return lifoClosingStockValue; }
    public void setLifoClosingStockValue(BigDecimal lifoClosingStockValue) { this.lifoClosingStockValue = lifoClosingStockValue; }

    public List<ItemDistributionDto> getItemDistribution() { return itemDistribution; }
    public void setItemDistribution(List<ItemDistributionDto> itemDistribution) { this.itemDistribution = itemDistribution; }

    public List<ItemValuationCompareDto> getItemValuations() { return itemValuations; }
    public void setItemValuations(List<ItemValuationCompareDto> itemValuations) { this.itemValuations = itemValuations; }

    public List<PurchaseLot> getRecentPurchases() { return recentPurchases; }
    public void setRecentPurchases(List<PurchaseLot> recentPurchases) { this.recentPurchases = recentPurchases; }

    public List<StockIssue> getRecentIssues() { return recentIssues; }
    public void setRecentIssues(List<StockIssue> recentIssues) { this.recentIssues = recentIssues; }

    public List<Item> getLowStockAlerts() { return lowStockAlerts; }
    public void setLowStockAlerts(List<Item> lowStockAlerts) { this.lowStockAlerts = lowStockAlerts; }

    public static class ItemDistributionDto {
        private Long itemId;
        private String itemName;
        private String category;
        private int availableQuantity;

        public Long getItemId() { return itemId; }
        public void setItemId(Long itemId) { this.itemId = itemId; }
        public String getItemName() { return itemName; }
        public void setItemName(String itemName) { this.itemName = itemName; }
        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        public int getAvailableQuantity() { return availableQuantity; }
        public void setAvailableQuantity(int availableQuantity) { this.availableQuantity = availableQuantity; }
    }

    public static class ItemValuationCompareDto {
        private Long itemId;
        private String itemName;
        private BigDecimal fifoValue;
        private BigDecimal lifoValue;

        public Long getItemId() { return itemId; }
        public void setItemId(Long itemId) { this.itemId = itemId; }
        public String getItemName() { return itemName; }
        public void setItemName(String itemName) { this.itemName = itemName; }
        public BigDecimal getFifoValue() { return fifoValue; }
        public void setFifoValue(BigDecimal fifoValue) { this.fifoValue = fifoValue; }
        public BigDecimal getLifoValue() { return lifoValue; }
        public void setLifoValue(BigDecimal lifoValue) { this.lifoValue = lifoValue; }
    }
}
