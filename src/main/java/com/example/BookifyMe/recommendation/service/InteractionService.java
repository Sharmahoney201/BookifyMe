package com.example.BookifyMe.recommendation.service;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.Bookshelf;
import com.example.BookifyMe.model.User;
import com.example.BookifyMe.recommendation.model.BookInteraction;
import com.example.BookifyMe.recommendation.model.InteractionType;
import com.example.BookifyMe.recommendation.repository.BookInteractionRepository;
import com.example.BookifyMe.repository.BookRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Records recommendation signals (interactions) into the append-only log.
 *
 * <p>Signal weights (kept in sync with the Python recommender):
 * finished = 5.0, currently reading = 3.0, want to read = 1.5, preview opened = 0.5.
 */
@Service
public class InteractionService {

    public static final double WEIGHT_FINISHED = 5.0;
    public static final double WEIGHT_READING = 3.0;
    public static final double WEIGHT_WANT_TO_READ = 1.5;
    public static final double WEIGHT_PREVIEW = 0.5;

    private static final Duration PREVIEW_DEDUPE_WINDOW = Duration.ofHours(24);

    private final BookInteractionRepository interactionRepository;
    private final BookRepository bookRepository;

    public InteractionService(
            BookInteractionRepository interactionRepository,
            BookRepository bookRepository
    ) {
        this.interactionRepository = interactionRepository;
        this.bookRepository = bookRepository;
    }

    /** Weight of a book currently sitting on the given shelf. */
    public static double shelfWeight(Bookshelf.ShelfType shelfType) {
        return switch (shelfType) {
            case FINISHED -> WEIGHT_FINISHED;
            case READING -> WEIGHT_READING;
            case WANTTOREAD -> WEIGHT_WANT_TO_READ;
        };
    }

    /**
     * Records a shelf add/move/mark-as-read event.
     * Joins the caller's transaction so the event is stored atomically with the shelf change.
     */
    @Transactional
    public void recordShelfEvent(
            User user,
            Book book,
            InteractionType eventType,
            Bookshelf.ShelfType shelfType
    ) {
        save(user, book, eventType, shelfWeight(shelfType));
    }

    /**
     * Records that the user opened the preview modal for a book.
     * Repeat previews of the same book within 24 hours are ignored so the signal is not inflated.
     *
     * @return true when a new event was stored (false for unknown books or duplicates)
     */
    @Transactional
    public boolean recordPreview(User user, String googleBookId) {
        if (user == null || googleBookId == null || googleBookId.isBlank()) {
            return false;
        }

        Book book = bookRepository.findByGoogleBooksId(googleBookId.trim()).orElse(null);
        if (book == null) {
            return false;
        }

        LocalDateTime since = LocalDateTime.now().minus(PREVIEW_DEDUPE_WINDOW);
        boolean alreadyRecorded = interactionRepository
                .existsByUserIdAndBookIdAndEventTypeAndCreatedAtAfter(
                        user.getId(), book.getId(), InteractionType.PREVIEWED, since);

        if (alreadyRecorded) {
            return false;
        }

        save(user, book, InteractionType.PREVIEWED, WEIGHT_PREVIEW);
        return true;
    }

    private void save(User user, Book book, InteractionType eventType, double weight) {
        BookInteraction interaction = new BookInteraction();
        interaction.setUser(user);
        interaction.setBook(book);
        interaction.setEventType(eventType);
        interaction.setWeight(weight);
        interactionRepository.save(interaction);
    }
}
