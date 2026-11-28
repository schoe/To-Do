package com.debugallnight.mytodo.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.debugallnight.mytodo.mapper.ProfileMapper;
import com.debugallnight.mytodo.model.UserProfile;
import com.debugallnight.mytodo.repository.UserProfileRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProfileService {

    private final UserProfileRepository profileRepository;
    private final ProfileMapper profileMapper;

    /** The saved profile, or an empty (unsaved) one whose name is null if none has been saved yet. */
    public UserProfile get() {
        return profileRepository.findFirstByOrderByIdAsc().orElseGet(UserProfile::new);
    }

    /** Creates the profile on first save, then updates the same row. The name is trimmed. */
    @Transactional
    public UserProfile save(UserProfile changes) {
        changes.setName(changes.getName().strip());
        UserProfile profile = profileRepository.findFirstByOrderByIdAsc().orElseGet(UserProfile::new);
        profileMapper.copyEditableFields(changes, profile);
        UserProfile saved = profileRepository.saveAndFlush(profile);
        log.info("Saved profile name");
        return saved;
    }
}
