package com.debugallnight.mytodo.dto;

import java.time.Instant;

public record TodoListResponse(
        Long id,
        String name,
        String color,
        long taskCount,
        long completedCount,
        Instant createdAt,
        Instant updatedAt) {
}
