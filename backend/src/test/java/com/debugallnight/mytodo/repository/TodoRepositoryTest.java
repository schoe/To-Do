package com.debugallnight.mytodo.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.data.jpa.domain.Specification;

import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.model.TodoFilter;
import com.debugallnight.mytodo.model.TodoList;

/**
 * Runs against the local PostgreSQL database (see application.properties). Every test runs in a
 * transaction that is rolled back, so no data is left behind.
 *
 * Uses a fixed "today" far in the future so existing rows in the dev database cannot match.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class TodoRepositoryTest {

    private static final LocalDate TODAY = LocalDate.of(2099, 6, 15);
    private static final LocalTime NOW = LocalTime.of(12, 0);

    @Autowired
    private TodoRepository todoRepository;
    @Autowired
    private TestEntityManager em;

    private TodoList list;

    @BeforeEach
    void setUp() {
        list = new TodoList();
        list.setName("RepoTest-" + System.nanoTime());
        list.setColor("#F8DDF7");
        em.persist(list);

        persist("yesterday", TODAY.minusDays(1), null, false);
        persist("today-time-passed", TODAY, LocalTime.of(9, 0), false);
        persist("today-later", TODAY, LocalTime.of(23, 59), false);
        persist("today-no-time", TODAY, null, false);
        persist("tomorrow", TODAY.plusDays(1), LocalTime.of(8, 0), false);
        persist("completed-yesterday", TODAY.minusDays(1), null, true);
        em.flush();
        em.clear();
    }

    @Test
    void overdueIncludesPastDatesAndPassedTimesToday() {
        assertThat(titles(TodoFilter.OVERDUE)).containsExactlyInAnyOrder("yesterday", "today-time-passed");
    }

    @Test
    void todayExcludesOverdueAndCompleted() {
        assertThat(titles(TodoFilter.TODAY)).containsExactlyInAnyOrder("today-later", "today-no-time");
    }

    @Test
    void scheduledIsFutureDatesOnly() {
        assertThat(titles(TodoFilter.SCHEDULED)).containsExactly("tomorrow");
    }

    @Test
    void completedIsEveryCompletedTask() {
        assertThat(titles(TodoFilter.COMPLETED)).containsExactly("completed-yesterday");
    }

    @Test
    void allIsEveryOpenTaskIncludingNoDate() {
        persist("no-date", null, null, false);
        em.flush();

        assertThat(titles(TodoFilter.ALL)).containsExactlyInAnyOrder(
                "yesterday", "today-time-passed", "today-later", "today-no-time", "tomorrow", "no-date");
    }

    @Test
    void countsMatchFilteredLists() {
        for (TodoFilter filter : TodoFilter.values()) {
            Specification<Todo> spec = scoped(filter);
            assertThat(todoRepository.count(spec)).as(filter.name())
                    .isEqualTo(todoRepository.findAll(spec).size());
        }
    }

    @Test
    void timesRoundTripUnchanged() {
        Todo saved = persist("round-trip", TODAY, LocalTime.of(23, 59), false);
        em.flush();
        em.clear();

        Todo loaded = todoRepository.findById(saved.getId()).orElseThrow();
        assertThat(loaded.getDueDate()).isEqualTo(TODAY);
        assertThat(loaded.getDueTime()).isEqualTo(LocalTime.of(23, 59));
    }

    @Test
    void countTasksPerListCountsCompleted() {
        ListTaskCounts counts = todoRepository.countTasksPerList().stream()
                .filter(c -> c.getListId().equals(list.getId()))
                .findFirst().orElseThrow();

        assertThat(counts.getTaskCount()).isEqualTo(6);
        assertThat(counts.getCompletedCount()).isEqualTo(1);
    }

    @Test
    void detachFromListKeepsTasks() {
        int detached = todoRepository.detachFromList(list.getId());

        assertThat(detached).isEqualTo(6);
        assertThat(todoRepository.countByListId(list.getId())).isZero();
    }

    @Test
    void deletingTaskDeletesSubtasks() {
        Todo todo = persist("with-subtasks", TODAY, null, false);
        Subtask subtask = new Subtask();
        subtask.setTitle("bag");
        todo.addSubtask(subtask);
        em.flush();
        Long subtaskId = subtask.getId();
        em.clear();

        todoRepository.delete(todoRepository.findById(todo.getId()).orElseThrow());
        em.flush();

        assertThat(em.find(Subtask.class, subtaskId)).isNull();
    }

    @Test
    void findWithDetailsLoadsListAndSubtasks() {
        Todo todo = persist("details", TODAY, null, false);
        Subtask subtask = new Subtask();
        subtask.setTitle("bag");
        todo.addSubtask(subtask);
        em.flush();
        em.clear();

        Todo loaded = todoRepository.findWithDetailsById(todo.getId()).orElseThrow();
        em.clear(); // detach: lazy loading would now fail

        assertThat(loaded.getList().getName()).isEqualTo(list.getName());
        assertThat(loaded.getSubtasks()).extracting(Subtask::getTitle).containsExactly("bag");
    }

    /** Restrict to this test's list so rows already in the dev database don't interfere. */
    private Specification<Todo> scoped(TodoFilter filter) {
        return TodoSpecifications.forFilter(filter, TODAY, NOW).and(TodoSpecifications.inList(list.getId()));
    }

    private List<String> titles(TodoFilter filter) {
        return todoRepository.findAll(scoped(filter)).stream().map(Todo::getTitle).toList();
    }

    private Todo persist(String title, LocalDate dueDate, LocalTime dueTime, boolean completed) {
        Todo todo = new Todo();
        todo.setTitle(title);
        todo.setDueDate(dueDate);
        todo.setDueTime(dueTime);
        todo.setCompleted(completed);
        todo.setList(list);
        return em.persist(todo);
    }
}
