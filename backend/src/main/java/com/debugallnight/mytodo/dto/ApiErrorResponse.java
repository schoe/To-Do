package com.debugallnight.mytodo.dto;

import java.time.Instant;
import java.util.List;

/** The single JSON shape used for every error response. */
public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        List<FieldError> fieldErrors) {

    public record FieldError(String field, String message) {
    }
}
