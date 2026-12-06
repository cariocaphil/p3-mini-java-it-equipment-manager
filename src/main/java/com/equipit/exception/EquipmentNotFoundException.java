package com.equipit.exception;

public class EquipmentNotFoundException extends RuntimeException {
    public EquipmentNotFoundException(Long id) {
        super("Equipment %d not found".formatted(id));
    }
}
