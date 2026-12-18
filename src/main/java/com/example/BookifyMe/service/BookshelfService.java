package com.example.BookifyMe.service;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.Bookshelf;
import com.example.BookifyMe.model.User;
import com.example.BookifyMe.recommendation.event.LibraryChangedEvent;
import com.example.BookifyMe.recommendation.model.InteractionType;
import com.example.BookifyMe.recommendation.service.InteractionService;
import com.example.BookifyMe.repository.BookRepository;
import com.example.BookifyMe.repository.BookshelfRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class BookshelfService {

    private final BookshelfRepository bookshelfRepository;
    private final BookRepository bookRepository;
    private final InteractionService interactionService;
    private final ApplicationEventPublisher eventPublisher;

    public BookshelfService(
            BookshelfRepository bookshelfRepository,
            BookRepository bookRepository,
            InteractionService interactionService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.bookshelfRepository = bookshelfRepository;
        this.bookRepository = bookRepository;
        this.interactionService = interactionService;
        this.eventPublisher = eventPublisher;
    }

    /* ============================
       GET USER BOOKSHELF
       ============================ */
    public Map<String, List<Map<String, Object>>> getUserBookshelf(Long userId) {

        List<Bookshelf> shelves = bookshelfRepository.findByUserId(userId);

        return shelves.stream()
                .collect(Collectors.groupingBy(
                        shelf -> shelf.getShelfType().name().toLowerCase(),
                        Collectors.mapping(
                                shelf -> Map.of(
                                        "book", shelf.getBook().toDto(),
                                        "shelf_type", shelf.getShelfType().name().toLowerCase()
                                ),
                                Collectors.toList()
                        )
                ));
    }

    /* ============================
       ADD OR MOVE BOOK
       ============================ */
    public void addOrMoveBook(
            User user,
            String googleBookId,
            String shelfType
    ) {
        // 1. Find the book (saved earlier when it appeared in search results)
        Book book = bookRepository.findByGoogleBooksId(googleBookId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Book not found. Search for it again and retry."));

        // 2. Work out the shelf: accepts "reading", "wantToRead", "want_to_read", "finished"...
        Bookshelf.ShelfType type;
        try {
            type = Bookshelf.ShelfType.valueOf(shelfType.replaceAll("[^A-Za-z]", "").toUpperCase());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown shelf: " + shelfType);
        }

        // 3. Already on a shelf? Move it. Otherwise create a new entry.
        Bookshelf existing = bookshelfRepository.findByUserAndBook(user, book).orElse(null);
        Bookshelf.ShelfType previousType = existing != null ? existing.getShelfType() : null;

        Bookshelf shelf = existing != null ? existing : new Bookshelf();
        shelf.setUser(user);
        shelf.setBook(book);
        shelf.setShelfType(type);
        bookshelfRepository.save(shelf);

        // 4. Record the recommendation signal (skipped when nothing actually changed).
        if (previousType != type) {
            InteractionType eventType;
            if (previousType == null) {
                eventType = InteractionType.SHELF_ADDED;
            } else if (type == Bookshelf.ShelfType.FINISHED) {
                eventType = InteractionType.MARKED_READ;
            } else {
                eventType = InteractionType.SHELF_MOVED;
            }
            interactionService.recordShelfEvent(user, book, eventType, type);

            // Listeners (recommendation sync) react after this transaction commits.
            eventPublisher.publishEvent(new LibraryChangedEvent(user.getId(), "shelf:" + eventType));
        }
    }

    /* ============================
       READING STATS
       ============================ */
    public Map<String, Object> getStats(Long userId) {

        List<Bookshelf> shelves = bookshelfRepository.findByUserId(userId);

        long reading = shelves.stream()
                .filter(s -> s.getShelfType() == Bookshelf.ShelfType.READING)
                .count();

        long finished = shelves.stream()
                .filter(s -> s.getShelfType() == Bookshelf.ShelfType.FINISHED)
                .count();

        long wantToRead = shelves.stream()
                .filter(s -> s.getShelfType() == Bookshelf.ShelfType.WANTTOREAD)
                .count();

        return Map.of(
                "reading", reading,
                "finished", finished,
                "wantToRead", wantToRead,
                "total", shelves.size()
        );
    }
}
