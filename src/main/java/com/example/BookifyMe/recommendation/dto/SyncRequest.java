package com.example.BookifyMe.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record SyncRequest(
        List<BookSnapshot> books,
        List<InteractionSnapshot> interactions,
        List<UserSnapshot> users
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record BookSnapshot(
            @JsonProperty("book_id") String bookId,
            String title,
            List<String> authors,
            List<String> categories,
            String description,
            @JsonProperty("average_rating") Double averageRating,
            @JsonProperty("page_count") Integer pageCount
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record InteractionSnapshot(
            @JsonProperty("user_id") Long userId,
            @JsonProperty("book_id") String bookId,
            double weight,
            @JsonProperty("updated_at") String updatedAt
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record UserSnapshot(
            @JsonProperty("user_id") Long userId,
            @JsonProperty("favorite_genres") List<String> favoriteGenres
    ) {
    }
}