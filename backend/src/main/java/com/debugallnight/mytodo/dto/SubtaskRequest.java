package com.debugallnight.mytodo.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SubtaskRequest(
        @NotBlank @Size(max = 200) String title,
        @Schema(description = "Defaults to false when omitted") Boolean completed) {
}
