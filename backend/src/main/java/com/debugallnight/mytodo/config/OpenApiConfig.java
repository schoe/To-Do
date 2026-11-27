package com.debugallnight.mytodo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI todoOpenApi() {
        return new OpenAPI().info(new Info()
                .title("My To-Do API")
                .description("Tasks, sub-tasks and lists for the To-Do app.")
                .version("v1"));
    }
}
