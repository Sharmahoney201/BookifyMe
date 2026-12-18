package com.example.BookifyMe.recommendation.dto;

import java.util.List;

/**
 * Response for GET/PUT /api/users/me/genres.
 *
 * @param genres          favorite genres in canonical order
 * @param onboardingDone  whether the user has finished or skipped the genre picker
 */
public record GenresResponse(List<String> genres, boolean onboardingDone) {
}
