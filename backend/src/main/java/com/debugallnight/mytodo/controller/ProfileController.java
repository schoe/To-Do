package com.debugallnight.mytodo.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.debugallnight.mytodo.dto.ApiErrorResponse;
import com.debugallnight.mytodo.dto.ProfileRequest;
import com.debugallnight.mytodo.dto.ProfileResponse;
import com.debugallnight.mytodo.mapper.ProfileMapper;
import com.debugallnight.mytodo.service.ProfileService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
@Tag(name = "Profile", description = "The user's name, shown in the greeting")
public class ProfileController {

    private final ProfileService profileService;
    private final ProfileMapper profileMapper;

    @GetMapping
    @Operation(summary = "Get the user's name", description = "The name is null until it has been set.")
    public ProfileResponse get() {
        return profileMapper.toResponse(profileService.get());
    }

    @PutMapping
    @Operation(summary = "Set the user's name", description = "Creates the profile the first time, then updates it.")
    @ApiResponse(responseCode = "200", description = "Saved")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public ProfileResponse update(@Valid @RequestBody ProfileRequest request) {
        return profileMapper.toResponse(profileService.save(profileMapper.toEntity(request)));
    }
}
