package com.debugallnight.mytodo.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValueMappingStrategy;
import org.mapstruct.ReportingPolicy;

import com.debugallnight.mytodo.dto.SummaryResponse;
import com.debugallnight.mytodo.dto.TodoRequest;
import com.debugallnight.mytodo.dto.TodoResponse;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.model.TodoSummary;

@Mapper(componentModel = "spring", uses = SubtaskMapper.class, unmappedTargetPolicy = ReportingPolicy.ERROR,
        nullValueIterableMappingStrategy = NullValueMappingStrategy.RETURN_DEFAULT)
public interface TodoMapper {

    /** The list is resolved by the service from {@code listId}. */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "list", ignore = true)
    @Mapping(target = "completed", ignore = true)
    @Mapping(target = "completedAt", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Todo toEntity(TodoRequest request);

    @Mapping(target = "listId", source = "list.id")
    @Mapping(target = "listName", source = "list.name")
    @Mapping(target = "listColor", source = "list.color")
    TodoResponse toResponse(Todo todo);

    List<TodoResponse> toResponses(List<Todo> todos);

    SummaryResponse toResponse(TodoSummary summary);

    /** Copies the user-editable fields from {@code source} onto a managed entity. */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "list", ignore = true)
    @Mapping(target = "subtasks", ignore = true)
    @Mapping(target = "completed", ignore = true)
    @Mapping(target = "completedAt", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void copyEditableFields(Todo source, @MappingTarget Todo target);
}
