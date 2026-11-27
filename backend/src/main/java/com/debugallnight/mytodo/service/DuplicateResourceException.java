package com.debugallnight.mytodo.service;

/** Thrown when a unique value is already taken. Mapped to HTTP 409. */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
