package com.debugallnight.mytodo.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.mapper.SubtaskMapper;
import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.repository.SubtaskRepository;
import com.debugallnight.mytodo.repository.TodoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class SubtaskService {

    static final String RESOURCE = "Sub-task";

    private final SubtaskRepository subtaskRepository;
    private final TodoRepository todoRepository;
    private final SubtaskMapper subtaskMapper;

    public Subtask add(Long todoId, Subtask subtask) {
        Todo todo = todoRepository.findById(todoId)
                .orElseThrow(() -> new ResourceNotFoundException(TodoService.RESOURCE, todoId));
        todo.addSubtask(subtask);
        return subtaskRepository.save(subtask);
    }

    public Subtask update(Long todoId, Long id, Subtask changes) {
        Subtask subtask = getForTodo(todoId, id);
        subtaskMapper.copyEditableFields(changes, subtask);
        return subtaskRepository.saveAndFlush(subtask);
    }

    public void delete(Long todoId, Long id) {
        Subtask subtask = getForTodo(todoId, id);
        subtask.getTodo().removeSubtask(subtask);
        subtaskRepository.delete(subtask);
    }

    private Subtask getForTodo(Long todoId, Long id) {
        if (!todoRepository.existsById(todoId)) {
            throw new ResourceNotFoundException(TodoService.RESOURCE, todoId);
        }
        return subtaskRepository.findByIdAndTodoId(id, todoId)
                .orElseThrow(() -> new ResourceNotFoundException(RESOURCE, id));
    }
}
