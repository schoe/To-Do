package com.debugallnight.mytodo.model;

/**
 * Derived task categories (see SPEC section 5). All except COMPLETED only include open tasks.
 * <ul>
 * <li>OVERDUE: dueDate &lt; today, or dueDate = today and dueTime &lt; now</li>
 * <li>TODAY: dueDate = today and not overdue</li>
 * <li>SCHEDULED: dueDate &gt; today</li>
 * <li>ALL: every open task, including tasks with no due date</li>
 * <li>COMPLETED: every completed task</li>
 * </ul>
 */
public enum TodoFilter {
    TODAY, SCHEDULED, OVERDUE, ALL, COMPLETED
}
