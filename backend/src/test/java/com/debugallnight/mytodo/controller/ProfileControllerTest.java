package com.debugallnight.mytodo.controller;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.debugallnight.mytodo.mapper.ProfileMapperImpl;
import com.debugallnight.mytodo.model.UserProfile;
import com.debugallnight.mytodo.service.ProfileService;

@WebMvcTest(ProfileController.class)
@Import(ProfileMapperImpl.class)
class ProfileControllerTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ProfileService profileService;

    @Test
    void getReturnsNullNameWhenNotSet() throws Exception {
        when(profileService.get()).thenReturn(new UserProfile());

        mvc.perform(get("/api/profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", nullValue()));
    }

    @Test
    void putSavesTheName() throws Exception {
        UserProfile saved = new UserProfile();
        saved.setName("Jack");
        when(profileService.save(any())).thenReturn(saved);

        mvc.perform(put("/api/profile").contentType(MediaType.APPLICATION_JSON).content("{\"name\": \"Jack\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Jack"));

        verify(profileService).save(argThat(p -> "Jack".equals(p.getName()) && p.getId() == null));
    }

    @Test
    void putRejectsBlankName() throws Exception {
        mvc.perform(put("/api/profile").contentType(MediaType.APPLICATION_JSON).content("{\"name\": \"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("name")));

        verify(profileService, never()).save(any());
    }

    @Test
    void putRejectsTooLongName() throws Exception {
        String name = "x".repeat(51);
        mvc.perform(put("/api/profile").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"" + name + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("name")));

        verify(profileService, never()).save(any());
    }
}
