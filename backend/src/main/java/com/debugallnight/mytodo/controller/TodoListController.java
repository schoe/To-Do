package com.debugallnight.mytodo.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.debugallnight.mytodo.dto.ApiErrorResponse;
import com.debugallnight.mytodo.dto.TodoListRequest;
import com.debugallnight.mytodo.dto.TodoListResponse;
import com.debugallnight.mytodo.mapper.TodoListMapper;
import com.debugallnight.mytodo.service.TodoListService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/lists")
@RequiredArgsConstructor
@Tag(name = "Lists", description = "Colored groups of tasks")
public class TodoListController {

    private final TodoListService listService;
    private final TodoListMapper listMapper;

    @GetMapping
    @Operation(summary = "All lists with task and completed counts")
    public List<TodoListResponse> list() {
        return listMapper.toResponses(listService.findAll());
    }

    @PostMapping
    @Operation(summary = "Create a list")
    @ApiResponse(responseCode = "201", description = "Created")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "A list with this name already exists",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public ResponseEntity<TodoListResponse> create(@Valid @RequestBody TodoListRequest request) {
        TodoListResponse created = listMapper.toResponse(listService.create(listMapper.toEntity(request)));
        return ResponseEntity.created(URI.create("/api/lists/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Rename or recolor a list")
    @ApiResponse(responseCode = "200", description = "Updated")
    @ApiResponse(responseCode = "400", description = "Validation failed",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "List not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "A list with this name already exists",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public TodoListResponse update(@PathVariable Long id, @Valid @RequestBody TodoListRequest request) {
        return listMapper.toResponse(listService.update(id, listMapper.toEntity(request)));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a list", description = "Its tasks are kept and no longer belong to a list.")
    @ApiResponse(responseCode = "204", description = "Deleted")
    @ApiResponse(responseCode = "404", description = "List not found",
            content = @Content(schema = @Schema(implementation = ApiErrorResponse.class)))
    public void delete(@PathVariable Long id) {
        listService.delete(id);
    }
}
