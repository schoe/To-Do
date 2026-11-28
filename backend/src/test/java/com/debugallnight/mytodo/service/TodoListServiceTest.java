package com.debugallnight.mytodo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import com.debugallnight.mytodo.exception.DuplicateResourceException;
import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.mapper.TodoListMapper;
import com.debugallnight.mytodo.mapper.TodoListMapperImpl;
import com.debugallnight.mytodo.model.TodoList;
import com.debugallnight.mytodo.model.TodoListWithCounts;
import com.debugallnight.mytodo.repository.ListTaskCounts;
import com.debugallnight.mytodo.repository.TodoListRepository;
import com.debugallnight.mytodo.repository.TodoRepository;

@ExtendWith(MockitoExtension.class)
class TodoListServiceTest {

    @Mock
    private TodoListRepository listRepository;
    @Mock
    private TodoRepository todoRepository;
    @Spy
    private TodoListMapper listMapper = new TodoListMapperImpl();
    @InjectMocks
    private TodoListService service;

    @Test
    void findAllAddsCountsAndZeroForEmptyLists() {
        TodoList work = list(1L, "Work");
        TodoList grocery = list(2L, "Grocery");
        when(listRepository.findAll(any(Sort.class))).thenReturn(List.of(work, grocery));
        when(todoRepository.countTasksPerList()).thenReturn(List.of(counts(1L, 5, 2)));

        List<TodoListWithCounts> result = service.findAll();

        assertThat(result).containsExactly(
                new TodoListWithCounts(work, 5, 2),
                new TodoListWithCounts(grocery, 0, 0));
    }

    @Test
    void createRejectsDuplicateName() {
        when(listRepository.existsByNameIgnoreCase("Work")).thenReturn(true);

        assertThatThrownBy(() -> service.create(list(null, "Work")))
                .isInstanceOf(DuplicateResourceException.class);
        verify(listRepository, never()).save(any());
    }

    @Test
    void createSavesNewList() {
        TodoList list = list(null, "Work");
        when(listRepository.save(list)).thenReturn(list);

        TodoListWithCounts result = service.create(list);

        assertThat(result).isEqualTo(new TodoListWithCounts(list, 0, 0));
    }

    @Test
    void updateRenamesAndRecolors() {
        TodoList existing = list(1L, "Work");
        when(listRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(listRepository.saveAndFlush(existing)).thenReturn(existing);
        when(todoRepository.countByListId(1L)).thenReturn(3L);
        when(todoRepository.countByListIdAndCompletedTrue(1L)).thenReturn(1L);

        TodoList changes = list(null, "Office");
        changes.setColor("#000000");
        TodoListWithCounts result = service.update(1L, changes);

        assertThat(existing.getId()).isEqualTo(1L);
        assertThat(existing.getName()).isEqualTo("Office");
        assertThat(existing.getColor()).isEqualTo("#000000");
        assertThat(result.taskCount()).isEqualTo(3);
        assertThat(result.completedCount()).isEqualTo(1);
    }

    @Test
    void updateRejectsNameUsedByAnotherList() {
        when(listRepository.findById(1L)).thenReturn(Optional.of(list(1L, "Work")));
        when(listRepository.existsByNameIgnoreCaseAndIdNot("Grocery", 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.update(1L, list(null, "Grocery")))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void updateUnknownListThrowsNotFound() {
        when(listRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(1L, list(null, "x")))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteDetachesTasksBeforeDeletingList() {
        TodoList existing = list(1L, "Work");
        when(listRepository.findById(1L)).thenReturn(Optional.of(existing));

        service.delete(1L);

        InOrder order = inOrder(todoRepository, listRepository);
        order.verify(todoRepository).detachFromList(1L);
        order.verify(listRepository).delete(existing);
    }

    @Test
    void deleteUnknownListThrowsNotFound() {
        when(listRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(1L)).isInstanceOf(ResourceNotFoundException.class);
        verify(todoRepository, never()).detachFromList(any());
    }

    private static TodoList list(Long id, String name) {
        TodoList list = new TodoList();
        list.setId(id);
        list.setName(name);
        list.setColor("#F8DDF7");
        return list;
    }

    private static ListTaskCounts counts(Long listId, long tasks, long completed) {
        return new ListTaskCounts() {
            @Override
            public Long getListId() {
                return listId;
            }

            @Override
            public long getTaskCount() {
                return tasks;
            }

            @Override
            public long getCompletedCount() {
                return completed;
            }
        };
    }
}
