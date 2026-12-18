package com.example.BookifyMe.recommendation.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
@EnableConfigurationProperties(RecommendationProperties.class)
public class RecommendationConfig {

    /** Fast client for interactive recommendation calls (short read timeout -> quick fallback). */
    @Bean
    public RestClient recommendationRestClient(RecommendationProperties properties) {
        return buildClient(properties, properties.readTimeout());
    }

    /** Patient client for snapshot sync, which can take ~10-15 s on the Python side. */
    @Bean
    public RestClient recommendationSyncRestClient(RecommendationProperties properties) {
        return buildClient(properties, properties.syncReadTimeout());
    }

    private RestClient buildClient(RecommendationProperties properties, Duration readTimeout) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(properties.connectTimeout());
        requestFactory.setReadTimeout(readTimeout);

        return RestClient.builder()
                .baseUrl(properties.baseUrl())
                .requestFactory(requestFactory)
                .defaultHeader("X-Internal-Key", properties.internalKey())
                .build();
    }
}