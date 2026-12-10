package com.stockwise.service;

import com.stockwise.dto.PurchaseLotRequest;
import com.stockwise.model.PurchaseLot;
import com.stockwise.repository.PurchaseLotRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;

@Service
public class PurchaseLotService {

    private final PurchaseLotRepository purchaseLotRepository;
    private final ItemService itemService;

    public PurchaseLotService(PurchaseLotRepository purchaseLotRepository, ItemService itemService) {
        this.purchaseLotRepository = purchaseLotRepository;
        this.itemService = itemService;
    }

    public List<PurchaseLot> getLots(Long itemId, String search) throws SQLException {
        return purchaseLotRepository.findAll(itemId, search);
    }

    public List<PurchaseLot> getLotsForItemChronological(Long itemId) throws SQLException {
        itemService.getItemById(itemId);
        return purchaseLotRepository.findByItemOrderedChronologically(itemId);
    }

    public PurchaseLot createLot(PurchaseLotRequest req) throws SQLException {
        itemService.getItemById(req.getItemId());

        BigDecimal totalCost = req.getUnitPurchasePrice()
                .multiply(BigDecimal.valueOf(req.getPurchasedQuantity()));

        PurchaseLot lot = new PurchaseLot();
        lot.setItemId(req.getItemId());
        lot.setPurchaseDate(req.getPurchaseDate());
        lot.setPurchasedQuantity(req.getPurchasedQuantity());
        lot.setUnitPurchasePrice(req.getUnitPurchasePrice());
        lot.setTotalPurchaseCost(totalCost);
        lot.setRemainingQuantity(req.getPurchasedQuantity());

        return purchaseLotRepository.create(lot);
    }
}
