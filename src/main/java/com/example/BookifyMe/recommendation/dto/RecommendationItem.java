package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RecommendationItem(
        @JsonProperty("book_id") String bookId,
        String title,
        List<String> authors,
        double score,
        String reason,
        @JsonProperty("seed_title") String seedTitle,
        @JsonProperty("dataset_title") String datasetTitle
) {
}