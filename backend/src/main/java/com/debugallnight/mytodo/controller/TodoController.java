package com.debugallnight.mytodo.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.debugallnight.mytodo.dto.ApiErrorResponse;
import com.debugallnight.mytodo.dto.SummaryResponse;
import com.debugallnight.mytodo.dto.TodoCompletedRequest;
import com.debugallnight.mytodo.dto.TodoRequest;
import com.debugallnight.mytodo.dto.TodoResponse;
import com.debugallnight.mytodo.mapper.TodoMapper;
import com.debugallnight.mytodo.model.TodoFilter;
import com.debugallnight.mytodo.service.TodoService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/todos")
@RequiredArgsConstructor
@Tag(name = "Tasks", description = "Create, read, update, complete and delete tasks")
public class TodoController {

    private final TodoService todoService;
    private final TodoMapper todoMapper;

    @GetMapping
    @Operation(summary = "List tasks",
            description = "All query parameters are optional and combine with AND. "
                    + "`completed` returns completed tasks, most recently completed first; "
                    + "the other filters only match open tasks.")
    @ApiResponse(responseCode = "200", description = "Tasks, earliest due first")
    @ApiResponse(responseCode = "400", description = "Invalid query parameter",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public List<TodoResponse> list(
            @Parameter(description = "today | scheduled | overdue | all | completed",
                    schema = @Schema(allowableValues = { "today", "scheduled", "overdue", "all", "completed" }))
            @RequestParam(required = false) TodoFilter filter,
            @Parameter(description = "Only tasks in this list") @RequestParam(required = false) Long listId,
            @Parameter(description = "Only completed (true) or open (false) tasks")
            @RequestParam(required = false) Boolean completed) {
        return todoMapper.toResponses(todoService.findAll(filter, listId, completed));
    }

    @GetMapping("/summary")
    @Operation(summary = "Counts for Today, Scheduled, All, Overdue and Completed")
    public SummaryResponse summary() {
        return todoMapper.toResponse(todoService.getSummary());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get one task with its sub-tasks")
    @ApiResponse(responseCode = "200", description = "The task")
    @ApiResponse(responseCode = "404", description = "Task not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public TodoResponse get(@PathVariable Long id) {
        return todoMapper.toResponse(todoService.getById(id));
    }

    @PostMapping
    @Operation(summary = "Create a task")
    @ApiResponse(responseCode = "201", description = "Created")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "List not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public ResponseEntity<TodoResponse> create(@Valid @RequestBody TodoRequest request) {
        TodoResponse created = todoMapper.toResponse(
                todoService.create(todoMapper.toEntity(request), request.listId()));
        return ResponseEntity.created(URI.create("/api/todos/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a task (full update)",
            description = "Replaces title, description, due date/time and list. "
                    + "Completion and sub-tasks have their own endpoints; `subtasks` is ignored here.")
    @ApiResponse(responseCode = "200", description = "Updated")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "Task or list not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public TodoResponse update(@PathVariable Long id, @Valid @RequestBody TodoRequest request) {
        return todoMapper.toResponse(
                todoService.update(id, todoMapper.toEntity(request), request.listId()));
    }

    @PatchMapping("/{id}/completed")
    @Operation(summary = "Mark a task completed or open",
            description = "Sets `completedAt` when completing and clears it when un-completing.")
    @ApiResponse(responseCode = "200", description = "Updated")
    @ApiResponse(responseCode = "404", description = "Task not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public TodoResponse setCompleted(@PathVariable Long id, @Valid @RequestBody TodoCompletedRequest request) {
        return todoMapper.toResponse(todoService.setCompleted(id, request.completed()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a task and its sub-tasks")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "Task not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public void delete(@PathVariable Long id) {
        todoService.delete(id);
    }
}
