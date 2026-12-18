package com.example.BookifyMe.recommendation.dto;

import java.util.List;
import java.util.Map;

/** Response shape shared by all /api/recommendations endpoints. */
public record RecommendationFeed(
        String strategy,
        List<Map<String, Object>> items
) {
}