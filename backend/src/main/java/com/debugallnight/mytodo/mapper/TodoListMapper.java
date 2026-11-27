package com.debugallnight.mytodo.mapper;

import java.util.List;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

import com.debugallnight.mytodo.dto.TodoListRequest;
import com.debugallnight.mytodo.dto.TodoListResponse;
import com.debugallnight.mytodo.model.TodoList;
import com.debugallnight.mytodo.model.TodoListWithCounts;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface TodoListMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    TodoList toEntity(TodoListRequest request);

    @Mapping(target = "id", source = "list.id")
    @Mapping(target = "name", source = "list.name")
    @Mapping(target = "color", source = "list.color")
    @Mapping(target = "createdAt", source = "list.createdAt")
    @Mapping(target = "updatedAt", source = "list.updatedAt")
    TodoListResponse toResponse(TodoListWithCounts value);

    List<TodoListResponse> toResponses(List<TodoListWithCounts> values);

    /** Copies the user-editable fields from {@code source} onto a managed entity. */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void copyEditableFields(TodoList source, @MappingTarget TodoList target);
}
