package com.stockwise.controller;

import com.stockwise.service.ReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/{type}/csv")
    public ResponseEntity<byte[]> exportCsv(@PathVariable String type) throws SQLException {
        String csv = reportService.generateCsv(type);
        byte[] bytes = csv.getBytes(StandardCharsets.UTF_8);
        String filename = "stockwise-" + type.toLowerCase() + "-report.csv";

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(bytes);
    }
}
