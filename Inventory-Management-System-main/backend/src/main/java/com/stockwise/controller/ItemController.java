package com.stockwise.controller;

import com.stockwise.dto.ItemRequest;
import com.stockwise.model.Item;
import com.stockwise.service.ItemService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.List;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    private final ItemService itemService;

    public ItemController(ItemService itemService) {
        this.itemService = itemService;
    }

    @GetMapping
    public ResponseEntity<List<Item>> listItems(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category
    ) throws SQLException {
        return ResponseEntity.ok(itemService.getAllItems(search, category));
    }

    @GetMapping("/categories")
    public ResponseEntity<List<String>> listCategories() throws SQLException {
        return ResponseEntity.ok(itemService.getCategories());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Item> getItem(@PathVariable Long id) throws SQLException {
        return ResponseEntity.ok(itemService.getItemById(id));
    }

    @PostMapping
    public ResponseEntity<Item> createItem(@Valid @RequestBody ItemRequest request) throws SQLException {
        return ResponseEntity.status(HttpStatus.CREATED).body(itemService.createItem(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Item> updateItem(
            @PathVariable Long id,
            @Valid @RequestBody ItemRequest request
    ) throws SQLException {
        return ResponseEntity.ok(itemService.updateItem(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) throws SQLException {
        itemService.deleteItem(id);
        return ResponseEntity.noContent().build();
    }
}
