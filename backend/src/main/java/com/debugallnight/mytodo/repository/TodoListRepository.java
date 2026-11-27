package com.debugallnight.mytodo.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.debugallnight.mytodo.model.TodoList;

public interface TodoListRepository extends JpaRepository<TodoList, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
