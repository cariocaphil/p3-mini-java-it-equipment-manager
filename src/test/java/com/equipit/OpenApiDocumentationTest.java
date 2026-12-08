package com.equipit;

import static org.hamcrest.Matchers.hasItems;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/**
 * Smoke test: the full application context starts with springdoc on Spring Boot 4,
 * and the generated OpenAPI document describes the equipment API contract.
 */
@SpringBootTest
@DirtiesContext
class OpenApiDocumentationTest {

    @TempDir
    static Path tempDir;

    @DynamicPropertySource
    static void isolatedDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url",
                () -> "jdbc:sqlite:" + tempDir.resolve("openapi-test.db"));
        registry.add("equipit.demo-data.enabled", () -> "false");
    }

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
    }

    @Test
    void apiDocs_describeTheThreeEquipmentEndpoints() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/equipment'].get").exists())
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put").exists())
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/return'].put").exists())
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.parameters[0].name").value("id"))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.parameters[0].in").value("path"))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/return'].put.parameters[0].name").value("id"))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/return'].put.parameters[0].in").value("path"))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.requestBody.content['application/json'].schema['$ref']")
                        .value("#/components/schemas/BorrowRequest"))
                .andExpect(jsonPath("$.components.schemas.BorrowRequest.required", hasItems("firstName", "lastName")));
    }

    @Test
    void apiDocs_documentErrorResponsesAsProblemDetail() throws Exception {
        String problem = "content['application/problem+json'].schema['$ref']";
        String problemRef = "#/components/schemas/ProblemDetail";
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.responses['200']").exists())
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.responses['400']." + problem).value(problemRef))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.responses['404']." + problem).value(problemRef))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/borrow'].put.responses['409']." + problem).value(problemRef))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/return'].put.responses['200']").exists())
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/return'].put.responses['404']." + problem).value(problemRef))
                .andExpect(jsonPath("$.paths['/api/equipment/{id}/return'].put.responses['409']." + problem).value(problemRef));
    }

    @Test
    void swaggerUi_isServed() throws Exception {
        mockMvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isOk());
    }

    @Test
    void configuredSwaggerUiPath_redirectsToIndex() throws Exception {
        mockMvc.perform(get("/swagger-ui.html"))
                .andExpect(status().isFound())
                .andExpect(redirectedUrl("/swagger-ui/index.html"));
    }
}
