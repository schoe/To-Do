package com.debugallnight.mytodo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.Spy;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.mapper.TodoMapper;
import com.debugallnight.mytodo.mapper.TodoMapperImpl;
import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.model.TodoFilter;
import com.debugallnight.mytodo.model.TodoList;
import com.debugallnight.mytodo.model.TodoSummary;
import com.debugallnight.mytodo.repository.TodoRepository;

@ExtendWith(MockitoExtension.class)
class TodoServiceTest {

    private static final Instant NOW = Instant.parse("2026-11-27T10:00:00Z");

    @Mock
    private TodoRepository todoRepository;
    @Mock
    private TodoListService listService;
    @Spy
    private TodoMapper todoMapper = new TodoMapperImpl();

    private TodoService service;

    @BeforeEach
    void setUp() {
        service = new TodoService(todoRepository, listService, todoMapper, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    void createAssignsListAndLinksSubtasks() {
        TodoList list = list(5L);
        when(listService.getById(5L)).thenReturn(list);
        when(todoRepository.save(any(Todo.class))).thenAnswer(inv -> inv.getArgument(0));

        Todo todo = todo("Shop");
        Subtask rice = new Subtask();
        rice.setTitle("rice");
        todo.setSubtasks(new java.util.ArrayList<>(List.of(rice)));

        Todo saved = service.create(todo, 5L);

        assertThat(saved.getList()).isSameAs(list);
        assertThat(saved.isCompleted()).isFalse();
        assertThat(saved.getSubtasks()).singleElement().satisfies(s -> assertThat(s.getTodo()).isSameAs(saved));
    }

    @Test
    void createWithoutListLeavesListNull() {
        when(todoRepository.save(any(Todo.class))).thenAnswer(inv -> inv.getArgument(0));

        Todo saved = service.create(todo("No list"), null);

        assertThat(saved.getList()).isNull();
        verify(listService, never()).getById(any());
    }

    @Test
    void createWithUnknownListThrowsNotFound() {
        when(listService.getById(99L)).thenThrow(new ResourceNotFoundException("List", 99L));

        assertThatThrownBy(() -> service.create(todo("x"), 99L)).isInstanceOf(ResourceNotFoundException.class);
        verify(todoRepository, never()).save(any());
    }

    @Test
    void updateCopiesEditableFieldsAndKeepsCompletion() {
        Todo existing = todo("Old");
        existing.setId(1L);
        existing.setCompleted(true);
        existing.setCompletedAt(NOW);
        when(todoRepository.findWithDetailsById(1L)).thenReturn(Optional.of(existing));
        when(todoRepository.saveAndFlush(existing)).thenReturn(existing);

        Todo changes = todo("New");
        changes.setDescription("desc");
        changes.setDueDate(LocalDate.of(2026, 12, 1));

        Todo updated = service.update(1L, changes, null);

        assertThat(updated.getId()).isEqualTo(1L);
        assertThat(updated.getTitle()).isEqualTo("New");
        assertThat(updated.getDescription()).isEqualTo("desc");
        assertThat(updated.getDueDate()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(updated.isCompleted()).isTrue();
        assertThat(updated.getCompletedAt()).isEqualTo(NOW);
        assertThat(updated.getList()).isNull();
    }

    @Test
    void updateUnknownTaskThrowsNotFound() {
        when(todoRepository.findWithDetailsById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(1L, todo("x"), null))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Task with id 1");
    }

    @Test
    void completingSetsCompletedAtAndUncompletingClearsIt() {
        Todo existing = todo("Task");
        when(todoRepository.findWithDetailsById(1L)).thenReturn(Optional.of(existing));
        when(todoRepository.saveAndFlush(existing)).thenReturn(existing);

        service.setCompleted(1L, true);
        assertThat(existing.isCompleted()).isTrue();
        assertThat(existing.getCompletedAt()).isEqualTo(NOW);

        service.setCompleted(1L, false);
        assertThat(existing.isCompleted()).isFalse();
        assertThat(existing.getCompletedAt()).isNull();
    }

    @Test
    void completingDoesNotChangeSubtasks() {
        Todo existing = todo("Task");
        Subtask open = new Subtask();
        open.setTitle("step");
        existing.addSubtask(open);
        when(todoRepository.findWithDetailsById(1L)).thenReturn(Optional.of(existing));
        when(todoRepository.saveAndFlush(existing)).thenReturn(existing);

        service.setCompleted(1L, true);

        assertThat(open.isCompleted()).isFalse();
    }

    @Test
    void completingAlreadyCompletedTaskKeepsOriginalCompletedAt() {
        Instant earlier = Instant.parse("2026-11-01T08:00:00Z");
        Todo existing = todo("Task");
        existing.setCompleted(true);
        existing.setCompletedAt(earlier);
        when(todoRepository.findWithDetailsById(1L)).thenReturn(Optional.of(existing));
        when(todoRepository.saveAndFlush(existing)).thenReturn(existing);

        service.setCompleted(1L, true);

        assertThat(existing.getCompletedAt()).isEqualTo(earlier);
    }

    @Test
    void completedFilterSortsMostRecentlyCompletedFirst() {
        when(todoRepository.findAll(any(Specification.class), any(Sort.class))).thenReturn(List.of());

        service.findAll(TodoFilter.COMPLETED, null, null);
        verify(todoRepository).findAll(any(Specification.class), eq(TodoService.COMPLETED_SORT));

        service.findAll(TodoFilter.TODAY, null, null);
        verify(todoRepository).findAll(any(Specification.class), eq(TodoService.DEFAULT_SORT));
    }

    @Test
    void summaryHasFiveCounts() {
        when(todoRepository.count(any(Specification.class))).thenReturn(1L, 2L, 3L, 4L, 5L);

        assertThat(service.getSummary()).isEqualTo(new TodoSummary(1, 2, 3, 4, 5));
    }

    @Test
    void deleteRemovesTask() {
        Todo existing = todo("Task");
        when(todoRepository.findById(1L)).thenReturn(Optional.of(existing));

        service.delete(1L);

        verify(todoRepository).delete(existing);
    }

    @Test
    void deleteUnknownTaskThrowsNotFound() {
        when(todoRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(ResourceNotFoundException.class);
    }

    private static Todo todo(String title) {
        Todo todo = new Todo();
        todo.setTitle(title);
        return todo;
    }

    private static TodoList list(Long id) {
        TodoList list = new TodoList();
        list.setId(id);
        list.setName("Work");
        list.setColor("#F8DDF7");
        return list;
    }
}
