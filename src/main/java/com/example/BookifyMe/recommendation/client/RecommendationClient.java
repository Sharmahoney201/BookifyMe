package com.example.BookifyMe.recommendation.client;

import com.example.BookifyMe.recommendation.dto.HealthResponse;
import com.example.BookifyMe.recommendation.dto.RecommendRequest;
import com.example.BookifyMe.recommendation.dto.RecommendResponse;
import com.example.BookifyMe.recommendation.dto.SimilarRequest;
import com.example.BookifyMe.recommendation.dto.SimilarResponse;
import com.example.BookifyMe.recommendation.dto.SyncRequest;
import com.example.BookifyMe.recommendation.dto.SyncResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Thin HTTP wrapper around the Python recommender.
 * Every failure (connection refused, timeout, 4xx/5xx) becomes
 * {@link RecommendationUnavailableException} so callers can fall back.
 */
@Component
public class RecommendationClient {

    private static final Logger log = LoggerFactory.getLogger(RecommendationClient.class);

    private final RestClient restClient;
    private final RestClient syncRestClient;

    public RecommendationClient(
            @Qualifier("recommendationRestClient") RestClient restClient,
            @Qualifier("recommendationSyncRestClient") RestClient syncRestClient
    ) {
        this.restClient = restClient;
        this.syncRestClient = syncRestClient;
    }

    public HealthResponse health() {
        try {
            HealthResponse response = restClient.get()
                    .uri("/health")
                    .retrieve()
                    .body(HealthResponse.class);
            if (response == null) {
                throw new RecommendationUnavailableException("Recommender returned an empty /health response");
            }
            return response;
        } catch (RestClientException ex) {
            throw unavailable("health", ex);
        }
    }

    public SyncResponse sync(SyncRequest request) {
        try {
            SyncResponse response = syncRestClient.post()
                    .uri("/internal/sync")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(SyncResponse.class);
            if (response == null) {
                throw new RecommendationUnavailableException("Recommender returned an empty /internal/sync response");
            }
            return response;
        } catch (RestClientException ex) {
            throw unavailable("sync", ex);
        }
    }

    public SimilarResponse similar(SimilarRequest request) {
        try {
            SimilarResponse response = restClient.post()
                    .uri("/internal/similar")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(SimilarResponse.class);
            if (response == null) {
                throw new RecommendationUnavailableException("Recommender returned an empty /internal/similar response");
            }
            return response;
        } catch (RestClientException ex) {
            throw unavailable("similar", ex);
        }
    }

    public RecommendResponse recommend(RecommendRequest request) {
        try {
            RecommendResponse response = restClient.post()
                    .uri("/internal/recommend")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(RecommendResponse.class);
            if (response == null) {
                throw new RecommendationUnavailableException("Recommender returned an empty /internal/recommend response");
            }
            return response;
        } catch (RestClientException ex) {
            throw unavailable("recommend", ex);
        }
    }

    private RecommendationUnavailableException unavailable(String operation, RestClientException ex) {
        log.warn("Recommender call '{}' failed: {}", operation, ex.getMessage());
        return new RecommendationUnavailableException(
                "Recommender call '" + operation + "' failed: " + ex.getMessage(), ex);
    }
}