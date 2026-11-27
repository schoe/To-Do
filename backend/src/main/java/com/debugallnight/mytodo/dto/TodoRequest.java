package com.debugallnight.mytodo.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@DueTimeRequiresDueDate
@Schema(description = "Create or fully update a task")
public record TodoRequest(
        @NotBlank @Size(max = 200) String title,
        @Size(max = 2000) String description,
        @Schema(example = "2026-11-27") LocalDate dueDate,
        @Schema(type = "string", example = "14:30", description = "Only allowed when dueDate is set") LocalTime dueTime,
        @Schema(description = "Id of the list, or null for no list") Long listId,
        @Schema(description = "Initial sub-tasks. Only used on create; on update, manage sub-tasks via the sub-task endpoints.")
        List<@Valid SubtaskRequest> subtasks) {
}
