package com.debugallnight.mytodo.controller;

import java.time.Instant;
import java.util.List;

import org.jspecify.annotations.Nullable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.debugallnight.mytodo.dto.ApiErrorResponse;
import com.debugallnight.mytodo.exception.DuplicateResourceException;
import com.debugallnight.mytodo.exception.ResourceNotFoundException;

import lombok.extern.slf4j.Slf4j;

/**
 * Turns every error into the same JSON shape: {@code { timestamp, status, error, message, fieldErrors[] }}.
 * Extends {@link ResponseEntityExceptionHandler} so Spring MVC's own errors (bad JSON, unknown path,
 * wrong method, ...) use that shape too.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), List.of());
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<ApiErrorResponse> handleDuplicate(DuplicateResourceException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), List.of());
    }

    /** Safety net, e.g. two requests creating the same list name at the same time. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(DataIntegrityViolationException ex) {
        log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        return build(HttpStatus.CONFLICT, "The request conflicts with existing data", List.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(Exception ex) {
        log.error("Unexpected error", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred", List.of());
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<ApiErrorResponse.FieldError> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> new ApiErrorResponse.FieldError(error.getField(), error.getDefaultMessage()))
                .toList();
        return toObject(build(HttpStatus.BAD_REQUEST, "Validation failed", fieldErrors));
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return toObject(build(HttpStatus.BAD_REQUEST, "Malformed JSON request body", List.of()));
    }

    /** Called for all other Spring MVC exceptions handled by the base class. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, @Nullable Object body,
            HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        String message;
        if (ex instanceof MethodArgumentTypeMismatchException mismatch) {
            message = "Invalid value '" + mismatch.getValue() + "' for parameter '" + mismatch.getName() + "'";
        } else if (ex instanceof ErrorResponse errorResponse && errorResponse.getBody().getDetail() != null) {
            message = errorResponse.getBody().getDetail();
        } else {
            message = HttpStatus.valueOf(statusCode.value()).getReasonPhrase();
        }
        ApiErrorResponse error = errorBody(HttpStatus.valueOf(statusCode.value()), message, List.of());
        return ResponseEntity.status(statusCode).headers(headers).body(error);
    }

    private static ResponseEntity<ApiErrorResponse> build(HttpStatus status, String message,
            List<ApiErrorResponse.FieldError> fieldErrors) {
        return ResponseEntity.status(status).body(errorBody(status, message, fieldErrors));
    }

    private static ApiErrorResponse errorBody(HttpStatus status, String message,
            List<ApiErrorResponse.FieldError> fieldErrors) {
        return new ApiErrorResponse(Instant.now(), status.value(), status.getReasonPhrase(), message, fieldErrors);
    }

    private static ResponseEntity<Object> toObject(ResponseEntity<ApiErrorResponse> response) {
        return ResponseEntity.status(response.getStatusCode()).body(response.getBody());
    }
}
