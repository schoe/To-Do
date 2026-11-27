package com.debugallnight.mytodo.repository;

import java.time.LocalDate;
import java.time.LocalTime;

import org.springframework.data.jpa.domain.Specification;

import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.model.TodoFilter;

/**
 * Query building blocks for tasks. The summary counts and the filtered task list use
 * the same specifications, so they always agree.
 */
public final class TodoSpecifications {

    private static final String COMPLETED = "completed";
    private static final String DUE_DATE = "dueDate";
    private static final String DUE_TIME = "dueTime";

    private TodoSpecifications() {
    }

    public static Specification<Todo> forFilter(TodoFilter filter, LocalDate today, LocalTime now) {
        return switch (filter) {
            case TODAY -> dueToday(today, now);
            case SCHEDULED -> scheduled(today);
            case OVERDUE -> overdue(today, now);
            case ALL -> open();
            case COMPLETED -> hasCompleted(true);
        };
    }

    public static Specification<Todo> open() {
        return (root, query, cb) -> cb.isFalse(root.get(COMPLETED));
    }

    /** open AND (dueDate &lt; today OR (dueDate = today AND dueTime &lt; now)) */
    public static Specification<Todo> overdue(LocalDate today, LocalTime now) {
        return open().and((root, query, cb) -> cb.or(
                cb.lessThan(root.get(DUE_DATE), today),
                cb.and(
                        cb.equal(root.get(DUE_DATE), today),
                        cb.lessThan(root.get(DUE_TIME), now))));
    }

    /** open AND dueDate = today AND not overdue (no time, or time not yet passed) */
    public static Specification<Todo> dueToday(LocalDate today, LocalTime now) {
        return open().and((root, query, cb) -> cb.and(
                cb.equal(root.get(DUE_DATE), today),
                cb.or(
                        cb.isNull(root.get(DUE_TIME)),
                        cb.greaterThanOrEqualTo(root.get(DUE_TIME), now))));
    }

    /** open AND dueDate &gt; today */
    public static Specification<Todo> scheduled(LocalDate today) {
        return open().and((root, query, cb) -> cb.greaterThan(root.get(DUE_DATE), today));
    }

    public static Specification<Todo> inList(Long listId) {
        return (root, query, cb) -> cb.equal(root.get("list").get("id"), listId);
    }

    public static Specification<Todo> hasCompleted(boolean completed) {
        return (root, query, cb) -> cb.equal(root.get(COMPLETED), completed);
    }
}
