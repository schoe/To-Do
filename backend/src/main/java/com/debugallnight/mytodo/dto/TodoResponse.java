package com.debugallnight.mytodo.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;

public record TodoResponse(
        Long id,
        String title,
        String description,
        LocalDate dueDate,
        @Schema(type = "string", example = "14:30") LocalTime dueTime,
        boolean completed,
        Instant completedAt,
        Long listId,
        String listName,
        String listColor,
        List<SubtaskResponse> subtasks,
        Instant createdAt,
        Instant updatedAt) {
}
