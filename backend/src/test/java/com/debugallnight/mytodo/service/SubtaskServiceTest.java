package com.debugallnight.mytodo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.mapper.SubtaskMapper;
import com.debugallnight.mytodo.mapper.SubtaskMapperImpl;
import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.repository.SubtaskRepository;
import com.debugallnight.mytodo.repository.TodoRepository;

@ExtendWith(MockitoExtension.class)
class SubtaskServiceTest {

    @Mock
    private SubtaskRepository subtaskRepository;
    @Mock
    private TodoRepository todoRepository;
    @Spy
    private SubtaskMapper subtaskMapper = new SubtaskMapperImpl();
    @InjectMocks
    private SubtaskService service;

    @Test
    void addLinksSubtaskToTask() {
        Todo todo = new Todo();
        when(todoRepository.findById(1L)).thenReturn(Optional.of(todo));
        when(subtaskRepository.save(any(Subtask.class))).thenAnswer(inv -> inv.getArgument(0));

        Subtask saved = service.add(1L, subtask("bag", false));

        assertThat(saved.getTodo()).isSameAs(todo);
        assertThat(todo.getSubtasks()).containsExactly(saved);
    }

    @Test
    void addToUnknownTaskThrowsNotFound() {
        when(todoRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.add(1L, subtask("bag", false)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Task with id 1");
    }

    @Test
    void updateChangesTitleAndCompleted() {
        Subtask existing = subtask("bag", false);
        existing.setId(7L);
        when(todoRepository.existsById(1L)).thenReturn(true);
        when(subtaskRepository.findByIdAndTodoId(7L, 1L)).thenReturn(Optional.of(existing));
        when(subtaskRepository.saveAndFlush(existing)).thenReturn(existing);

        service.update(1L, 7L, subtask("big bag", true));

        assertThat(existing.getId()).isEqualTo(7L);
        assertThat(existing.getTitle()).isEqualTo("big bag");
        assertThat(existing.isCompleted()).isTrue();
    }

    @Test
    void updateSubtaskOfAnotherTaskThrowsNotFound() {
        when(todoRepository.existsById(1L)).thenReturn(true);
        when(subtaskRepository.findByIdAndTodoId(7L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(1L, 7L, subtask("x", false)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Sub-task with id 7");
    }

    @Test
    void deleteRemovesSubtaskFromTask() {
        Todo todo = new Todo();
        Subtask existing = subtask("bag", false);
        todo.addSubtask(existing);
        when(todoRepository.existsById(1L)).thenReturn(true);
        when(subtaskRepository.findByIdAndTodoId(7L, 1L)).thenReturn(Optional.of(existing));

        service.delete(1L, 7L);

        assertThat(todo.getSubtasks()).isEmpty();
        verify(subtaskRepository).delete(existing);
    }

    private static Subtask subtask(String title, boolean completed) {
        Subtask subtask = new Subtask();
        subtask.setTitle(title);
        subtask.setCompleted(completed);
        return subtask;
    }
}
