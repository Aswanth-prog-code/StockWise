package com.stockwise.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> checkHealth() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", "Stockwise Spring Boot JDBC Backend");
        body.put("timestamp", Instant.now().toString());
        try (Connection conn = dataSource.getConnection()) {
            boolean valid = conn.isValid(2);
            DatabaseMetaData meta = conn.getMetaData();
            body.put("status", valid ? "UP" : "DOWN");
            body.put("databaseProduct", meta.getDatabaseProductName());
            body.put("databaseVersion", meta.getDatabaseProductVersion());
            body.put("jdbcDriver", meta.getDriverName());
            return ResponseEntity.ok(body);
        } catch (Exception ex) {
            body.put("status", "DOWN");
            body.put("error", ex.getMessage());
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }
    }
}
