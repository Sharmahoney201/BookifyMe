package com.example.BookifyMe.recommendation.model;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/** Explicit 1-5 star rating given by a user to a book. */
@Entity
@Getter
@Setter
@Table(
        name = "book_ratings",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_book_ratings_user_book", columnNames = {"user_id", "book_id"})
        }
)
public class BookRating {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    /** 1 (disliked) to 5 (loved). */
    @Column(nullable = false)
    private Integer rating;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
