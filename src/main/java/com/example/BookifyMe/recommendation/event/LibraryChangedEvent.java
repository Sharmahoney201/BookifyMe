package com.example.BookifyMe.recommendation.event;

/**
 * Published when a user's library-relevant data changes (shelf updates, genre
 * preferences, ratings). Listeners that talk to the recommender service should
 * handle it after the surrounding transaction commits.
 *
 * @param userId the user whose data changed
 * @param reason short label describing what changed (for logging)
 */
public record LibraryChangedEvent(Long userId, String reason) {
}
