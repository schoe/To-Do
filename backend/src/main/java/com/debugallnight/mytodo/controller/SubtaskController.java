package com.debugallnight.mytodo.controller;

import java.net.URI;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.debugallnight.mytodo.dto.ApiErrorResponse;
import com.debugallnight.mytodo.dto.SubtaskRequest;
import com.debugallnight.mytodo.dto.SubtaskResponse;
import com.debugallnight.mytodo.mapper.SubtaskMapper;
import com.debugallnight.mytodo.service.SubtaskService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/todos/{todoId}/subtasks")
@RequiredArgsConstructor
@Tag(name = "Sub-tasks", description = "Steps inside a task")
public class SubtaskController {

    private final SubtaskService subtaskService;
    private final SubtaskMapper subtaskMapper;

    @PostMapping
    @Operation(summary = "Add a sub-task to a task")
    @ApiResponse(responseCode = "201", description = "Created")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "Task not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public ResponseEntity<SubtaskResponse> add(@PathVariable Long todoId,
            @Valid @RequestBody SubtaskRequest request) {
        SubtaskResponse created = subtaskMapper.toResponse(
                subtaskService.add(todoId, subtaskMapper.toEntity(request)));
        return ResponseEntity
                .created(URI.create("/api/todos/" + todoId + "/subtasks/" + created.id()))
                .body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a sub-task's title and completed flag",
            description = "`completed` defaults to false when omitted.")
    @ApiResponse(responseCode = "200", description = "Updated")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "Task or sub-task not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public SubtaskResponse update(@PathVariable Long todoId, @PathVariable Long id,
            @Valid @RequestBody SubtaskRequest request) {
        return subtaskMapper.toResponse(subtaskService.update(todoId, id, subtaskMapper.toEntity(request)));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a sub-task")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Task or sub-task not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public void delete(@PathVariable Long todoId, @PathVariable Long id) {
        subtaskService.delete(todoId, id);
    }
}
