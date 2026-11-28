package com.debugallnight.mytodo.controller;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.debugallnight.mytodo.mapper.SubtaskMapperImpl;
import com.debugallnight.mytodo.mapper.TodoMapperImpl;
import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.model.Todo;
import com.debugallnight.mytodo.model.TodoFilter;
import com.debugallnight.mytodo.model.TodoList;
import com.debugallnight.mytodo.model.TodoSummary;
import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.service.TodoService;

@WebMvcTest(TodoController.class)
@Import({ TodoMapperImpl.class, SubtaskMapperImpl.class })
class TodoControllerTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private TodoService todoService;

    @Test
    void listPassesFilterCaseInsensitively() throws Exception {
        when(todoService.findAll(TodoFilter.TODAY, 3L, null)).thenReturn(List.of(sampleTodo()));

        mvc.perform(get("/api/todos").param("filter", "today").param("listId", "3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Shop for groceries"))
                .andExpect(jsonPath("$[0].dueDate").value("2026-11-27"))
                .andExpect(jsonPath("$[0].listId").value(3))
                .andExpect(jsonPath("$[0].listName").value("Grocery"))
                .andExpect(jsonPath("$[0].subtasks[0].title").value("rice"));
    }

    @Test
    void listAcceptsCompletedFilter() throws Exception {
        when(todoService.findAll(TodoFilter.COMPLETED, null, null)).thenReturn(List.of());

        mvc.perform(get("/api/todos").param("filter", "completed")).andExpect(status().isOk());

        verify(todoService).findAll(TodoFilter.COMPLETED, null, null);
    }

    @Test
    void listWithoutParamsPassesNulls() throws Exception {
        when(todoService.findAll(null, null, null)).thenReturn(List.of());

        mvc.perform(get("/api/todos")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void listRejectsUnknownFilter() throws Exception {
        mvc.perform(get("/api/todos").param("filter", "someday"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Invalid value 'someday' for parameter 'filter'"));
    }

    @Test
    void summaryReturnsFourCounts() throws Exception {
        when(todoService.getSummary()).thenReturn(new TodoSummary(6, 5, 14, 3, 9));

        mvc.perform(get("/api/todos/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.today").value(6))
                .andExpect(jsonPath("$.scheduled").value(5))
                .andExpect(jsonPath("$.all").value(14))
                .andExpect(jsonPath("$.overdue").value(3))
                .andExpect(jsonPath("$.completed").value(9));
    }

    @Test
    void getReturnsTask() throws Exception {
        when(todoService.getById(1L)).thenReturn(sampleTodo());

        mvc.perform(get("/api/todos/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.completed").value(false));
    }

    @Test
    void getUnknownReturns404WithErrorShape() throws Exception {
        when(todoService.getById(42L)).thenThrow(new ResourceNotFoundException("Task", 42L));

        mvc.perform(get("/api/todos/42"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("Task with id 42 not found"))
                .andExpect(jsonPath("$.fieldErrors", hasSize(0)));
    }

    @Test
    void createReturns201WithLocation() throws Exception {
        when(todoService.create(any(Todo.class), eq(3L))).thenReturn(sampleTodo());

        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"Shop for groceries","dueDate":"2026-11-27","dueTime":"14:30","listId":3,
                 "subtasks":[{"title":"rice"}]}
                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/todos/1"))
                .andExpect(jsonPath("$.id").value(1));

        verify(todoService).create(argThat(todo -> todo.getTitle().equals("Shop for groceries")
                && todo.getDueTime().equals(LocalTime.of(14, 30))
                && todo.getSubtasks().size() == 1
                && todo.getSubtasks().getFirst().getTitle().equals("rice")), eq(3L));
    }

    @Test
    void createWithBlankTitleReturns400WithFieldError() throws Exception {
        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"  "}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"));

        verify(todoService, never()).create(any(), any());
    }

    @Test
    void createWithDueTimeButNoDueDateReturns400() throws Exception {
        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"Call mom","dueTime":"10:00"}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("dueTime"));
    }

    @Test
    void createWithTooLongFieldsReturns400() throws Exception {
        String longTitle = "x".repeat(201);
        String longDescription = "y".repeat(2001);
        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content(
                "{\"title\":\"" + longTitle + "\",\"description\":\"" + longDescription + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", containsInAnyOrder("title", "description")));
    }

    @Test
    void createWithInvalidSubtaskReturns400() throws Exception {
        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"Shop","subtasks":[{"title":""}]}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("subtasks[0].title"));
    }

    @Test
    void createWithMalformedJsonReturns400() throws Exception {
        mvc.perform(post("/api/todos").contentType(MediaType.APPLICATION_JSON).content("{\"title\":"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Malformed JSON request body"));
    }

    @Test
    void updateReturnsUpdatedTask() throws Exception {
        when(todoService.update(eq(1L), any(Todo.class), isNull())).thenReturn(sampleTodo());

        mvc.perform(put("/api/todos/1").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"Shop for groceries"}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void updateValidatesBody() throws Exception {
        mvc.perform(put("/api/todos/1").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"));
    }

    @Test
    void patchCompletedSetsFlag() throws Exception {
        Todo done = sampleTodo();
        done.setCompleted(true);
        done.setCompletedAt(Instant.parse("2026-11-27T10:00:00Z"));
        when(todoService.setCompleted(1L, true)).thenReturn(done);

        mvc.perform(patch("/api/todos/1/completed").contentType(MediaType.APPLICATION_JSON).content("""
                {"completed":true}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true))
                .andExpect(jsonPath("$.completedAt").value("2026-11-27T10:00:00Z"));
    }

    @Test
    void patchCompletedRequiresValue() throws Exception {
        mvc.perform(patch("/api/todos/1/completed").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("completed"));
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/todos/1")).andExpect(status().isNoContent());

        verify(todoService).delete(1L);
    }

    @Test
    void deleteUnknownReturns404() throws Exception {
        doThrow(new ResourceNotFoundException("Task", 9L)).when(todoService).delete(9L);

        mvc.perform(delete("/api/todos/9")).andExpect(status().isNotFound());
    }

    private static Todo sampleTodo() {
        TodoList list = new TodoList();
        list.setId(3L);
        list.setName("Grocery");
        list.setColor("#F8DDF7");

        Todo todo = new Todo();
        todo.setId(1L);
        todo.setTitle("Shop for groceries");
        todo.setDueDate(LocalDate.of(2026, 11, 27));
        todo.setDueTime(LocalTime.of(14, 30));
        todo.setList(list);
        Subtask rice = new Subtask();
        rice.setId(10L);
        rice.setTitle("rice");
        todo.addSubtask(rice);
        return todo;
    }
}
