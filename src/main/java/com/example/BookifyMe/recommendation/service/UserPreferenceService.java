package com.example.BookifyMe.recommendation.service;

import com.example.BookifyMe.model.User;
import com.example.BookifyMe.recommendation.dto.GenresRequest;
import com.example.BookifyMe.recommendation.dto.GenresResponse;
import com.example.BookifyMe.recommendation.event.LibraryChangedEvent;
import com.example.BookifyMe.recommendation.model.UserPreference;
import com.example.BookifyMe.recommendation.repository.UserPreferenceRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Stores and validates the user's favorite genres. These solve the cold-start
 * problem for recommendations and are used when the user has no shelved books yet.
 */
@Service
public class UserPreferenceService {

    /** Genres offered on the Categories page / onboarding picker (must match the frontend). */
    public static final List<String> ALLOWED_GENRES = List.of(
            "Fantasy",
            "Science Fiction",
            "Mystery",
            "Romance",
            "History",
            "Technology",
            "Biography",
            "Cooking"
    );

    private final UserPreferenceRepository preferenceRepository;
    private final ApplicationEventPublisher eventPublisher;

    public UserPreferenceService(
            UserPreferenceRepository preferenceRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.preferenceRepository = preferenceRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public GenresResponse getGenres(Long userId) {
        return preferenceRepository.findByUserId(userId)
                .map(preference -> new GenresResponse(
                        ordered(preference.getFavoriteGenres()),
                        preference.isOnboardingDone()))
                .orElseGet(() -> new GenresResponse(List.of(), false));
    }

    /** Favorite genres in canonical order (empty when the user has no preferences yet). */
    @Transactional(readOnly = true)
    public List<String> getFavoriteGenres(Long userId) {
        return preferenceRepository.findByUserId(userId)
                .map(preference -> ordered(preference.getFavoriteGenres()))
                .orElse(List.of());
    }

    /**
     * Updates the genre preferences. Fields left {@code null} in the request keep their
     * current value, so this can be used both by the onboarding picker and by later edits.
     */
    @Transactional
    public GenresResponse updateGenres(User user, GenresRequest request) {
        if (request == null || (request.genres() == null && request.onboardingDone() == null)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Provide genres and/or onboardingDone.");
        }

        UserPreference preference = preferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    UserPreference created = new UserPreference();
                    created.setUser(user);
                    return created;
                });

        if (request.genres() != null) {
            List<String> cleaned = normalizeGenres(request.genres());
            List<String> current = preference.getFavoriteGenres();
            current.clear();
            current.addAll(cleaned);
        }

        if (request.onboardingDone() != null) {
            preference.setOnboardingDone(request.onboardingDone());
        }

        UserPreference saved = preferenceRepository.save(preference);
        eventPublisher.publishEvent(new LibraryChangedEvent(user.getId(), "genres"));

        return new GenresResponse(ordered(saved.getFavoriteGenres()), saved.isOnboardingDone());
    }

    /** Validates, de-duplicates and canonicalizes the requested genre names. */
    private List<String> normalizeGenres(List<String> genres) {
        Set<String> unique = new LinkedHashSet<>();
        for (String genre : genres) {
            if (genre == null || genre.isBlank()) {
                continue;
            }
            String canonical = canonicalGenre(genre);
            if (canonical == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Unknown genre: " + genre.trim());
            }
            unique.add(canonical);
        }
        return List.copyOf(unique);
    }

    private static String canonicalGenre(String raw) {
        String trimmed = raw.trim();
        for (String allowed : ALLOWED_GENRES) {
            if (allowed.equalsIgnoreCase(trimmed)) {
                return allowed;
            }
        }
        return null;
    }

    /** Returns the stored genres in the same order as {@link #ALLOWED_GENRES}. */
    private static List<String> ordered(List<String> genres) {
        if (genres == null || genres.isEmpty()) {
            return List.of();
        }
        return ALLOWED_GENRES.stream().filter(genres::contains).toList();
    }
}
