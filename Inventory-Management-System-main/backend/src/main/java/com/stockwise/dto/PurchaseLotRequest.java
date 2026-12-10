package com.stockwise.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public class PurchaseLotRequest {

    @NotNull(message = "Item ID is required")
    private Long itemId;

    @NotNull(message = "Purchase date is required")
    private LocalDate purchaseDate;

    @NotNull(message = "Purchased quantity is required")
    @Min(value = 1, message = "Purchased quantity must be at least 1")
    private Integer purchasedQuantity;

    @NotNull(message = "Unit purchase price is required")
    @DecimalMin(value = "0.00", message = "Unit purchase price cannot be negative")
    private BigDecimal unitPurchasePrice;

    public Long getItemId() { return itemId; }
    public void setItemId(Long itemId) { this.itemId = itemId; }

    public LocalDate getPurchaseDate() { return purchaseDate; }
    public void setPurchaseDate(LocalDate purchaseDate) { this.purchaseDate = purchaseDate; }

    public Integer getPurchasedQuantity() { return purchasedQuantity; }
    public void setPurchasedQuantity(Integer purchasedQuantity) { this.purchasedQuantity = purchasedQuantity; }

    public BigDecimal getUnitPurchasePrice() { return unitPurchasePrice; }
    public void setUnitPurchasePrice(BigDecimal unitPurchasePrice) { this.unitPurchasePrice = unitPurchasePrice; }
}
