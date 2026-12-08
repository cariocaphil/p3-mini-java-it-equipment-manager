package com.equipit;

import com.equipit.config.DemoDataInitializer;
import com.equipit.model.Equipment;
import com.equipit.repository.EquipmentRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Path;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

/**
 * Full-stack tests: real controller, service, repository and SQLite database.
 * Each run uses its own temporary database and never touches data/equipit.db.
 * Tests are deliberately not @Transactional, so every request commits through the
 * service's own transaction and the persisted state is re-read afterwards.
 */
@SpringBootTest
@DirtiesContext
class EquipmentApiIntegrationTest {
    private static final String BORROW_BODY = "{\"firstName\":\"Ada\",\"lastName\":\"Lovelace\"}";
    private static final LocalDate EARLIER = LocalDate.of(2026, 1, 15);

    @TempDir
    static Path tempDir;

    @DynamicPropertySource
    static void isolatedDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url",
                () -> "jdbc:sqlite:" + tempDir.resolve("integration-test.db"));
        registry.add("equipit.demo-data.enabled", () -> "false");
    }

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private EquipmentRepository repository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
        repository.deleteAll();
    }

    private Equipment saveAvailable(String name) {
        return repository.save(new Equipment(name, "Computer"));
    }

    private Equipment saveBorrowed(String name) {
        Equipment equipment = new Equipment(name, "Computer");
        equipment.borrow("Grace", "Hopper", EARLIER);
        return repository.save(equipment);
    }

    private Equipment reload(Equipment equipment) {
        return repository.findById(equipment.getId()).orElseThrow();
    }

    private static long unknownId() {
        return 999_999L;
    }

    @Test
    void list_returns200WithPersistedEquipment() throws Exception {
        saveAvailable("Laptop");
        saveBorrowed("Monitor");

        mockMvc.perform(get("/api/equipment"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.name == 'Laptop')].available").value(true))
                .andExpect(jsonPath("$[?(@.name == 'Monitor')].available").value(false))
                .andExpect(jsonPath("$[?(@.name == 'Monitor')].borrowerFirstName").value("Grace"));
    }

    @Test
    void list_onEmptyDatabase_returns200WithEmptyArray() throws Exception {
        mockMvc.perform(get("/api/equipment"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void borrow_availableEquipment_returns200AndPersistsBorrower() throws Exception {
        Equipment laptop = saveAvailable("Laptop");

        mockMvc.perform(put("/api/equipment/{id}/borrow", laptop.getId())
                        .contentType(MediaType.APPLICATION_JSON).content(BORROW_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.borrowerFirstName").value("Ada"));

        Equipment persisted = reload(laptop);
        assertThat(persisted.isAvailable()).isFalse();
        assertThat(persisted.getBorrowerFirstName()).isEqualTo("Ada");
        assertThat(persisted.getBorrowerLastName()).isEqualTo("Lovelace");
        assertThat(persisted.getBorrowedAt()).isNotNull();
    }

    @Test
    void return_borrowedEquipment_returns200AndClearsBorrower() throws Exception {
        Equipment monitor = saveBorrowed("Monitor");

        mockMvc.perform(put("/api/equipment/{id}/return", monitor.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true));

        Equipment persisted = reload(monitor);
        assertThat(persisted.isAvailable()).isTrue();
        assertThat(persisted.getBorrowerFirstName()).isNull();
        assertThat(persisted.getBorrowerLastName()).isNull();
        assertThat(persisted.getBorrowedAt()).isNull();
        assertThat(persisted.getLastReturnedAt()).isNotNull();
    }

    @Test
    void borrow_alreadyBorrowedEquipment_returns409AndKeepsOriginalBorrower() throws Exception {
        Equipment monitor = saveBorrowed("Monitor");

        mockMvc.perform(put("/api/equipment/{id}/borrow", monitor.getId())
                        .contentType(MediaType.APPLICATION_JSON).content(BORROW_BODY))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        Equipment persisted = reload(monitor);
        assertThat(persisted.isAvailable()).isFalse();
        assertThat(persisted.getBorrowerFirstName()).isEqualTo("Grace");
        assertThat(persisted.getBorrowerLastName()).isEqualTo("Hopper");
        assertThat(persisted.getBorrowedAt()).isEqualTo(EARLIER);
    }

    @Test
    void return_availableEquipment_returns409AndLeavesStateUnchanged() throws Exception {
        Equipment laptop = saveAvailable("Laptop");

        mockMvc.perform(put("/api/equipment/{id}/return", laptop.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        Equipment persisted = reload(laptop);
        assertThat(persisted.isAvailable()).isTrue();
        assertThat(persisted.getLastReturnedAt()).isNull();
    }

    @Test
    void borrow_withBlankBorrower_returns400AndLeavesStateUnchanged() throws Exception {
        Equipment laptop = saveAvailable("Laptop");

        mockMvc.perform(put("/api/equipment/{id}/borrow", laptop.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"  \",\"lastName\":\"Lovelace\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("firstName"));

        Equipment persisted = reload(laptop);
        assertThat(persisted.isAvailable()).isTrue();
        assertThat(persisted.getBorrowerFirstName()).isNull();
    }

    @Test
    void borrow_unknownEquipment_returns404() throws Exception {
        mockMvc.perform(put("/api/equipment/{id}/borrow", unknownId())
                        .contentType(MediaType.APPLICATION_JSON).content(BORROW_BODY))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        assertThat(repository.count()).isZero();
    }

    @Test
    void return_unknownEquipment_returns404() throws Exception {
        mockMvc.perform(put("/api/equipment/{id}/return", unknownId()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        assertThat(repository.count()).isZero();
    }

    @Test
    void demoData_onEmptyDatabase_seedsAvailableAndBorrowedEquipment() {
        Clock clock = Clock.fixed(EARLIER.atStartOfDay().toInstant(ZoneOffset.UTC), ZoneOffset.UTC);

        new DemoDataInitializer(repository, clock).run(null);

        List<Equipment> all = repository.findAll();
        assertThat(all).hasSize(6);
        assertThat(all).anyMatch(Equipment::isAvailable);
        assertThat(all).filteredOn(e -> !e.isAvailable())
                .isNotEmpty()
                .allSatisfy(e -> {
                    assertThat(e.getBorrowerFirstName()).isNotBlank();
                    assertThat(e.getBorrowerLastName()).isNotBlank();
                    assertThat(e.getBorrowedAt()).isEqualTo(EARLIER);
                });
    }

    @Test
    void demoData_onNonEmptyDatabase_addsNothing() {
        Equipment existing = saveAvailable("Existing laptop");

        new DemoDataInitializer(repository, Clock.systemUTC()).run(null);

        assertThat(repository.findAll()).singleElement()
                .satisfies(e -> assertThat(e.getId()).isEqualTo(existing.getId()));
    }
}
