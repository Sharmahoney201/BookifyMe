package com.example.BookifyMe.recommendation.controller;

import com.example.BookifyMe.model.User;
import com.example.BookifyMe.recommendation.dto.GenresRequest;
import com.example.BookifyMe.recommendation.dto.GenresResponse;
import com.example.BookifyMe.recommendation.service.UserPreferenceService;
import com.example.BookifyMe.service.UserService;
import org.springframework.web.bind.annotation.*;

/** Favorite genres for the signed-in user (used for cold-start recommendations). */
@RestController
@RequestMapping("/api/users/me")
@CrossOrigin
public class UserPreferencesController {

    private final UserService userService;
    private final UserPreferenceService preferenceService;

    public UserPreferencesController(
            UserService userService,
            UserPreferenceService preferenceService
    ) {
        this.userService = userService;
        this.preferenceService = preferenceService;
    }

    @GetMapping("/genres")
    public GenresResponse getGenres(@RequestHeader("Authorization") String auth) {
        User user = userService.getUserFromToken(auth);
        return preferenceService.getGenres(user.getId());
    }

    @PutMapping("/genres")
    public GenresResponse updateGenres(
            @RequestHeader("Authorization") String auth,
            @RequestBody GenresRequest request
    ) {
        User user = userService.getUserFromToken(auth);
        return preferenceService.updateGenres(user, request);
    }
}
