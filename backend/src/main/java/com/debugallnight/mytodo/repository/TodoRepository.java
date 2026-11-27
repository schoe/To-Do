package com.debugallnight.mytodo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.debugallnight.mytodo.model.Todo;

public interface TodoRepository extends JpaRepository<Todo, Long>, JpaSpecificationExecutor<Todo> {

    /** Loads the list and sub-tasks together to avoid N+1 queries. */
    @Override
    @EntityGraph(attributePaths = { "list", "subtasks" })
    List<Todo> findAll(Specification<Todo> spec, Sort sort);

    @EntityGraph(attributePaths = { "list", "subtasks" })
    Optional<Todo> findWithDetailsById(Long id);

    @Query("""
            select t.list.id as listId,
                   count(t) as taskCount,
                   sum(case when t.completed = true then 1L else 0L end) as completedCount
            from Todo t
            where t.list is not null
            group by t.list.id
            """)
    List<ListTaskCounts> countTasksPerList();

    long countByListId(Long listId);

    long countByListIdAndCompletedTrue(Long listId);

    /** Makes the tasks of a list list-less (used before deleting the list). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update Todo t set t.list = null where t.list.id = :listId")
    int detachFromList(Long listId);
}
