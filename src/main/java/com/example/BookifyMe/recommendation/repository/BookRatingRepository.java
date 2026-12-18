package com.example.BookifyMe.recommendation.repository;

import com.example.BookifyMe.recommendation.model.BookRating;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BookRatingRepository extends JpaRepository<BookRating, Long> {

    Optional<BookRating> findByUserIdAndBookId(Long userId, Long bookId);

    List<BookRating> findByUserId(Long userId);
}
