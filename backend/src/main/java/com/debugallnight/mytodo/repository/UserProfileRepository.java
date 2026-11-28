package com.debugallnight.mytodo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.debugallnight.mytodo.model.UserProfile;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    /** The single profile row, if a name has been saved. */
    Optional<UserProfile> findFirstByOrderByIdAsc();
}
