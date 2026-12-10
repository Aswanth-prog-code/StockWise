package com.stockwise.service;

import com.stockwise.config.GlobalExceptionHandler.ResourceNotFoundException;
import com.stockwise.dto.ItemRequest;
import com.stockwise.model.Item;
import com.stockwise.repository.ItemRepository;
import org.springframework.stereotype.Service;

import java.sql.SQLException;
import java.util.List;

@Service
public class ItemService {

    private final ItemRepository itemRepository;

    public ItemService(ItemRepository itemRepository) {
        this.itemRepository = itemRepository;
    }

    public List<Item> getAllItems(String search, String category) throws SQLException {
        return itemRepository.findAll(search, category);
    }

    public Item getItemById(Long itemId) throws SQLException {
        return itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with ID: " + itemId));
    }

    public Item createItem(ItemRequest req) throws SQLException {
        Item item = new Item();
        item.setItemName(req.getItemName().trim());
        item.setCategory(req.getCategory().trim());
        item.setDescription(req.getDescription() != null ? req.getDescription().trim() : "");
        item.setUnit(req.getUnit().trim());
        item.setReorderLevel(req.getReorderLevel() != null ? req.getReorderLevel() : 10);
        return itemRepository.create(item);
    }

    public Item updateItem(Long itemId, ItemRequest req) throws SQLException {
        Item item = new Item();
        item.setItemName(req.getItemName().trim());
        item.setCategory(req.getCategory().trim());
        item.setDescription(req.getDescription() != null ? req.getDescription().trim() : "");
        item.setUnit(req.getUnit().trim());
        item.setReorderLevel(req.getReorderLevel() != null ? req.getReorderLevel() : 10);
        return itemRepository.update(itemId, item)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found with ID: " + itemId));
    }

    public void deleteItem(Long itemId) throws SQLException {
        boolean deleted = itemRepository.deleteById(itemId);
        if (!deleted) {
            throw new ResourceNotFoundException("Item not found with ID: " + itemId);
        }
    }

    public List<String> getCategories() throws SQLException {
        return itemRepository.findAllCategories();
    }
}
