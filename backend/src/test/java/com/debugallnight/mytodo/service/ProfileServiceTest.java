package com.debugallnight.mytodo.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import com.debugallnight.mytodo.mapper.ProfileMapper;
import com.debugallnight.mytodo.mapper.ProfileMapperImpl;
import com.debugallnight.mytodo.model.UserProfile;
import com.debugallnight.mytodo.repository.UserProfileRepository;

@ExtendWith(MockitoExtension.class)
class ProfileServiceTest {

    @Mock
    private UserProfileRepository profileRepository;
    @Spy
    private ProfileMapper profileMapper = new ProfileMapperImpl();
    @InjectMocks
    private ProfileService profileService;

    @Test
    void getReturnsEmptyProfileWhenNoneSaved() {
        when(profileRepository.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());

        UserProfile profile = profileService.get();

        assertThat(profile.getId()).isNull();
        assertThat(profile.getName()).isNull();
    }

    @Test
    void saveCreatesTheProfileTheFirstTimeAndTrimsTheName() {
        when(profileRepository.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());
        when(profileRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        UserProfile saved = profileService.save(profile("  Jack  "));

        assertThat(saved.getName()).isEqualTo("Jack");
        verify(profileRepository).saveAndFlush(saved);
    }

    @Test
    void saveUpdatesTheExistingRow() {
        UserProfile existing = profile("Jack");
        existing.setId(1L);
        when(profileRepository.findFirstByOrderByIdAsc()).thenReturn(Optional.of(existing));
        when(profileRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        profileService.save(profile("Jill"));

        ArgumentCaptor<UserProfile> captor = ArgumentCaptor.forClass(UserProfile.class);
        verify(profileRepository).saveAndFlush(captor.capture());
        assertThat(captor.getValue()).isSameAs(existing);
        assertThat(captor.getValue().getId()).isEqualTo(1L);
        assertThat(captor.getValue().getName()).isEqualTo("Jill");
    }

    private static UserProfile profile(String name) {
        UserProfile profile = new UserProfile();
        profile.setName(name);
        return profile;
    }
}
