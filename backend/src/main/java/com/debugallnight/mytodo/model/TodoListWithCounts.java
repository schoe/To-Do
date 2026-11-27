package com.debugallnight.mytodo.model;

/** A list together with how many tasks it has and how many of them are completed. */
public record TodoListWithCounts(TodoList list, long taskCount, long completedCount) {
}
