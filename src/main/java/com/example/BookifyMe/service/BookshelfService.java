package com.example.BookifyMe.service;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.Bookshelf;
import com.example.BookifyMe.model.User;
import com.example.BookifyMe.repository.BookRepository;
import com.example.BookifyMe.repository.BookshelfRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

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

    public BookshelfService(
            BookshelfRepository bookshelfRepository,
            BookRepository bookRepository
    ) {
        this.bookshelfRepository = bookshelfRepository;
        this.bookRepository = bookRepository;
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
    Bookshelf shelf = bookshelfRepository.findByUserAndBook(user, book)
            .orElseGet(() -> {
                Bookshelf newShelf = new Bookshelf();
                newShelf.setUser(user);
                newShelf.setBook(book);
                return newShelf;
            });

    shelf.setShelfType(type);
    bookshelfRepository.save(shelf);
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
