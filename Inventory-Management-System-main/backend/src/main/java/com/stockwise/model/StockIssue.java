package com.stockwise.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class StockIssue {
    private Long issueId;
    private Long itemId;
    private String itemName;
    private LocalDate issueDate;
    private Integer issueQuantity;
    private String issueMethod;
    private BigDecimal totalIssueCost;
    private LocalDateTime createdAt;
    private List<IssueDetail> details;

    public Long getIssueId() { return issueId; }
    public void setIssueId(Long issueId) { this.issueId = issueId; }

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }

    public LocalDate getIssueDate() { return issueDate; }
    public void setIssueDate(LocalDate issueDate) { this.issueDate = issueDate; }

    public Integer getIssueQuantity() { return issueQuantity; }
    public void setIssueQuantity(Integer issueQuantity) { this.issueQuantity = issueQuantity; }

    public String getIssueMethod() { return issueMethod; }
    public void setIssueMethod(String issueMethod) { this.issueMethod = issueMethod; }

    public BigDecimal getTotalIssueCost() { return totalIssueCost; }
    public void setTotalIssueCost(BigDecimal totalIssueCost) { this.totalIssueCost = totalIssueCost; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public List<IssueDetail> getDetails() { return details; }
    public void setDetails(List<IssueDetail> details) { this.details = details; }
}
