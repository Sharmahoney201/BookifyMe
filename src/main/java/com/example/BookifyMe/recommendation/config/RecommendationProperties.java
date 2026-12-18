package com.example.BookifyMe.recommendation.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "recommender")
public record RecommendationProperties(
        String baseUrl,
        String internalKey,
        Duration connectTimeout,
        Duration readTimeout,
        Duration syncReadTimeout,
        Duration cacheTtl,
        boolean syncOnStartup
) {
    public RecommendationProperties {
        if (baseUrl == null || baseUrl.isBlank()) {
            baseUrl = "http://localhost:8000";
        }
        if (internalKey == null) {
            internalKey = "";
        }
        if (connectTimeout == null) {
            connectTimeout = Duration.ofMillis(1500);
        }
        if (readTimeout == null) {
            readTimeout = Duration.ofSeconds(4);
        }
        if (syncReadTimeout == null) {
            syncReadTimeout = Duration.ofSeconds(30);
        }
        if (cacheTtl == null) {
            cacheTtl = Duration.ofMinutes(5);
        }
    }
}