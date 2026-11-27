package com.debugallnight.mytodo.dto;

public record SummaryResponse(long today, long scheduled, long all, long overdue, long completed) {
}
