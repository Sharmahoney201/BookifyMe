package com.example.BookifyMe.model;

import jakarta.persistence.*;
import lombok.Data;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Entity
@Data
@Table(name = "books")
public class Book {

    private static final ObjectMapper JSON = new ObjectMapper();

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String googleBooksId;

    @Column(columnDefinition = "TEXT")
    private String title;

    @ElementCollection
    private Set<String> authors = new LinkedHashSet<>();

    @Column(columnDefinition = "TEXT")
    private String description;

    @ElementCollection
    private Set<String> categories = new LinkedHashSet<>();

    private Double averageRating;

    private Integer pageCount;

    @Column(columnDefinition = "TEXT")
    private String thumbnail;

    @Column(columnDefinition = "TEXT")
    private String previewLink;

    @Column(columnDefinition = "TEXT")
    private String infoLink;

    private String publishedDate;

    @Column(columnDefinition = "TEXT")
    private String accessInfoJson;

    /* =========================
       DTO CONVERTER
       ========================= */
    public Map<String, Object> toDto() {
        Map<String, Object> imageLinks = new HashMap<>();
        imageLinks.put("thumbnail", this.thumbnail);

        Map<String, Object> volumeInfo = new HashMap<>();
        volumeInfo.put("title", this.title);
        volumeInfo.put("authors", this.authors != null ? List.copyOf(this.authors) : List.of());
        volumeInfo.put("description", this.description);
        volumeInfo.put("categories", this.categories != null ? List.copyOf(this.categories) : List.of());
        volumeInfo.put("averageRating", this.averageRating);
        volumeInfo.put("pageCount", this.pageCount);
        volumeInfo.put("imageLinks", imageLinks);
        volumeInfo.put("previewLink", this.previewLink);
        volumeInfo.put("infoLink", this.infoLink);
        volumeInfo.put("publishedDate", this.publishedDate);

        Map<String, Object> dto = new HashMap<>();
        dto.put("id", this.googleBooksId);
        dto.put("volumeInfo", volumeInfo);
        dto.put("accessInfo", parseAccessInfo());
        return dto;
    }

    private Map<String, Object> parseAccessInfo() {
        if (isBlank(this.accessInfoJson)) {
            return Map.of();
        }
        try {
            return JSON.readValue(this.accessInfoJson, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    /* =========================
       GOOGLE BOOKS MAPPER
       ========================= */
    @SuppressWarnings("unchecked")
    public static Book fromGoogleBooks(Map<String, Object> item) {

        Map<String, Object> volumeInfo = (Map<String, Object>) item.get("volumeInfo");

        Book book = new Book();
        book.setGoogleBooksId((String) item.get("id"));
        book.setTitle((String) volumeInfo.get("title"));
        book.setDescription((String) volumeInfo.getOrDefault("description", ""));
        book.setAverageRating(
                volumeInfo.get("averageRating") != null
                        ? ((Number) volumeInfo.get("averageRating")).doubleValue()
                        : null
        );
        book.setPageCount(
                volumeInfo.get("pageCount") != null
                        ? ((Number) volumeInfo.get("pageCount")).intValue()
                        : null
        );

        Object authorsObj = volumeInfo.get("authors");
        if (authorsObj instanceof List<?>) {
            book.setAuthors(new LinkedHashSet<>((List<String>) authorsObj));
        }

        Object categoriesObj = volumeInfo.get("categories");
        if (categoriesObj instanceof List<?>) {
            book.setCategories(new LinkedHashSet<>((List<String>) categoriesObj));
        }

        Object imageLinksObj = volumeInfo.get("imageLinks");
        if (imageLinksObj instanceof Map<?, ?> imageLinks) {
            book.setThumbnail((String) imageLinks.get("thumbnail"));
        }

        book.applyGoogleMetadata(item);

        return book;
    }

    @SuppressWarnings("unchecked")
    public boolean applyGoogleMetadata(Map<String, Object> item) {
        boolean changed = false;

        if (item.get("volumeInfo") instanceof Map<?, ?> rawVolumeInfo) {
            Map<String, Object> volumeInfo = (Map<String, Object>) rawVolumeInfo;

            if (isBlank(this.previewLink) && nonBlank(volumeInfo.get("previewLink"))) {
                this.previewLink = ((String) volumeInfo.get("previewLink")).trim();
                changed = true;
            }
            if (isBlank(this.infoLink) && nonBlank(volumeInfo.get("infoLink"))) {
                this.infoLink = ((String) volumeInfo.get("infoLink")).trim();
                changed = true;
            }
            if (isBlank(this.publishedDate) && nonBlank(volumeInfo.get("publishedDate"))) {
                this.publishedDate = ((String) volumeInfo.get("publishedDate")).trim();
                changed = true;
            }
        }

        if (isBlank(this.accessInfoJson) && item.get("accessInfo") instanceof Map<?, ?> accessInfo) {
            try {
                this.accessInfoJson = JSON.writeValueAsString(accessInfo);
                changed = true;
            } catch (Exception ignored) {
                // Leave it empty; preview falls back to the Google Books link.
            }
        }

        return changed;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static boolean nonBlank(Object value) {
        return value instanceof String text && !text.isBlank();
    }
}