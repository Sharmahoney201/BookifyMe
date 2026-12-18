package com.example.BookifyMe.recommendation.client;

/**
 * Thrown when the Python recommender cannot be reached, times out, or answers
 * with an error. Callers catch this and fall back to a non-ML strategy.
 */
public class RecommendationUnavailableException extends RuntimeException {

    public RecommendationUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

    public RecommendationUnavailableException(String message) {
        super(message);
    }
}