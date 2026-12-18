package com.example.BookifyMe.repository;

import com.example.BookifyMe.model.Book;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookRepository extends JpaRepository<Book, Long> {

    @Override
    @EntityGraph(attributePaths = {"authors", "categories"})
    Optional<Book> findById(Long id);

    @Override
    @EntityGraph(attributePaths = {"authors", "categories"})
    List<Book> findAll();

    @EntityGraph(attributePaths = {"authors", "categories"})
    Optional<Book> findByGoogleBooksId(String googleBooksId);

    @EntityGraph(attributePaths = {"authors", "categories"})
    List<Book> findByGoogleBooksIdIn(Collection<String> googleBooksIds);
}