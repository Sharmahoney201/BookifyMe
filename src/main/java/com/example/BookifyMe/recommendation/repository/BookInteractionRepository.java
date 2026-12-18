package com.example.BookifyMe.recommendation.repository;

import com.example.BookifyMe.recommendation.model.BookInteraction;
import com.example.BookifyMe.recommendation.model.InteractionType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface BookInteractionRepository extends JpaRepository<BookInteraction, Long> {

    @Override
    @EntityGraph(attributePaths = {"user", "book"})
    List<BookInteraction> findAll();

    List<BookInteraction> findByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByUserIdAndBookIdAndEventTypeAndCreatedAtAfter(
            Long userId,
            Long bookId,
            InteractionType eventType,
            LocalDateTime after
    );
}