package com.example.BookifyMe.recommendation.controller;

import com.example.BookifyMe.recommendation.client.RecommendationClient;
import com.example.BookifyMe.recommendation.client.RecommendationUnavailableException;
import com.example.BookifyMe.recommendation.dto.HealthResponse;
import com.example.BookifyMe.recommendation.dto.SyncResponse;
import com.example.BookifyMe.recommendation.service.RecommendationSyncService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Dev/ops endpoints to verify the Java -> Python bridge.
 * Both require a logged-in user (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/recommendations")
public class RecommendationSyncController {

    private final RecommendationSyncService syncService;
    private final RecommendationClient client;

    public RecommendationSyncController(
            RecommendationSyncService syncService,
            RecommendationClient client
    ) {
        this.syncService = syncService;
        this.client = client;
    }

    /** Force a synchronous snapshot push right now. Returns 503 if Python is unreachable. */
    @PostMapping("/sync")
    public ResponseEntity<?> sync() {
        try {
            SyncResponse response = syncService.syncNow();
            return ResponseEntity.ok(response);
        } catch (RecommendationUnavailableException ex) {
            return unavailable(ex);
        }
    }

    /** Proxies Python's /health so you can check connectivity from Java. */
    @GetMapping("/health")
    public ResponseEntity<?> health() {
        try {
            HealthResponse response = client.health();
            return ResponseEntity.ok(response);
        } catch (RecommendationUnavailableException ex) {
            return unavailable(ex);
        }
    }

    private ResponseEntity<Map<String, Object>> unavailable(RecommendationUnavailableException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "status", "unavailable",
                "message", String.valueOf(ex.getMessage())
        ));
    }
}