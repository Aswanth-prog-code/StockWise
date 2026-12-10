package com.stockwise.dto;

import java.math.BigDecimal;

public class ValuationComparisonDto {
    private Long itemId;
    private String itemName;
    private int evaluatedIssueQuantity;
    private ValuationResultDto fifoResult;
    private ValuationResultDto lifoResult;
    private BigDecimal issueCostDifference;
    private BigDecimal closingValueDifference;

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }

    public int getEvaluatedIssueQuantity() { return evaluatedIssueQuantity; }
    public void setEvaluatedIssueQuantity(int evaluatedIssueQuantity) { this.evaluatedIssueQuantity = evaluatedIssueQuantity; }

    public ValuationResultDto getFifoResult() { return fifoResult; }
    public void setFifoResult(ValuationResultDto fifoResult) { this.fifoResult = fifoResult; }

    public ValuationResultDto getLifoResult() { return lifoResult; }
    public void setLifoResult(ValuationResultDto lifoResult) { this.lifoResult = lifoResult; }

    public BigDecimal getIssueCostDifference() { return issueCostDifference; }
    public void setIssueCostDifference(BigDecimal issueCostDifference) { this.issueCostDifference = issueCostDifference; }

    public BigDecimal getClosingValueDifference() { return closingValueDifference; }
    public void setClosingValueDifference(BigDecimal closingValueDifference) { this.closingValueDifference = closingValueDifference; }
}
