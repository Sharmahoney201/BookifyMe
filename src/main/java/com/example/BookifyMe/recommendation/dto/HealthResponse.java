package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record HealthResponse(
        String status,
        @JsonProperty("dataset_titles") Integer datasetTitles,
        @JsonProperty("catalog_books") Integer catalogBooks
) {
}