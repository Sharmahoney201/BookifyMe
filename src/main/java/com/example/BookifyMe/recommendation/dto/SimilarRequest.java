package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SimilarRequest(
        @JsonProperty("book_id") String bookId,
        String title,
        List<String> authors,
        int limit,
        @JsonProperty("exclude_book_ids") List<String> excludeBookIds
) {
}