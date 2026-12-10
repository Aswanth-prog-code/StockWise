package com.stockwise.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

public class StockIssueRequest {

    @NotNull(message = "Item ID is required")
    private Long itemId;

    @NotNull(message = "Issue date is required")
    private LocalDate issueDate;

    @NotNull(message = "Issue quantity is required")
    @Min(value = 1, message = "Issue quantity must be at least 1")
    private Integer issueQuantity;

    @NotBlank(message = "Issue method is required")
    @Pattern(regexp = "FIFO|LIFO", message = "Issue method must be FIFO or LIFO")
    private String issueMethod;

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public LocalDate getIssueDate() { return issueDate; }
    public void setIssueDate(LocalDate issueDate) { this.issueDate = issueDate; }

    public Integer getIssueQuantity() { return issueQuantity; }
    public void setIssueQuantity(Integer issueQuantity) { this.issueQuantity = issueQuantity; }

    public String getIssueMethod() { return issueMethod; }
    public void setIssueMethod(String issueMethod) { this.issueMethod = issueMethod; }
}
