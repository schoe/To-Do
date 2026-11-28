package com.debugallnight.mytodo.dto;

import java.time.Instant;

import io.swagger.v3.oas.annotations.media.Schema;

public record ProfileResponse(
        @Schema(description = "The user's name, or null if it has not been set yet", example = "Jack") String name,
        @Schema(description = "When the name was last saved, or null if it has not been set yet") Instant updatedAt) {
}
