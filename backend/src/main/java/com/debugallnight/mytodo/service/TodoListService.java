package com.debugallnight.mytodo.service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.debugallnight.mytodo.exception.DuplicateResourceException;
import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.mapper.TodoListMapper;
import com.debugallnight.mytodo.model.TodoList;
import com.debugallnight.mytodo.model.TodoListWithCounts;
import com.debugallnight.mytodo.repository.ListTaskCounts;
import com.debugallnight.mytodo.repository.TodoListRepository;
import com.debugallnight.mytodo.repository.TodoRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TodoListService {

    static final String RESOURCE = "List";

    private final TodoListRepository listRepository;
    private final TodoRepository todoRepository;
    private final TodoListMapper listMapper;

    public List<TodoListWithCounts> findAll() {
        Map<Long, ListTaskCounts> counts = todoRepository.countTasksPerList().stream()
                .collect(Collectors.toMap(ListTaskCounts::getListId, Function.identity()));
        return listRepository.findAll(Sort.by("id")).stream()
                .map(list -> {
                    ListTaskCounts c = counts.get(list.getId());
                    return c == null
                            ? new TodoListWithCounts(list, 0, 0)
                            : new TodoListWithCounts(list, c.getTaskCount(), c.getCompletedCount());
                })
                .toList();
    }

    public TodoList getById(Long id) {
        return listRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }

    @Transactional
    public TodoListWithCounts create(TodoList list) {
        if (listRepository.existsByNameIgnoreCase(list.getName())) {
            throw duplicateName(list.getName());
        }
        TodoList saved = listRepository.save(list);
        log.info("Created list {}", saved.getId());
        return new TodoListWithCounts(saved, 0, 0);
    }

    @Transactional
    public TodoListWithCounts update(Long id, TodoList changes) {
        TodoList list = getById(id);
        if (listRepository.existsByNameIgnoreCaseAndIdNot(changes.getName(), id)) {
            throw duplicateName(changes.getName());
        }
        listMapper.copyEditableFields(changes, list);
        TodoList saved = listRepository.saveAndFlush(list);
        return new TodoListWithCounts(saved,
                todoRepository.countByListId(id),
                todoRepository.countByListIdAndCompletedTrue(id));
    }

    /** Deletes the list. Its tasks are kept and become list-less. */
    @Transactional
    public void delete(Long id) {
        TodoList list = getById(id);
        int detached = todoRepository.detachFromList(id);
        listRepository.delete(list);
        log.info("Deleted list {} ({} tasks moved to no list)", id, detached);
    }

    private static DuplicateResourceException duplicateName(String name) {
        return new DuplicateResourceException("A list named '" + name + "' already exists");
    }
}
