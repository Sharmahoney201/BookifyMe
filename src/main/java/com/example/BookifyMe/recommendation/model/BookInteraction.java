package com.example.BookifyMe.recommendation.model;

import com.example.BookifyMe.model.Book;
import com.example.BookifyMe.model.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Append-only log of user interactions with books.
 * Used as recommendation signals and for analytics/debugging.
 */
@Entity
@Getter
@Setter
@Table(
        name = "book_interactions",
        indexes = {
                @Index(name = "idx_interactions_user_book", columnList = "user_id, book_id"),
                @Index(name = "idx_interactions_created_at", columnList = "created_at")
        }
)
public class BookInteraction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(optional = false)
    @JoinColumn(name = "book_id", nullable = false)
    private Book book;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private InteractionType eventType;

    /** Strength of the signal (e.g. finished = 5.0, currently reading = 3.0, preview = 0.5). */
    @Column(nullable = false)
    private double weight;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
