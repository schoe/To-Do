package com.debugallnight.mytodo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.debugallnight.mytodo.repository.UserProfileRepository;
import com.jayway.jsonpath.JsonPath;

/**
 * End-to-end acceptance tests for SPEC.md sections 6 and 10. Each test calls the real HTTP API through every
 * layer (controller, service, repository) down to the local PostgreSQL database.
 *
 * <ul>
 * <li>Every test runs in a transaction that is rolled back, so nothing is left in the database.</li>
 * <li>The clock is fixed in 2099, so the user's real tasks are never "today" or "scheduled".</li>
 * <li>Counts are compared before and after, because the database also holds the user's real tasks.</li>
 * </ul>
 */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ApiAcceptanceTest {

    private static final ZoneId ZONE = ZoneOffset.UTC;
    private static final LocalDate TODAY = LocalDate.of(2099, 6, 15);
    private static final LocalTime NOON = LocalTime.NOON;

    @Autowired
    private MockMvc mvc;
    @Autowired
    private MovableClock clock;
    @Autowired
    private UserProfileRepository profileRepository;

    @TestConfiguration
    static class ClockConfig {
        @Bean
        @Primary
        MovableClock testClock() {
            return new MovableClock(TODAY.atTime(NOON).atZone(ZONE).toInstant(), ZONE);
        }
    }

    @BeforeEach
    void resetClock() {
        clock.set(TODAY.atTime(NOON).atZone(ZONE).toInstant());
    }

    // --- Validation (SPEC 10: empty title, dueTime without dueDate) ---

    @Test
    void emptyTitleIsRejectedWithFieldError() throws Exception {
        send(post("/api/todos"), "{\"title\": \"   \"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.timestamp", notNullValue()))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("title")));
    }

    @Test
    void dueTimeWithoutDueDateIsRejectedOnDueTime() throws Exception {
        send(post("/api/todos"), "{\"title\": \"UI check\", \"dueTime\": \"14:30\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("dueTime")));
    }

    @Test
    void invalidSubtaskTitleIsReportedByPath() throws Exception {
        send(post("/api/todos"), "{\"title\": \"UI check\", \"subtasks\": [{\"title\": \"\"}]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("subtasks[0].title")));
    }

    // --- Derived categories (SPEC 5 rules, SPEC 10) ---

    @Test
    void categoriesFollowTheDateRules() throws Exception {
        Map<String, Integer> before = summary();

        long yesterday = createTodo("UI check yesterday", TODAY.minusDays(1), null, null);
        long passedToday = createTodo("UI check passed", TODAY, LocalTime.of(9, 0), null);
        long laterToday = createTodo("UI check later", TODAY, LocalTime.of(23, 59), null);
        long noTimeToday = createTodo("UI check no time", TODAY, null, null);
        long tomorrow = createTodo("UI check tomorrow", TODAY.plusDays(1), null, null);
        long undated = createTodo("UI check undated", null, null, null);

        Map<String, Integer> after = summary();
        assertThat(after.get("overdue") - before.get("overdue")).isEqualTo(2);
        assertThat(after.get("today") - before.get("today")).isEqualTo(2);
        assertThat(after.get("scheduled") - before.get("scheduled")).isEqualTo(1);
        assertThat(after.get("all") - before.get("all")).isEqualTo(6);

        assertThat(ids("overdue")).contains(yesterday, passedToday).doesNotContain(laterToday, noTimeToday);
        assertThat(ids("today")).contains(laterToday, noTimeToday).doesNotContain(yesterday, passedToday);
        assertThat(ids("scheduled")).contains(tomorrow).doesNotContain(noTimeToday, undated);
        assertThat(ids("all")).contains(yesterday, passedToday, laterToday, noTimeToday, tomorrow, undated);
    }

    @Test
    void todayBecomesOverdueOnceItsTimePasses() throws Exception {
        long id = createTodo("UI check 13:00", TODAY, LocalTime.of(13, 0), null);
        assertThat(ids("today")).contains(id);

        clock.advance(Duration.ofHours(2));

        assertThat(ids("today")).doesNotContain(id);
        assertThat(ids("overdue")).contains(id);
    }

    @Test
    void summaryCountsMatchTheFilteredLists() throws Exception {
        createTodo("UI check yesterday", TODAY.minusDays(1), null, null);
        createTodo("UI check today", TODAY, null, null);
        createTodo("UI check tomorrow", TODAY.plusDays(1), null, null);
        complete(createTodo("UI check done", TODAY, null, null), true);

        Map<String, Integer> summary = summary();
        for (String filter : List.of("today", "scheduled", "overdue", "all", "completed")) {
            assertThat(ids(filter)).as(filter).hasSize(summary.get(filter));
        }
    }

    @Test
    void filterIsCaseInsensitiveAndUnknownValuesAreRejected() throws Exception {
        mvc.perform(get("/api/todos").param("filter", "ToDaY")).andExpect(status().isOk());
        mvc.perform(get("/api/todos").param("filter", "someday"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    // --- Completing (SPEC 10) ---

    @Test
    void completingRemovesFromOpenCountsAndSetsCompletedAt() throws Exception {
        long id = createTodo("UI check complete me", TODAY, null, null);
        Map<String, Integer> before = summary();

        complete(id, true)
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.completedAt", notNullValue()));

        Map<String, Integer> after = summary();
        assertThat(after.get("today")).isEqualTo(before.get("today") - 1);
        assertThat(after.get("all")).isEqualTo(before.get("all") - 1);
        assertThat(after.get("completed")).isEqualTo(before.get("completed") + 1);
        assertThat(ids("today")).doesNotContain(id);

        complete(id, false)
                .andExpect(jsonPath("$.completed").value(false))
                .andExpect(jsonPath("$.completedAt", nullValue()));
        assertThat(summary()).isEqualTo(before);
    }

    @Test
    void completedListIsMostRecentFirst() throws Exception {
        long first = createTodo("UI check done first", TODAY, null, null);
        long second = createTodo("UI check done second", TODAY, null, null);
        complete(first, true);
        clock.advance(Duration.ofMinutes(5));
        complete(second, true);

        List<Long> completed = ids("completed");
        assertThat(completed.subList(0, 2)).containsExactly(second, first);
    }

    @Test
    void putDoesNotChangeCompletion() throws Exception {
        long id = createTodo("UI check put", TODAY, null, null);
        complete(id, true);

        send(put("/api/todos/" + id), "{\"title\": \"UI check put renamed\", \"completed\": false}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("UI check put renamed"))
                .andExpect(jsonPath("$.completed").value(true));
    }

    // --- Lists and sub-tasks (SPEC 10: deletes) ---

    @Test
    void deletingAListKeepsItsTasks() throws Exception {
        long listId = createList("UI check list " + System.nanoTime());
        long todoId = createTodo("UI check in list", TODAY, null, listId);

        mvc.perform(get("/api/todos/" + todoId)).andExpect(jsonPath("$.listId").value(listId));
        mvc.perform(delete("/api/lists/" + listId)).andExpect(status().isNoContent());

        mvc.perform(get("/api/todos/" + todoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.listId", nullValue()));
    }

    @Test
    void deletingATaskRemovesItsSubtasks() throws Exception {
        long todoId = id(send(post("/api/todos"),
                "{\"title\": \"UI check parent\", \"subtasks\": [{\"title\": \"UI check child\"}]}")
                .andExpect(status().isCreated()));
        long subtaskId = ((Number) JsonPath.read(body(mvc.perform(get("/api/todos/" + todoId))), "$.subtasks[0].id"))
                .longValue();

        mvc.perform(delete("/api/todos/" + todoId)).andExpect(status().isNoContent());

        mvc.perform(get("/api/todos/" + todoId)).andExpect(status().isNotFound());
        send(put("/api/todos/" + todoId + "/subtasks/" + subtaskId), "{\"title\": \"x\"}")
                .andExpect(status().isNotFound());
    }

    @Test
    void listCountsIncludeCompletedTasks() throws Exception {
        String name = "UI check counts " + System.nanoTime();
        long listId = createList(name);
        createTodo("UI check a", TODAY, null, listId);
        complete(createTodo("UI check b", TODAY, null, listId), true);

        String lists = body(mvc.perform(get("/api/lists")));
        assertThat(JsonPath.<List<Integer>>read(lists, "$[?(@.id == " + listId + ")].taskCount")).containsExactly(2);
        assertThat(JsonPath.<List<Integer>>read(lists, "$[?(@.id == " + listId + ")].completedCount"))
                .containsExactly(1);
    }

    @Test
    void duplicateListNameIsRejectedIgnoringCase() throws Exception {
        String name = "UI check dup " + System.nanoTime();
        createList(name);

        send(post("/api/lists"), "{\"name\": \"" + name.toUpperCase() + "\", \"color\": \"#F8DDF7\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void subtaskOfAnotherTaskIsNotFound() throws Exception {
        long owner = id(send(post("/api/todos"),
                "{\"title\": \"UI check owner\", \"subtasks\": [{\"title\": \"UI check child\"}]}"));
        long other = createTodo("UI check other", null, null, null);
        long subtaskId = ((Number) JsonPath.read(body(mvc.perform(get("/api/todos/" + owner))), "$.subtasks[0].id"))
                .longValue();

        mvc.perform(delete("/api/todos/" + other + "/subtasks/" + subtaskId)).andExpect(status().isNotFound());
    }

    // --- Errors and docs (SPEC 6, 10) ---

    @Test
    void unknownIdsAndPathsUseTheErrorShape() throws Exception {
        mvc.perform(get("/api/todos/999999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message", notNullValue()));
        mvc.perform(get("/api/nothing-here"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
        send(post("/api/todos"), "{not json")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void everyEndpointIsInTheOpenApiDocs() throws Exception {
        Map<String, Object> paths = JsonPath.read(body(mvc.perform(get("/v3/api-docs"))), "$.paths");
        assertThat(paths.keySet()).containsExactlyInAnyOrder(
                "/api/todos", "/api/todos/{id}", "/api/todos/{id}/completed", "/api/todos/summary",
                "/api/todos/{todoId}/subtasks", "/api/todos/{todoId}/subtasks/{id}",
                "/api/lists", "/api/lists/{id}", "/api/profile");
    }

    // --- Profile (greeting name) ---

    @Test
    void profileNameIsSavedTrimmedAndKeptInOneRow() throws Exception {
        send(put("/api/profile"), "{\"name\": \"  UI check name  \"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("UI check name"));
        send(put("/api/profile"), "{\"name\": \"UI check renamed\"}").andExpect(status().isOk());

        mvc.perform(get("/api/profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("UI check renamed"))
                .andExpect(jsonPath("$.updatedAt", notNullValue()));
        assertThat(profileRepository.count()).isEqualTo(1);
    }

    @Test
    void blankProfileNameIsRejected() throws Exception {
        send(put("/api/profile"), "{\"name\": \"\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("name")));
    }

    // --- Helpers ---

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
            String json) throws Exception {
        return mvc.perform(request.contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private long createTodo(String title, LocalDate dueDate, LocalTime dueTime, Long listId) throws Exception {
        String json = "{\"title\": \"" + title + "\""
                + (dueDate == null ? "" : ", \"dueDate\": \"" + dueDate + "\"")
                + (dueTime == null ? "" : ", \"dueTime\": \"" + dueTime + "\"")
                + (listId == null ? "" : ", \"listId\": " + listId)
                + "}";
        return id(send(post("/api/todos"), json).andExpect(status().isCreated()));
    }

    private long createList(String name) throws Exception {
        return id(send(post("/api/lists"), "{\"name\": \"" + name + "\", \"color\": \"#F8DDF7\"}")
                .andExpect(status().isCreated()));
    }

    private ResultActions complete(long id, boolean completed) throws Exception {
        return send(patch("/api/todos/" + id + "/completed"), "{\"completed\": " + completed + "}")
                .andExpect(status().isOk());
    }

    private Map<String, Integer> summary() throws Exception {
        return JsonPath.read(body(mvc.perform(get("/api/todos/summary")).andExpect(status().isOk())), "$");
    }

    private List<Long> ids(String filter) throws Exception {
        List<Number> ids = JsonPath.read(
                body(mvc.perform(get("/api/todos").param("filter", filter)).andExpect(status().isOk())), "$[*].id");
        return ids.stream().map(Number::longValue).toList();
    }

    private static long id(ResultActions result) throws Exception {
        return ((Number) JsonPath.read(body(result), "$.id")).longValue();
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString();
    }

    /** A clock the tests can move forward, so "now" can pass a task's due time. */
    static final class MovableClock extends Clock {
        private Instant instant;
        private final ZoneId zone;

        MovableClock(Instant instant, ZoneId zone) {
            this.instant = instant;
            this.zone = zone;
        }

        void set(Instant instant) {
            this.instant = instant;
        }

        void advance(Duration duration) {
            instant = instant.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return zone;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return new MovableClock(instant, zone);
        }

        @Override
        public Instant instant() {
            return instant;
        }
    }
}
