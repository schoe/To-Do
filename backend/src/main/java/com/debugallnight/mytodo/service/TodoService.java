package com.debugallnight.mytodo.service;

import static com.debugallnight.mytodo.repository.TodoSpecifications.forFilter;
import static com.debugallnight.mytodo.repository.TodoSpecifications.hasCompleted;
import static com.debugallnight.mytodo.repository.TodoSpecifications.inList;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.mapper.TodoMapper;
import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.model.TodoFilter;
import com.debugallnight.mytodo.model.TodoSummary;
import com.debugallnight.mytodo.repository.TodoRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TodoService {

    static final String RESOURCE = "Task";

    /** Earliest due date first; tasks without a date last; all-day tasks before timed ones. */
    static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.asc("dueDate").nullsLast(),
            Sort.Order.asc("dueTime").nullsFirst(),
            Sort.Order.asc("id"));

    /** Completed tasks: most recently completed first. */
    static final Sort COMPLETED_SORT = Sort.by(
            Sort.Order.desc("completedAt").nullsLast(),
            Sort.Order.desc("id"));

    private final TodoRepository todoRepository;
    private final TodoListService listService;
    private final TodoMapper todoMapper;
    private final Clock clock;

    /**
     * @param filter    optional derived category (COMPLETED matches completed tasks; the others open tasks)
     * @param listId    optional list to restrict to
     * @param completed optional completed flag
     */
    public List<Todo> findAll(TodoFilter filter, Long listId, Boolean completed) {
        Specification<Todo> spec = Specification.unrestricted();
        if (filter != null) {
            spec = spec.and(forFilter(filter, today(), now()));
        }
        if (listId != null) {
            spec = spec.and(inList(listId));
        }
        if (completed != null) {
            spec = spec.and(hasCompleted(completed));
        }
        return todoRepository.findAll(spec, filter == TodoFilter.COMPLETED ? COMPLETED_SORT : DEFAULT_SORT);
    }

    public Todo getById(Long id) {
        return todoRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    public TodoSummary getSummary() {
        LocalDate today = today();
        LocalTime now = now();
        return new TodoSummary(
                todoRepository.count(forFilter(TodoFilter.TODAY, today, now)),
                todoRepository.count(forFilter(TodoFilter.SCHEDULED, today, now)),
                todoRepository.count(forFilter(TodoFilter.ALL, today, now)),
                todoRepository.count(forFilter(TodoFilter.OVERDUE, today, now)),
                todoRepository.count(forFilter(TodoFilter.COMPLETED, today, now)));
    }

    @Transactional
    public Todo create(Todo todo, Long listId) {
        todo.setList(listId == null ? null : listService.getById(listId));
        todo.setCompleted(false);
        todo.setCompletedAt(null);
        List<Subtask> initialSubtasks = todo.getSubtasks() == null ? List.of() : new ArrayList<>(todo.getSubtasks());
        todo.setSubtasks(new ArrayList<>());
        initialSubtasks.forEach(todo::addSubtask);
        Todo saved = todoRepository.save(todo);
        log.info("Created task {}", saved.getId());
        return saved;
    }

    /** Full update of the editable fields. Completion and sub-tasks are changed via their own endpoints. */
    @Transactional
    public Todo update(Long id, Todo changes, Long listId) {
        Todo todo = getById(id);
        todoMapper.copyEditableFields(changes, todo);
        todo.setList(listId == null ? null : listService.getById(listId));
        return todoRepository.saveAndFlush(todo);
    }

    /** Sets completedAt when completing, clears it when un-completing. Sub-tasks are not changed. */
    @Transactional
    public Todo setCompleted(Long id, boolean completed) {
        Todo todo = getById(id);
        if (todo.isCompleted() != completed) {
            todo.setCompleted(completed);
            todo.setCompletedAt(completed ? Instant.now(clock) : null);
        }
        return todoRepository.saveAndFlush(todo);
    }

    /** Deletes the task and (by cascade) its sub-tasks. */
    @Transactional
    public void delete(Long id) {
        Todo todo = todoRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
        todoRepository.delete(todo);
        log.info("Deleted task {}", id);
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private LocalTime now() {
        return LocalTime.now(clock);
    }
}
