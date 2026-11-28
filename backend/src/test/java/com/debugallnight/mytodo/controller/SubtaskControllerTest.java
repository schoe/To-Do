package com.debugallnight.mytodo.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.debugallnight.mytodo.mapper.SubtaskMapperImpl;
import com.debugallnight.mytodo.model.Subtask;
import com.debugallnight.mytodo.exception.ResourceNotFoundException;
import com.debugallnight.mytodo.service.SubtaskService;

@WebMvcTest(SubtaskController.class)
@Import(SubtaskMapperImpl.class)
class SubtaskControllerTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private SubtaskService subtaskService;

    @Test
    void addReturns201() throws Exception {
        when(subtaskService.add(eq(1L), any(Subtask.class))).thenReturn(subtask(5L, "bag", false));

        mvc.perform(post("/api/todos/1/subtasks").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"bag"}
                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/todos/1/subtasks/5"))
                .andExpect(jsonPath("$.id").value(5))
                .andExpect(jsonPath("$.completed").value(false));
    }

    @Test
    void addValidatesTitle() throws Exception {
        mvc.perform(post("/api/todos/1/subtasks").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":""}
                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"));
    }

    @Test
    void addToUnknownTaskReturns404() throws Exception {
        when(subtaskService.add(eq(9L), any(Subtask.class))).thenThrow(new ResourceNotFoundException("Task", 9L));

        mvc.perform(post("/api/todos/9/subtasks").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"bag"}
                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateChangesTitleAndCompleted() throws Exception {
        when(subtaskService.update(eq(1L), eq(5L), any(Subtask.class))).thenReturn(subtask(5L, "big bag", true));

        mvc.perform(put("/api/todos/1/subtasks/5").contentType(MediaType.APPLICATION_JSON).content("""
                {"title":"big bag","completed":true}
                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("big bag"))
                .andExpect(jsonPath("$.completed").value(true));

        verify(subtaskService).update(eq(1L), eq(5L),
                argThat(s -> s.getTitle().equals("big bag") && s.isCompleted()));
    }

    @Test
    void updateValidatesTitleLength() throws Exception {
        mvc.perform(put("/api/todos/1/subtasks/5").contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"" + "x".repeat(201) + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("title"));
    }

    @Test
    void deleteReturns204() throws Exception {
        mvc.perform(delete("/api/todos/1/subtasks/5")).andExpect(status().isNoContent());

        verify(subtaskService).delete(1L, 5L);
    }

    @Test
    void deleteUnknownReturns404() throws Exception {
        doThrow(new ResourceNotFoundException("Sub-task", 5L)).when(subtaskService).delete(1L, 5L);

        mvc.perform(delete("/api/todos/1/subtasks/5"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Sub-task with id 5 not found"));
    }

    private static Subtask subtask(Long id, String title, boolean completed) {
        Subtask subtask = new Subtask();
        subtask.setId(id);
        subtask.setTitle(title);
        subtask.setCompleted(completed);
        return subtask;
    }
}
