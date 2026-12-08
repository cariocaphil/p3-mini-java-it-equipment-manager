package com.equipit.exception;

import com.equipit.controller.EquipmentController;
import com.equipit.service.EquipmentService;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class EquipmentExceptionHandlerTest {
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
    void borrow_whenEquipmentNotFound_returns404ProblemDetail() throws Exception {
        when(service.borrowEquipment(99L, "Ada", "Lovelace"))
                .thenThrow(new EquipmentNotFoundException(99L));

        mockMvc.perform(put("/api/equipment/99/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BORROW_BODY))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Equipment 99 not found"));
    }

    @Test
    void borrow_whenAlreadyBorrowed_returns409ProblemDetail() throws Exception {
        when(service.borrowEquipment(1L, "Ada", "Lovelace"))
                .thenThrow(new EquipmentStateException("Equipment 1 is already borrowed"));

        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BORROW_BODY))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail").value("Equipment 1 is already borrowed"));
    }

    @Test
    void returnEquipment_whenEquipmentNotFound_returns404ProblemDetail() throws Exception {
        when(service.returnEquipment(99L)).thenThrow(new EquipmentNotFoundException(99L));

        mockMvc.perform(put("/api/equipment/99/return"))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Equipment 99 not found"));
    }

    @Test
    void returnEquipment_whenNotBorrowed_returns409ProblemDetail() throws Exception {
        when(service.returnEquipment(1L))
                .thenThrow(new EquipmentStateException("Equipment 1 is not borrowed"));

        mockMvc.perform(put("/api/equipment/1/return"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail").value("Equipment 1 is not borrowed"));
    }

    @Test
    void borrow_whenFirstNameBlank_returns400ProblemDetail() throws Exception {
        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"\",\"lastName\":\"Lovelace\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Request validation failed"))
                .andExpect(jsonPath("$.errors[0].field").value("firstName"));

        verify(service, never()).borrowEquipment(anyLong(), anyString(), anyString());
    }

    @Test
    void borrow_whenLastNameMissing_returns400ProblemDetail() throws Exception {
        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Ada\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Request validation failed"))
                .andExpect(jsonPath("$.errors[0].field").value("lastName"));

        verify(service, never()).borrowEquipment(anyLong(), anyString(), anyString());
    }

    @Test
    void borrow_whenFirstNameMissing_returns400ProblemDetail() throws Exception {
        expectValidationError("{\"lastName\":\"Lovelace\"}", "firstName");
    }

    @Test
    void borrow_whenFirstNameWhitespaceOnly_returns400ProblemDetail() throws Exception {
        expectValidationError("{\"firstName\":\"   \",\"lastName\":\"Lovelace\"}", "firstName");
    }

    @Test
    void borrow_whenLastNameEmpty_returns400ProblemDetail() throws Exception {
        expectValidationError("{\"firstName\":\"Ada\",\"lastName\":\"\"}", "lastName");
    }

    @Test
    void borrow_whenLastNameWhitespaceOnly_returns400ProblemDetail() throws Exception {
        expectValidationError("{\"firstName\":\"Ada\",\"lastName\":\"   \"}", "lastName");
    }

    @Test
    void borrow_whenBodyMissing_returns400() throws Exception {
        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());

        verify(service, never()).borrowEquipment(anyLong(), anyString(), anyString());
    }

    @Test
    void borrow_whenBodyMalformed_returns400() throws Exception {
        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":"))
                .andExpect(status().isBadRequest());

        verify(service, never()).borrowEquipment(anyLong(), anyString(), anyString());
    }

    private void expectValidationError(String body, String field) throws Exception {
        mockMvc.perform(put("/api/equipment/1/borrow")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Request validation failed"))
                .andExpect(jsonPath("$.errors.length()").value(1))
                .andExpect(jsonPath("$.errors[0].field").value(field));

        verify(service, never()).borrowEquipment(anyLong(), anyString(), anyString());
    }
}
