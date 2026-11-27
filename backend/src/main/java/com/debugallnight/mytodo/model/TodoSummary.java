package com.debugallnight.mytodo.model;

/** The summary counts shown on the home screen. */
public record TodoSummary(long today, long scheduled, long all, long overdue, long completed) {
}
