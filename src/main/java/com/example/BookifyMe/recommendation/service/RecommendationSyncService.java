package com.example.BookifyMe.recommendation.service;

import com.example.BookifyMe.model.Bookshelf;
import com.example.BookifyMe.recommendation.client.RecommendationClient;
import com.example.BookifyMe.recommendation.config.RecommendationProperties;
import com.example.BookifyMe.recommendation.dto.SyncRequest;
import com.example.BookifyMe.recommendation.dto.SyncResponse;
import com.example.BookifyMe.recommendation.event.LibraryChangedEvent;
import com.example.BookifyMe.recommendation.model.BookInteraction;
import com.example.BookifyMe.recommendation.model.InteractionType;
import com.example.BookifyMe.recommendation.model.UserPreference;
import com.example.BookifyMe.recommendation.repository.BookInteractionRepository;
import com.example.BookifyMe.recommendation.repository.UserPreferenceRepository;
import com.example.BookifyMe.repository.BookRepository;
import com.example.BookifyMe.repository.BookshelfRepository;
import com.example.BookifyMe.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Pushes a snapshot of BookifyMe's catalog + user signals to the Python recommender.
 *
 * <p>Runs once on startup and then (debounced) whenever {@link LibraryChangedEvent}
 * is published, i.e. after a shelf change or genre update is committed.
 * All network calls happen on a dedicated single background thread, so a slow or
 * down Python service never blocks user requests.
 */
@Service
public class RecommendationSyncService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationSyncService.class);

    /** How long to wait after the last change before syncing (rapid changes collapse into one). */
    private static final Duration DEBOUNCE = Duration.ofSeconds(2);

    /** Same cap as scripts/export_snapshot.py: max preview bonus per (user, book). */
    private static final double PREVIEW_BONUS_CAP = 1.0;

    private final RecommendationClient client;
    private final RecommendationProperties properties;
    private final BookRepository bookRepository;
    private final BookshelfRepository bookshelfRepository;
    private final BookInteractionRepository interactionRepository;
    private final UserPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;

    private final ScheduledExecutorService scheduler =
            Executors.newSingleThreadScheduledExecutor(runnable -> {
                Thread thread = new Thread(runnable, "recommender-sync");
                thread.setDaemon(true);
                return thread;
            });

    private final AtomicReference<ScheduledFuture<?>> pending = new AtomicReference<>();

    public RecommendationSyncService(
            RecommendationClient client,
            RecommendationProperties properties,
            BookRepository bookRepository,
            BookshelfRepository bookshelfRepository,
            BookInteractionRepository interactionRepository,
            UserPreferenceRepository preferenceRepository,
            UserRepository userRepository
    ) {
        this.client = client;
        this.properties = properties;
        this.bookRepository = bookRepository;
        this.bookshelfRepository = bookshelfRepository;
        this.interactionRepository = interactionRepository;
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
    }

    // ------------------------------------------------------------------
    // Triggers
    // ------------------------------------------------------------------

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady(ApplicationReadyEvent event) {
        if (!properties.syncOnStartup()) {
            log.info("Recommender startup sync is disabled");
            return;
        }
        scheduleSync("startup");
    }

    @EventListener(LibraryChangedEvent.class)
    public void onLibraryChanged(LibraryChangedEvent event) {
        scheduleSync(event.reason() == null ? "library-changed" : event.reason());
    }

    /** Schedules a sync that starts {@link #DEBOUNCE} after the last call. */
    public void scheduleSync(String reason) {
        ScheduledFuture<?> next = scheduler.schedule(
                () -> runScheduledSync(reason),
                DEBOUNCE.toMillis(),
                TimeUnit.MILLISECONDS
        );
        ScheduledFuture<?> previous = pending.getAndSet(next);
        if (previous != null && !previous.isDone()) {
            previous.cancel(false);
        }
    }

    private void runScheduledSync(String reason) {
        try {
            SyncResponse response = syncNow();
            SyncResponse.Stats stats = response.stats();
            if (stats != null) {
                log.info("Recommender sync '{}' done: {}/{} catalog books matched (rate {})",
                        reason, stats.matchedBooks(), stats.catalogBooks(), stats.matchRate());
            } else {
                log.info("Recommender sync '{}' done", reason);
            }
        } catch (Exception ex) {
            log.warn("Recommender sync '{}' skipped, service unavailable: {}", reason, ex.getMessage());
        }
    }

    // ------------------------------------------------------------------
    // Sync
    // ------------------------------------------------------------------

    /** Builds a fresh snapshot and pushes it to Python synchronously. */
    public SyncResponse syncNow() {
        return client.sync(buildSnapshot());
    }

    /**
     * Builds the snapshot in the same shape as scripts/export_snapshot.py.
     * Each repository call loads exactly the relations it needs via @EntityGraph,
     * so this method does not need an open transaction.
     */
    public SyncRequest buildSnapshot() {
        List<SyncRequest.BookSnapshot> books = bookRepository.findAll().stream()
                .filter(book -> book.getGoogleBooksId() != null && !book.getGoogleBooksId().isBlank())
                .map(book -> new SyncRequest.BookSnapshot(
                        book.getGoogleBooksId().trim(),
                        book.getTitle() == null ? "" : book.getTitle(),
                        book.getAuthors() == null ? List.of() : List.copyOf(book.getAuthors()),
                        book.getCategories() == null ? List.of() : List.copyOf(book.getCategories()),
                        book.getDescription() == null ? "" : book.getDescription(),
                        book.getAverageRating(),
                        book.getPageCount()
                ))
                .toList();

        Map<SignalKey, Signal> signals = new LinkedHashMap<>();

        // 1. Current shelves are the source of truth for their base weight.
        for (Bookshelf shelf : bookshelfRepository.findAll()) {
            if (shelf.getUser() == null || shelf.getBook() == null || shelf.getShelfType() == null) {
                continue;
            }
            String googleId = trimToNull(shelf.getBook().getGoogleBooksId());
            if (googleId == null) {
                continue;
            }
            double weight = InteractionService.shelfWeight(shelf.getShelfType());
            signals.computeIfAbsent(new SignalKey(shelf.getUser().getId(), googleId), key -> new Signal())
                    .add(weight, shelf.getUpdatedAt());
        }

        // 2. Previews add a small capped bonus; ratings count when there is no shelf row.
        Map<SignalKey, Integer> previewCounts = new HashMap<>();
        for (BookInteraction interaction : interactionRepository.findAll()) {
            if (interaction.getUser() == null || interaction.getBook() == null) {
                continue;
            }
            String googleId = trimToNull(interaction.getBook().getGoogleBooksId());
            if (googleId == null) {
                continue;
            }
            SignalKey key = new SignalKey(interaction.getUser().getId(), googleId);

            if (interaction.getEventType() == InteractionType.PREVIEWED) {
                previewCounts.merge(key, 1, Integer::sum);
                signals.computeIfAbsent(key, k -> new Signal()).touch(interaction.getCreatedAt());
            } else if (interaction.getEventType() == InteractionType.RATED
                    && !signals.containsKey(key)) {
                signals.computeIfAbsent(key, k -> new Signal())
                        .add(interaction.getWeight(), interaction.getCreatedAt());
            }
        }
        for (Map.Entry<SignalKey, Integer> entry : previewCounts.entrySet()) {
            double bonus = Math.min(PREVIEW_BONUS_CAP, entry.getValue() * InteractionService.WEIGHT_PREVIEW);
            signals.computeIfAbsent(entry.getKey(), key -> new Signal()).add(bonus, null);
        }

        List<SyncRequest.InteractionSnapshot> interactions = signals.entrySet().stream()
                .filter(entry -> entry.getValue().weight > 0)
                .sorted(Comparator
                        .comparing((Map.Entry<SignalKey, Signal> entry) -> entry.getKey().userId())
                        .thenComparing(entry -> entry.getKey().bookId()))
                .map(entry -> new SyncRequest.InteractionSnapshot(
                        entry.getKey().userId(),
                        entry.getKey().bookId(),
                        round3(entry.getValue().weight),
                        toIso(entry.getValue().updatedAt)))
                .toList();

        // 3. Users with their favorite genres.
        Map<Long, List<String>> genresByUser = new HashMap<>();
        for (UserPreference preference : preferenceRepository.findAll()) {
            if (preference.getUser() == null) {
                continue;
            }
            List<String> genres = preference.getFavoriteGenres() == null
                    ? List.of()
                    : List.copyOf(preference.getFavoriteGenres());
            genresByUser.put(preference.getUser().getId(), genres);
        }

        List<SyncRequest.UserSnapshot> users = new ArrayList<>();
        for (var user : userRepository.findAll()) {
            users.add(new SyncRequest.UserSnapshot(
                    user.getId(),
                    genresByUser.getOrDefault(user.getId(), List.of())
            ));
        }

        return new SyncRequest(books, interactions, users);
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String toIso(LocalDateTime at) {
        return at == null ? null : at.atZone(ZoneId.systemDefault()).toInstant().toString();
    }

    private static double round3(double value) {
        return Math.round(value * 1000.0) / 1000.0;
    }

    private record SignalKey(long userId, String bookId) {
    }

    private static final class Signal {
        private double weight;
        private LocalDateTime updatedAt;

        Signal add(double delta, LocalDateTime at) {
            this.weight += delta;
            return touch(at);
        }

        Signal touch(LocalDateTime at) {
            if (at != null && (updatedAt == null || at.isAfter(updatedAt))) {
                updatedAt = at;
            }
            return this;
        }
    }
}