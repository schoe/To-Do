package com.debugallnight.mytodo.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Set the user's name")
public record ProfileRequest(
        @NotBlank @Size(max = 50) @Schema(example = "Jack") String name) {
}
