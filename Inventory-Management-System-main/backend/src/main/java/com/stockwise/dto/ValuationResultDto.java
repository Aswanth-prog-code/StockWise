package com.stockwise.dto;

import java.math.BigDecimal;
import java.util.List;

public class ValuationResultDto {
    private String method;
    private String dataStructure;
    private Long itemId;
    private String itemName;
    private int requestedIssueQuantity;
    private int totalOriginalQuantity;
    private BigDecimal totalOriginalCost;
    private BigDecimal totalIssueCost;
    private int closingStockQuantity;
    private BigDecimal closingStockValue;
    private List<LotConsumptionStepDto> steps;
    private List<String> algorithmTrace;

    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }

    public String getDataStructure() { return dataStructure; }
    public void setDataStructure(String dataStructure) { this.dataStructure = dataStructure; }

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }

    public int getRequestedIssueQuantity() { return requestedIssueQuantity; }
    public void setRequestedIssueQuantity(int requestedIssueQuantity) { this.requestedIssueQuantity = requestedIssueQuantity; }

    public int getTotalOriginalQuantity() { return totalOriginalQuantity; }
    public void setTotalOriginalQuantity(int totalOriginalQuantity) { this.totalOriginalQuantity = totalOriginalQuantity; }

    public BigDecimal getTotalOriginalCost() { return totalOriginalCost; }
    public void setTotalOriginalCost(BigDecimal totalOriginalCost) { this.totalOriginalCost = totalOriginalCost; }

    public BigDecimal getTotalIssueCost() { return totalIssueCost; }
    public void setTotalIssueCost(BigDecimal totalIssueCost) { this.totalIssueCost = totalIssueCost; }

    public int getClosingStockQuantity() { return closingStockQuantity; }
    public void setClosingStockQuantity(int closingStockQuantity) { this.closingStockQuantity = closingStockQuantity; }

    public BigDecimal getClosingStockValue() { return closingStockValue; }
    public void setClosingStockValue(BigDecimal closingStockValue) { this.closingStockValue = closingStockValue; }

    public List<LotConsumptionStepDto> getSteps() { return steps; }
    public void setSteps(List<LotConsumptionStepDto> steps) { this.steps = steps; }

    public List<String> getAlgorithmTrace() { return algorithmTrace; }
    public void setAlgorithmTrace(List<String> algorithmTrace) { this.algorithmTrace = algorithmTrace; }
}
