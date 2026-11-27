package com.debugallnight.mytodo.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TodoListRequest(
        @NotBlank @Size(max = 50) String name,
        @NotBlank
        @Pattern(regexp = TodoListRequest.COLOR_PATTERN,
                message = "must be a hex color like #F8DDF7 or a palette token like pink")
        @Schema(example = "#F8DDF7")
        String color) {

    /** #RGB, #RRGGBB, or a lower-case palette token such as "pink" or "light-blue". */
    public static final String COLOR_PATTERN = "^(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}|[a-z][a-z0-9-]{0,29})$";
}
