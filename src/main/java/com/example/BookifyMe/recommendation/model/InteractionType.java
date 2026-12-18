package com.example.BookifyMe.recommendation.model;

/** Kinds of recommendation signals recorded in the interaction log. */
public enum InteractionType {
    /** A book was put on a shelf for the first time. */
    SHELF_ADDED,
    /** A book moved between shelves (excluding moves to FINISHED, which use MARKED_READ). */
    SHELF_MOVED,
    /** A book was moved to "Reading history" / marked as read. */
    MARKED_READ,
    /** The user opened the book preview modal. */
    PREVIEWED,
    /** The user rated a book (explicit signal). */
    RATED
}
