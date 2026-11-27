package com.debugallnight.mytodo.config;

import java.util.Locale;

import org.springframework.context.annotation.Configuration;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.debugallnight.mytodo.model.TodoFilter;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    /** Accepts {@code ?filter=today} as well as {@code ?filter=TODAY}. */
    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverter(String.class, TodoFilter.class,
                source -> TodoFilter.valueOf(source.trim().toUpperCase(Locale.ROOT)));
    }
}
