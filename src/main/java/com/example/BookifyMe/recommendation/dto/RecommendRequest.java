package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RecommendRequest(
        @JsonProperty("user_id") Long userId,
        int limit,
        @JsonProperty("exclude_book_ids") List<String> excludeBookIds,
        @JsonProperty("context_book_ids") List<String> contextBookIds,
        @JsonProperty("context_weights") Map<String, Double> contextWeights,
        @JsonProperty("favorite_genres") List<String> favoriteGenres
) {
}