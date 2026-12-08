package com.equipit.controller;

import com.equipit.dto.BorrowRequest;
import com.equipit.model.Equipment;
import com.equipit.service.EquipmentService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/equipment")
@Tag(name = "Equipment", description = "List, borrow and return IT equipment")
public class EquipmentController {
    private static final String PROBLEM_JSON = "application/problem+json";

    private final EquipmentService service;

    public EquipmentController(EquipmentService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "List all equipment")
    public List<Equipment> findAll() {
        return service.findAll();
    }

    @PutMapping("/{id}/borrow")
    @Operation(summary = "Borrow available equipment")
    @ApiResponse(responseCode = "200", description = "Equipment borrowed")
    @ApiResponse(responseCode = "400",
            description = "Validation failed: ProblemDetail with an `errors` list of field and message. "
                    + "A missing or malformed JSON body also returns 400, as Spring Boot's default error body.",
            content = @Content(mediaType = PROBLEM_JSON, schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Equipment not found",
            content = @Content(mediaType = PROBLEM_JSON, schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Equipment is already borrowed",
            content = @Content(mediaType = PROBLEM_JSON, schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Equipment> borrow(@PathVariable Long id, @Valid @RequestBody BorrowRequest request) {
        return ResponseEntity.ok(service.borrowEquipment(id, request.firstName(), request.lastName()));
    }

    @PutMapping("/{id}/return")
    @Operation(summary = "Return borrowed equipment")
    @ApiResponse(responseCode = "200", description = "Equipment returned")
    @ApiResponse(responseCode = "404", description = "Equipment not found",
            content = @Content(mediaType = PROBLEM_JSON, schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "409", description = "Equipment is not borrowed",
            content = @Content(mediaType = PROBLEM_JSON, schema = @Schema(implementation = ProblemDetail.class)))
    public ResponseEntity<Equipment> returnEquipment(@PathVariable Long id) {
        return ResponseEntity.ok(service.returnEquipment(id));
    }
}