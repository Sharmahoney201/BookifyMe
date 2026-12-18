package com.example.BookifyMe.recommendation.controller;

import com.example.BookifyMe.model.User;
import com.example.BookifyMe.recommendation.dto.RecommendationFeed;
import com.example.BookifyMe.recommendation.service.RecommendationService;
import com.example.BookifyMe.service.UserService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Public recommendation endpoints: /popular, /similar/{googleBookId}.
 * Authenticated endpoints: /home, /for-you (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {

    private final RecommendationService recommendationService;
    private final UserService userService;

    public RecommendationController(
            RecommendationService recommendationService,
            UserService userService
    ) {
        this.recommendationService = recommendationService;
        this.userService = userService;
    }

    @GetMapping("/popular")
    public RecommendationFeed popular(
            @RequestParam(defaultValue = "12") int limit
    ) {
        return recommendationService.popular(limit);
    }

    @GetMapping("/similar/{googleBookId}")
    public RecommendationFeed similar(
            @PathVariable String googleBookId,
            @RequestParam(defaultValue = "8") int limit,
            @RequestParam(required = false) List<String> exclude
    ) {
        return recommendationService.similar(googleBookId, limit, exclude);
    }

    @GetMapping("/home")
    public RecommendationFeed home(
            @RequestHeader("Authorization") String auth,
            @RequestParam(defaultValue = "12") int limit
    ) {
        User user = userService.getUserFromToken(auth);
        return recommendationService.home(user.getId(), limit);
    }

    @GetMapping("/for-you")
    public RecommendationFeed forYou(
            @RequestHeader("Authorization") String auth,
            @RequestParam(defaultValue = "24") int limit
    ) {
        User user = userService.getUserFromToken(auth);
        return recommendationService.forYou(user.getId(), limit);
    }
}