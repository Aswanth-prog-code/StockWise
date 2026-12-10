package com.stockwise.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class LotConsumptionStepDto {
    private int orderIndex;
    private Long lotId;
    private LocalDate purchaseDate;
    private int originalQuantity;
    private int availableBeforeIssue;
    private int issuedQuantity;
    private int remainingQuantity;
    private BigDecimal unitPrice;
    private BigDecimal stepIssueCost;
    private BigDecimal closingValue;
    private String operationNote;

    public int getOrderIndex() { return orderIndex; }
    public void setOrderIndex(int orderIndex) { this.orderIndex = orderIndex; }

    public Long getLotId() { return lotId; }
    public void setLotId(Long lotId) { this.lotId = lotId; }

    public LocalDate getPurchaseDate() { return purchaseDate; }
    public void setPurchaseDate(LocalDate purchaseDate) { this.purchaseDate = purchaseDate; }

    public int getOriginalQuantity() { return originalQuantity; }
    public void setOriginalQuantity(int originalQuantity) { this.originalQuantity = originalQuantity; }

    public int getAvailableBeforeIssue() { return availableBeforeIssue; }
    public void setAvailableBeforeIssue(int availableBeforeIssue) { this.availableBeforeIssue = availableBeforeIssue; }

    public int getIssuedQuantity() { return issuedQuantity; }
    public void setIssuedQuantity(int issuedQuantity) { this.issuedQuantity = issuedQuantity; }

    public int getRemainingQuantity() { return remainingQuantity; }
    public void setRemainingQuantity(int remainingQuantity) { this.remainingQuantity = remainingQuantity; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }

    public BigDecimal getStepIssueCost() { return stepIssueCost; }
    public void setStepIssueCost(BigDecimal stepIssueCost) { this.stepIssueCost = stepIssueCost; }

    public BigDecimal getClosingValue() { return closingValue; }
    public void setClosingValue(BigDecimal closingValue) { this.closingValue = closingValue; }

    public String getOperationNote() { return operationNote; }
    public void setOperationNote(String operationNote) { this.operationNote = operationNote; }
}
