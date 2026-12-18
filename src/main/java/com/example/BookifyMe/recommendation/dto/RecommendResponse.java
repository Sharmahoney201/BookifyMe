package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RecommendResponse(
        List<RecommendationItem> items,
        String strategy,
        @JsonProperty("seeds_used") int seedsUsed,
        @JsonProperty("seeds_total") int seedsTotal
) {
}