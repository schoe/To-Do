package com.debugallnight.mytodo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.debugallnight.mytodo.model.Subtask;

public interface SubtaskRepository extends JpaRepository<Subtask, Long> {

    Optional<Subtask> findByIdAndTodoId(Long id, Long todoId);
}
