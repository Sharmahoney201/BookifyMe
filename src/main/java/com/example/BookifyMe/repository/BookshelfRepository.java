package com.example.BookifyMe.repository;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.Bookshelf;
import com.example.BookifyMe.model.Bookshelf.ShelfType;
import com.example.BookifyMe.model.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BookshelfRepository extends JpaRepository<Bookshelf, Long> {

    @EntityGraph(attributePaths = {"book"})
    List<Bookshelf> findByUserId(Long userId);

    @Override
    @EntityGraph(attributePaths = {"book", "user"})
    List<Bookshelf> findAll();

    Optional<Bookshelf> findByUserAndBook(User user, Book book);

    List<Bookshelf> findByUserIdAndShelfType(Long userId, ShelfType shelfType);

    void deleteByUserIdAndBookId(Long userId, Long bookId);
}