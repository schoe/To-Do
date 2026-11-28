package com.debugallnight.mytodo.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

import com.debugallnight.mytodo.dto.ProfileRequest;
import com.debugallnight.mytodo.dto.ProfileResponse;
import com.debugallnight.mytodo.model.UserProfile;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface ProfileMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    UserProfile toEntity(ProfileRequest request);

    ProfileResponse toResponse(UserProfile profile);

    /** Copies the user-editable fields from {@code source} onto a managed entity. */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    void copyEditableFields(UserProfile source, @MappingTarget UserProfile target);
}
