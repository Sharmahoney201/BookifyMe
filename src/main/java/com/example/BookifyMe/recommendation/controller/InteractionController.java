package com.example.BookifyMe.recommendation.controller;

import com.example.BookifyMe.model.User;
import com.example.BookifyMe.recommendation.service.InteractionService;
import com.example.BookifyMe.service.UserService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Lightweight interaction tracking called by the frontend (e.g. when a preview opens). */
@RestController
@RequestMapping("/api/books")
@CrossOrigin
public class InteractionController {

    private final UserService userService;
    private final InteractionService interactionService;

    public InteractionController(
            UserService userService,
            InteractionService interactionService
    ) {
        this.userService = userService;
        this.interactionService = interactionService;
    }

    /**
     * Records that the signed-in user opened the preview for a book.
     * Never fails for unknown books; the frontend treats this call as fire-and-forget.
     */
    @PostMapping("/{googleBookId}/preview")
    public Map<String, Object> trackPreview(
            @RequestHeader("Authorization") String auth,
            @PathVariable String googleBookId
    ) {
        User user = userService.getUserFromToken(auth);
        boolean recorded = interactionService.recordPreview(user, googleBookId);
        return Map.of("recorded", recorded);
    }
}
