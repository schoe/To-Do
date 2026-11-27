package com.debugallnight.mytodo.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import lombok.extern.slf4j.Slf4j;

/**
 * Provides the application {@link Clock}. "Today" and "Overdue" are computed in the
 * configured app time zone ({@code app.time-zone}), not the database default.
 * If no zone is configured, the server's default zone is used.
 */
@Slf4j
@Configuration
public class TimeConfig {

    @Bean
    public Clock clock(@Value("${app.time-zone:}") String timeZone) {
        ZoneId zone = timeZone == null || timeZone.isBlank() ? ZoneId.systemDefault() : ZoneId.of(timeZone.trim());
        log.info("Using time zone {} for 'today' and 'overdue'", zone);
        return Clock.system(zone);
    }
}
