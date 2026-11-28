package com.debugallnight.mytodo.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.debugallnight.mytodo.mapper.TodoListMapperImpl;
import com.debugallnight.mytodo.model.TodoList;
import com.debugallnight.mytodo.model.TodoListWithCounts;
import com.debugallnight.mytodo.exception.DuplicateResourceException;
import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.service.TodoListService;

@WebMvcTest(TodoListController.class)
@Import(TodoListMapperImpl.class)
class TodoListControllerTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private TodoListService listService;

    @Test
    void listReturnsCounts() throws Exception {
        when(listService.findAll()).thenReturn(List.of(new TodoListWithCounts(list(1L, "Work"), 15, 4)));

        mvc.perform(get("/api/lists"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Work"))
                .andExpect(jsonPath("$[0].color").value("#F8DDF7"))
                .andExpect(jsonPath("$[0].taskCount").value(15))
                .andExpect(jsonPath("$[0].completedCount").value(4));
    }

    @Test
    void createReturns201() throws Exception {
        when(listService.create(any(TodoList.class)))
                .thenReturn(new TodoListWithCounts(list(2L, "Grocery"), 0, 0));

        mvc.perform(post("/api/lists").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Grocery","color":"#F8DDF7"}
                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/lists/2"))
                .andExpect(jsonPath("$.id").value(2));
    }

    @Test
    void createAcceptsPaletteToken() throws Exception {
        when(listService.create(any(TodoList.class)))
                .thenReturn(new TodoListWithCounts(list(2L, "Grocery"), 0, 0));

        mvc.perform(post("/api/lists").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Grocery","color":"light-blue"}
                """))
                .andExpect(status().isCreated());
    }

    @Test
    void createValidatesNameAndColor() throws Exception {
        mvc.perform(post("/api/lists").contentType(MediaType.APPLICATION_JSON).content(
                "{\"name\":\"" + "x".repeat(51) + "\",\"color\":\"not a color!\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors", hasSize(2)));
    }

    @Test
    void createDuplicateNameReturns409() throws Exception {
        when(listService.create(any(TodoList.class)))
                .thenThrow(new DuplicateResourceException("A list named 'Work' already exists"));

        mvc.perform(post("/api/lists").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Work","color":"#F8DDF7"}
                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("A list named 'Work' already exists"));
    }

    @Test
    void updateReturnsList() throws Exception {
        when(listService.update(eq(1L), any(TodoList.class)))
                .thenReturn(new TodoListWithCounts(list(1L, "Office"), 3, 1));

        mvc.perform(put("/api/lists/1").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Office","color":"#FFF"}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Office"))
                .andExpect(jsonPath("$.taskCount").value(3));
    }

    @Test
    void updateUnknownReturns404() throws Exception {
        when(listService.update(eq(9L), any(TodoList.class))).thenThrow(new ResourceNotFoundException("List", 9L));

        mvc.perform(put("/api/lists/9").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Office","color":"#FFF"}
                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/lists/1")).andExpect(status().isNoContent());

        verify(listService).delete(1L);
    }

    @Test
    void deleteUnknownReturns404() throws Exception {
        doThrow(new ResourceNotFoundException("List", 9L)).when(listService).delete(9L);

        mvc.perform(delete("/api/lists/9")).andExpect(status().isNotFound());
    }

    private static TodoList list(Long id, String name) {
        TodoList list = new TodoList();
        list.setId(id);
        list.setName(name);
        list.setColor("#F8DDF7");
        return list;
    }
}
