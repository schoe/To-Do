package com.debugallnight.mytodo.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

import com.debugallnight.mytodo.dto.SubtaskRequest;
import com.debugallnight.mytodo.dto.SubtaskResponse;
import com.debugallnight.mytodo.model.Subtask;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface SubtaskMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "todo", ignore = true)
    @Mapping(target = "completed", defaultValue = "false")
    Subtask toEntity(SubtaskRequest request);

    SubtaskResponse toResponse(Subtask subtask);

    /** Copies the user-editable fields from {@code source} onto a managed entity. */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "todo", ignore = true)
    void copyEditableFields(Subtask source, @MappingTarget Subtask target);
}
