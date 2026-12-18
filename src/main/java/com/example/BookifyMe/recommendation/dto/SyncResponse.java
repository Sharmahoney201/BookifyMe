package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SyncResponse(
        String status,
        Stats stats
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Stats(
            @JsonProperty("catalog_books") int catalogBooks,
            @JsonProperty("matched_books") int matchedBooks,
            @JsonProperty("match_rate") double matchRate,
            List<Example> examples
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Example(
            @JsonProperty("book_id") String bookId,
            String title,
            @JsonProperty("dataset_title") String datasetTitle,
            double score
    ) {
    }
}