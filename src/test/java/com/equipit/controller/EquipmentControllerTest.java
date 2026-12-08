package com.equipit.controller;

import com.equipit.exception.EquipmentExceptionHandler;
import com.equipit.model.Equipment;
import com.equipit.service.EquipmentService;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

@ExtendWith(MockitoExtension.class)
class EquipmentControllerTest {
    private static final String BORROW_BODY = "{\"firstName\":\"Ada\",\"lastName\":\"Lovelace\"}";

    @Mock
    private EquipmentService service;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new EquipmentController(service))
                .setControllerAdvice(new EquipmentExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    void findAll_returns200WithEquipmentList() throws Exception {
        Equipment laptop = new Equipment("Laptop", "Computer");
        Equipment headset = new Equipment("Headset", "Audio");
        headset.borrow("Ada", "Lovelace", LocalDate.of(2026, 11, 26));
        when(service.findAll()).thenReturn(List.of(laptop, headset));

        mockMvc.perform(get("/api/equipment"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Laptop"))
                .andExpect(jsonPath("$[0].category").value("Computer"))
                .andExpect(jsonPath("$[0].available").value(true))
                .andExpect(jsonPath("$[1].name").value("Headset"))
                .andExpect(jsonPath("$[1].available").value(false))
                .andExpect(jsonPath("$[1].borrowerFirstName").value("Ada"));
    }

    @Test
    void borrow_whenSuccessful_returns200WithBorrowedEquipment() throws Exception {
        Equipment equipment = new Equipment("Laptop", "Computer");
        equipment.borrow("Ada", "Lovelace", LocalDate.of(2026, 11, 26));
        when(service.borrowEquipment(1L, "Ada", "Lovelace")).thenReturn(equipment);

        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BORROW_BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Laptop"))
                .andExpect(jsonPath("$.available").value(false))
                .andExpect(jsonPath("$.borrowerFirstName").value("Ada"))
                .andExpect(jsonPath("$.borrowerLastName").value("Lovelace"))
                .andExpect(jsonPath("$.borrowedAt").value("2026-11-26"));
    }

    @Test
    void returnEquipment_whenSuccessful_returns200WithReturnedEquipment() throws Exception {
        Equipment equipment = new Equipment("Laptop", "Computer");
        equipment.borrow("Ada", "Lovelace", LocalDate.of(2026, 11, 1));
        equipment.giveBack(LocalDate.of(2026, 11, 26));
        when(service.returnEquipment(1L)).thenReturn(equipment);

        mockMvc.perform(put("/api/equipment/1/return"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Laptop"))
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.borrowerFirstName").isEmpty())
                .andExpect(jsonPath("$.borrowerLastName").isEmpty())
                .andExpect(jsonPath("$.borrowedAt").isEmpty())
                .andExpect(jsonPath("$.lastReturnedAt").value("2026-11-26"));
    }
}
