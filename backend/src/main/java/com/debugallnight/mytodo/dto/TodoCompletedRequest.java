package com.debugallnight.mytodo.dto;

import jakarta.validation.constraints.NotNull;

public record TodoCompletedRequest(@NotNull Boolean completed) {
}
