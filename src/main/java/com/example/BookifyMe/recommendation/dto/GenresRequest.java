package com.example.BookifyMe.recommendation.dto;

import java.util.List;

/**
 * Body for PUT /api/users/me/genres.
 * Both fields are optional: omitted fields keep their current value.
 *
 * @param genres          chosen genres (validated against the known genre list)
 * @param onboardingDone  true once the user saved or skipped the genre picker
 */
public record GenresRequest(List<String> genres, Boolean onboardingDone) {
}
