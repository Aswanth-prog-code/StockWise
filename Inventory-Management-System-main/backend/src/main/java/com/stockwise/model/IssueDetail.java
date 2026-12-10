package com.stockwise.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public class IssueDetail {
    private Long detailId;
    private Long issueId;
    private Long lotId;
    private LocalDate lotPurchaseDate;
    private Integer issuedQuantity;
    private BigDecimal unitPrice;
    private BigDecimal subtotalCost;

    public Long getDetailId() { return detailId; }
    public void setDetailId(Long detailId) { this.detailId = detailId; }

    public Long getIssueId() { return issueId; }
    public void setIssueId(Long issueId) { this.issueId = issueId; }

    public Long getLotId() { return lotId; }
    public void setLotId(Long lotId) { this.lotId = lotId; }

    public LocalDate getLotPurchaseDate() { return lotPurchaseDate; }
    public void setLotPurchaseDate(LocalDate lotPurchaseDate) { this.lotPurchaseDate = lotPurchaseDate; }

    public Integer getIssuedQuantity() { return issuedQuantity; }
    public void setIssuedQuantity(Integer issuedQuantity) { this.issuedQuantity = issuedQuantity; }

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }

    public BigDecimal getSubtotalCost() { return subtotalCost; }
    public void setSubtotalCost(BigDecimal subtotalCost) { this.subtotalCost = subtotalCost; }
}
