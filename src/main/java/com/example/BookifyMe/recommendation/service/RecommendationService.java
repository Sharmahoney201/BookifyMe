package com.example.BookifyMe.recommendation.service;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.Bookshelf;
import com.example.BookifyMe.recommendation.client.RecommendationClient;
import com.example.BookifyMe.recommendation.client.RecommendationUnavailableException;
import com.example.BookifyMe.recommendation.config.RecommendationProperties;
import com.example.BookifyMe.recommendation.dto.RecommendRequest;
import com.example.BookifyMe.recommendation.dto.RecommendResponse;
import com.example.BookifyMe.recommendation.dto.RecommendationFeed;
import com.example.BookifyMe.recommendation.dto.RecommendationItem;
import com.example.BookifyMe.recommendation.dto.SimilarRequest;
import com.example.BookifyMe.recommendation.dto.SimilarResponse;
import com.example.BookifyMe.recommendation.event.LibraryChangedEvent;
import com.example.BookifyMe.recommendation.model.BookInteraction;
import com.example.BookifyMe.recommendation.model.InteractionType;
import com.example.BookifyMe.recommendation.repository.BookInteractionRepository;
import com.example.BookifyMe.repository.BookRepository;
import com.example.BookifyMe.repository.BookshelfRepository;
import com.example.BookifyMe.service.GoogleBooksService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Builds recommendation feeds for the API.
 *
 * <p>Personalized feeds degrade gracefully:
 * fresh cache -> Python /internal/recommend -> stale cache -> DB popularity -> Google trending.
 * Similar-books: Python /internal/similar -> DB same-category fallback.
 */
@Service
public class RecommendationService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationService.class);

    /** Max Google Books lookups per request when a dataset title is not in our catalog yet. */
    private static final int MAX_GOOGLE_LOOKUPS = 4;

    private final RecommendationClient client;
    private final RecommendationProperties properties;
    private final BookRepository bookRepository;
    private final BookshelfRepository bookshelfRepository;
    private final BookInteractionRepository interactionRepository;
    private final UserPreferenceService preferenceService;
    private final GoogleBooksService googleBooksService;

    private final ConcurrentHashMap<CacheKey, CachedFeed> feedCache = new ConcurrentHashMap<>();

    public RecommendationService(
            RecommendationClient client,
            RecommendationProperties properties,
            BookRepository bookRepository,
            BookshelfRepository bookshelfRepository,
            BookInteractionRepository interactionRepository,
            UserPreferenceService preferenceService,
            GoogleBooksService googleBooksService
    ) {
        this.client = client;
        this.properties = properties;
        this.bookRepository = bookRepository;
        this.bookshelfRepository = bookshelfRepository;
        this.interactionRepository = interactionRepository;
        this.preferenceService = preferenceService;
        this.googleBooksService = googleBooksService;
    }

    /** A user's shelf/genre change invalidates their cached feeds immediately. */
    @EventListener(LibraryChangedEvent.class)
    public void onLibraryChanged(LibraryChangedEvent event) {
        if (event.userId() == null) {
            return;
        }
        feedCache.keySet().removeIf(key -> Objects.equals(key.userId(), event.userId()));
    }

    // ------------------------------------------------------------------
    // Public endpoints
    // ------------------------------------------------------------------

    /** Public "Popular now" feed: most-shelved books, then highest rated. */
    public RecommendationFeed popular(int limit) {
        int safeLimit = clamp(limit, 1, 30);
        RecommendationFeed base = popularExcluding(safeLimit, Set.of());
        if (base.items().size() >= safeLimit) {
            return base;
        }

        Set<String> existingIds = base.items().stream()
                .map(item -> item.get("id"))
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .collect(Collectors.toSet());

        RecommendationFeed extra = trending(safeLimit - base.items().size(), existingIds);
        List<Map<String, Object>> combined = new ArrayList<>(base.items());
        combined.addAll(extra.items());
        return new RecommendationFeed(combined.isEmpty() ? "empty" : "popular", combined);
    }

    /** "More like this" for a book. Works for anonymous visitors too. */
    public RecommendationFeed similar(String googleBookId, int limit, List<String> excludeIds) {
        int safeLimit = clamp(limit, 1, 20);
        String id = googleBookId == null ? "" : googleBookId.trim();
        if (id.isEmpty()) {
            return new RecommendationFeed("empty", List.of());
        }

        Book seed = bookRepository.findByGoogleBooksId(id).orElse(null);

        Set<String> excluded = new LinkedHashSet<>();
        excluded.add(id);
        if (excludeIds != null) {
            excludeIds.stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(value -> !value.isEmpty())
                    .forEach(excluded::add);
        }

        try {
            SimilarResponse response = client.similar(new SimilarRequest(
                    id,
                    seed == null ? null : seed.getTitle(),
                    seed == null || seed.getAuthors() == null ? List.of() : List.copyOf(seed.getAuthors()),
                    safeLimit,
                    List.copyOf(excluded)
            ));
            List<Hydrated> hydrated = hydrate(response.items(), safeLimit, excluded);
            if (!hydrated.isEmpty()) {
                return new RecommendationFeed(response.strategy(), toFeedItems(hydrated));
            }
            log.info("Similar({}) returned no hydratable items (strategy={})", id, response.strategy());
        } catch (RecommendationUnavailableException ex) {
            log.warn("Recommender unavailable for similar({}): {}", id, ex.getMessage());
        }

        RecommendationFeed fallback = sameCategoryFallback(seed, safeLimit, excluded);
        if (!fallback.items().isEmpty()) {
            return fallback;
        }
        return new RecommendationFeed("empty", List.of());
    }

    // ------------------------------------------------------------------
    // Authenticated endpoints
    // ------------------------------------------------------------------

    public RecommendationFeed home(Long userId, int limit) {
        return personalized(userId, clamp(limit, 1, 30));
    }

    public RecommendationFeed forYou(Long userId, int limit) {
        return personalized(userId, clamp(limit, 1, 30));
    }

    private RecommendationFeed personalized(Long userId, int limit) {
        CacheKey cacheKey = new CacheKey(userId, limit);

        // 1. Fresh cache
        CachedFeed cached = feedCache.get(cacheKey);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return cached.feed();
        }

        List<Bookshelf> shelves = bookshelfRepository.findByUserId(userId);
        Set<String> shelvedIds = shelves.stream()
                .map(shelf -> shelf.getBook() == null ? null : shelf.getBook().getGoogleBooksId())
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        // 2. Live ML from Python
        try {
            Map<String, Double> weights = buildContextWeights(userId, shelves);
            List<String> genres = preferenceService.getFavoriteGenres(userId);

            RecommendResponse response = client.recommend(new RecommendRequest(
                    userId,
                    limit,
                    List.copyOf(shelvedIds),
                    List.copyOf(weights.keySet()),
                    weights,
                    genres
            ));

            List<Hydrated> hydrated = hydrate(response.items(), limit, shelvedIds);
            if (!hydrated.isEmpty()) {
                RecommendationFeed feed = new RecommendationFeed(response.strategy(), toFeedItems(hydrated));
                feedCache.put(cacheKey, new CachedFeed(feed, Instant.now().plus(properties.cacheTtl())));
                return feed;
            }
            log.info("Recommender returned no hydratable items for user {} (strategy={})",
                    userId, response.strategy());
        } catch (RecommendationUnavailableException ex) {
            log.warn("Recommender unavailable for user {}: {}", userId, ex.getMessage());
        }

        // 3. Stale cache is still better than nothing
        if (cached != null && !cached.feed().items().isEmpty()) {
            return new RecommendationFeed("cached", cached.feed().items());
        }

        // 4. DB popularity (books not already on the user's shelves)
        RecommendationFeed popular = popularExcluding(limit, shelvedIds);
        if (!popular.items().isEmpty()) {
            return new RecommendationFeed("popular_fallback", popular.items());
        }

        // 5. Existing Google Books trending search
        return trending(limit, shelvedIds);
    }

    // ------------------------------------------------------------------
    // Signals
    // ------------------------------------------------------------------

    /**
     * Per-book context weights for a user, mirroring the sync snapshot:
     * shelf weight + capped preview bonus (+ standalone ratings).
     */
    private Map<String, Double> buildContextWeights(Long userId, List<Bookshelf> shelves) {
        Map<String, Double> weights = new LinkedHashMap<>();

        for (Bookshelf shelf : shelves) {
            if (shelf.getBook() == null || shelf.getShelfType() == null) {
                continue;
            }
            String googleId = shelf.getBook().getGoogleBooksId();
            if (googleId == null || googleId.isBlank()) {
                continue;
            }
            weights.merge(googleId, InteractionService.shelfWeight(shelf.getShelfType()), Double::sum);
        }

        Map<String, Integer> previewCounts = new HashMap<>();
        for (BookInteraction interaction : interactionRepository.findByUserIdOrderByCreatedAtDesc(userId)) {
            if (interaction.getBook() == null || interaction.getBook().getGoogleBooksId() == null) {
                continue;
            }
            String googleId = interaction.getBook().getGoogleBooksId();
            if (interaction.getEventType() == InteractionType.PREVIEWED) {
                previewCounts.merge(googleId, 1, Integer::sum);
            } else if (interaction.getEventType() == InteractionType.RATED && !weights.containsKey(googleId)) {
                weights.merge(googleId, interaction.getWeight(), Double::max);
            }
        }
        previewCounts.forEach((googleId, count) ->
                weights.merge(googleId,
                        Math.min(1.0, count * InteractionService.WEIGHT_PREVIEW),
                        Double::sum));

        return weights;
    }

    // ------------------------------------------------------------------
    // Hydration: Python dataset titles -> real catalog books
    // ------------------------------------------------------------------

    private record Hydrated(Book book, String reason, double score) {
    }

    private List<Hydrated> hydrate(List<RecommendationItem> items, int limit, Set<String> excludeIds) {
        if (items == null || items.isEmpty()) {
            return List.of();
        }

        Set<String> knownIds = items.stream()
                .map(RecommendationItem::bookId)
                .filter(Objects::nonNull)
                .filter(id -> !excludeIds.contains(id))
                .collect(Collectors.toCollection(LinkedHashSet::new));

        Map<String, Book> booksById = knownIds.isEmpty()
                ? Map.of()
                : bookRepository.findByGoogleBooksIdIn(knownIds).stream()
                        .collect(Collectors.toMap(Book::getGoogleBooksId, Function.identity(), (a, b) -> a));

        List<Hydrated> result = new ArrayList<>();
        Set<String> used = new HashSet<>(excludeIds);
        int googleLookups = 0;

        for (RecommendationItem item : items) {
            if (result.size() >= limit) {
                break;
            }

            Book book = null;
            if (item.bookId() != null) {
                if (used.contains(item.bookId())) {
                    continue;
                }
                book = booksById.get(item.bookId());
            }

            // Dataset titles not in our catalog yet: fetch the best Google Books match and cache it.
            if (book == null && googleLookups < MAX_GOOGLE_LOOKUPS
                    && item.title() != null && !item.title().isBlank()) {
                googleLookups++;
                book = fetchFromGoogle(item.title(), item.authors());
            }

            if (book == null || book.getGoogleBooksId() == null) {
                continue;
            }
            if (!used.add(book.getGoogleBooksId())) {
                continue;
            }
            result.add(new Hydrated(book, item.reason(), item.score()));
        }

        return result;
    }

    private Book fetchFromGoogle(String title, List<String> authors) {
        String cleanTitle = title.replace("\"", " ").trim();
        String author = (authors == null || authors.isEmpty() || authors.get(0) == null)
                ? ""
                : authors.get(0).replace("\"", " ").trim();

        String query = author.isBlank()
                ? "intitle:\"" + cleanTitle + "\""
                : "intitle:\"" + cleanTitle + "\" inauthor:\"" + author + "\"";

        try {
            Map<String, Object> response = googleBooksService.searchBooks(query, 1);
            if (response.get("items") instanceof List<?> list
                    && !list.isEmpty()
                    && list.get(0) instanceof Map<?, ?> raw
                    && raw.get("id") instanceof String id) {
                return bookRepository.findByGoogleBooksId(id).orElse(null);
            }
        } catch (Exception ex) {
            log.debug("Google Books lookup failed for '{}': {}", title, ex.getMessage());
        }
        return null;
    }

    // ------------------------------------------------------------------
    // Fallbacks
    // ------------------------------------------------------------------

    /** Catalog books ordered by number of shelves, then rating; excludes the given ids. */
    private RecommendationFeed popularExcluding(int limit, Set<String> excludeIds) {
        Map<String, Long> shelfCounts = bookshelfRepository.findAll().stream()
                .filter(shelf -> shelf.getBook() != null && shelf.getBook().getGoogleBooksId() != null)
                .collect(Collectors.groupingBy(
                        shelf -> shelf.getBook().getGoogleBooksId(),
                        Collectors.counting()));

        List<Book> books = bookRepository.findAll().stream()
                .filter(book -> book.getGoogleBooksId() != null
                        && !book.getGoogleBooksId().isBlank()
                        && !excludeIds.contains(book.getGoogleBooksId()))
                .sorted(Comparator
                        .comparingLong((Book book) -> shelfCounts.getOrDefault(book.getGoogleBooksId(), 0L))
                        .reversed()
                        .thenComparing(
                                book -> book.getAverageRating() == null ? 0.0 : book.getAverageRating(),
                                Comparator.reverseOrder())
                        .thenComparing(Book::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(limit)
                .toList();

        List<Map<String, Object>> items = books.stream()
                .map(book -> toFeedItem(book,
                        "popular",
                        shelfCounts.getOrDefault(book.getGoogleBooksId(), 0L).doubleValue()))
                .toList();
        return new RecommendationFeed("popular", items);
    }

    private RecommendationFeed sameCategoryFallback(Book seed, int limit, Set<String> excludeIds) {
        if (seed == null || seed.getCategories() == null || seed.getCategories().isEmpty()) {
            return new RecommendationFeed("empty", List.of());
        }

        Set<String> wanted = seed.getCategories().stream()
                .filter(Objects::nonNull)
                .map(String::toLowerCase)
                .collect(Collectors.toSet());

        List<Book> matches = bookRepository.findAll().stream()
                .filter(book -> book.getGoogleBooksId() != null
                        && !excludeIds.contains(book.getGoogleBooksId()))
                .filter(book -> book.getCategories() != null && book.getCategories().stream()
                        .filter(Objects::nonNull)
                        .map(String::toLowerCase)
                        .anyMatch(wanted::contains))
                .sorted(Comparator.comparing(
                        book -> book.getAverageRating() == null ? 0.0 : book.getAverageRating(),
                        Comparator.reverseOrder()))
                .limit(limit)
                .toList();

        if (matches.isEmpty()) {
            return new RecommendationFeed("empty", List.of());
        }
        List<Map<String, Object>> items = matches.stream()
                .map(book -> toFeedItem(book, "same-category", 0.0))
                .toList();
        return new RecommendationFeed("category_fallback", items);
    }

    private RecommendationFeed trending(int limit, Set<String> excludeIds) {
        if (limit <= 0) {
            return new RecommendationFeed("empty", List.of());
        }
        try {
            int fetch = Math.min(40, limit + excludeIds.size());
            Map<String, Object> response = googleBooksService.searchBooks("bestseller", fetch);

            List<Map<String, Object>> items = new ArrayList<>();
            if (response.get("items") instanceof List<?> rawItems) {
                for (Object raw : rawItems) {
                    if (items.size() >= limit) {
                        break;
                    }
                    if (!(raw instanceof Map<?, ?> map)) {
                        continue;
                    }
                    Object id = map.get("id");
                    if (!(id instanceof String idValue) || excludeIds.contains(idValue)) {
                        continue;
                    }
                    @SuppressWarnings("unchecked")
                    Map<String, Object> copy = new LinkedHashMap<>((Map<String, Object>) map);
                    copy.put("reason", "trending");
                    items.add(copy);
                }
            }
            return new RecommendationFeed(items.isEmpty() ? "empty" : "trending_fallback", items);
        } catch (Exception ex) {
            log.warn("Google Books trending fallback failed: {}", ex.getMessage());
            return new RecommendationFeed("empty", List.of());
        }
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private List<Map<String, Object>> toFeedItems(List<Hydrated> hydrated) {
        return hydrated.stream()
                .map(item -> toFeedItem(item.book(), item.reason(), item.score()))
                .toList();
    }

    private Map<String, Object> toFeedItem(Book book, String reason, double score) {
        Map<String, Object> item = new LinkedHashMap<>(book.toDto());
        if (reason != null) {
            item.put("reason", reason);
        }
        item.put("score", score);
        return item;
    }

    private static int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(value, max));
    }

    private record CacheKey(Long userId, int limit) {
    }

    private record CachedFeed(RecommendationFeed feed, Instant expiresAt) {
    }
}