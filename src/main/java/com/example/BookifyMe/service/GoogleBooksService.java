package com.example.BookifyMe.service;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.repository.BookRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GoogleBooksService {

    private static final Logger log = LoggerFactory.getLogger(GoogleBooksService.class);
    private static final int GOOGLE_MAX_RESULTS = 40;

    @Value("${google.books.api.key}")
    private String apiKey;

    @Value("${google.books.base.url}")
    private String baseUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final BookRepository bookRepository;

    public GoogleBooksService(BookRepository bookRepository) {
        this.bookRepository = bookRepository;
    }

    /** Kept so any existing callers still work. */
    public Map<String, Object> searchBooks(String query, int limit) {
        return searchBooks(query, limit, null, null, null);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> searchBooks(String query, int limit,
                                           String orderBy, String printType, String langRestrict) {

        if (query == null || query.isBlank()) {
            return Map.of("items", List.of());
        }

        int safeLimit = Math.max(1, Math.min(limit, GOOGLE_MAX_RESULTS));

        // Build the URL safely: every value is encoded properly
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(baseUrl)
                .queryParam("q", query.trim())
                .queryParam("maxResults", safeLimit);
                if (apiKey != null && !apiKey.isBlank()) {
    builder.queryParam("key", apiKey);
}

        if (isOneOf(orderBy, "relevance", "newest")) {
            builder.queryParam("orderBy", orderBy);
        }
        if (isOneOf(printType, "all", "books", "magazines")) {
            builder.queryParam("printType", printType);
        }
        if (langRestrict != null && langRestrict.matches("[a-z]{2}")) {
            builder.queryParam("langRestrict", langRestrict);
        }

        URI uri = builder.encode().build().toUri();

        Map<String, Object> googleResponse;
        try {
            googleResponse = restTemplate.getForObject(uri, Map.class);
        } catch (RestClientException e) {
            log.warn("Google Books request failed for query '{}': {}", query, maskKey(e.getMessage()));
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Book search is unavailable right now. Please try again.");
        }

        if (googleResponse == null || !(googleResponse.get("items") instanceof List<?>)) {
            return Map.of("items", List.of());
        }

        List<Map<String, Object>> items = (List<Map<String, Object>>) googleResponse.get("items");

        // Save new books to our database; never let this break the search
        cacheBooks(items);

        // Send the raw Google-style objects to the frontend (key must be "items")
        return Map.of("items", items);
    }

    private void cacheBooks(List<Map<String, Object>> items) {
        Set<String> ids = items.stream()
                .map(item -> (String) item.get("id"))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        if (ids.isEmpty()) return;

        Map<String, Book> savedById;
        try {
            // One query for all books instead of one per book
            savedById = bookRepository.findByGoogleBooksIdIn(ids).stream()
                    .collect(Collectors.toMap(Book::getGoogleBooksId, Function.identity(), (a, b) -> a));
        } catch (Exception e) {
            log.warn("Could not check cached books: {}", e.getMessage());
            return;
        }

        for (Map<String, Object> item : items) {
            String id = (String) item.get("id");
            if (id == null) continue;

            Book existing = savedById.get(id);
            if (existing != null) {
                // Backfill preview metadata for books that were cached before those fields existed.
                if (existing.applyGoogleMetadata(item)) {
                    try {
                        bookRepository.save(existing);
                    } catch (Exception e) {
                        log.debug("Could not backfill metadata for book {}: {}", id, e.getMessage());
                    }
                }
                continue;
            }

            try {
                Book book = Book.fromGoogleBooks(item);
                bookRepository.saveAndFlush(book);
                savedById.put(id, book); // also guards against duplicates within the same response
            } catch (DataIntegrityViolationException e) {
                // A concurrent request cached the same book first - harmless, skip it quietly.
                log.debug("Book {} was already cached by another request", id);
            } catch (Exception e) {
                log.warn("Could not cache book {}: {}", id, e.getMessage());
            }
        }
    }

    private String maskKey(String message) {
        if (message == null) return "";
        if (apiKey == null || apiKey.isBlank()) return message;
        return message.replace(apiKey, "***");
    }

    private static boolean isOneOf(String value, String... allowed) {
        return value != null && Arrays.asList(allowed).contains(value);
    }
}