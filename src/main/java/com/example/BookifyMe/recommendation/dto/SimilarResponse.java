package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SimilarResponse(
        List<RecommendationItem> items,
        String strategy,
        @JsonProperty("matched_dataset_title") String matchedDatasetTitle,
        @JsonProperty("match_score") double matchScore,
        @JsonProperty("match_source") String matchSource
) {
}