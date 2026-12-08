package com.equipit.model;

import com.equipit.exception.EquipmentStateException;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.LocalDate;

@Entity
public class Equipment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String name;
    private String category;
    private boolean available = true;
    private String borrowerFirstName;
    private String borrowerLastName;
    private LocalDate borrowedAt;
    private LocalDate lastReturnedAt;

    protected Equipment() { }

    public Equipment(String name, String category) {
        this.name = name;
        this.category = category;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public boolean isAvailable() { return available; }
    public String getBorrowerFirstName() { return borrowerFirstName; }
    public String getBorrowerLastName() { return borrowerLastName; }
    public LocalDate getBorrowedAt() { return borrowedAt; }
    public LocalDate getLastReturnedAt() { return lastReturnedAt; }

    public void borrow(String firstName, String lastName, LocalDate date) {
        ensureBorrowStateConsistent();
        if (!available) {
            throw new EquipmentStateException("Equipment %d is already borrowed".formatted(id));
        }
        this.available = false;
        this.borrowerFirstName = firstName;
        this.borrowerLastName = lastName;
        this.borrowedAt = date;
    }

    public void giveBack(LocalDate date) {
        ensureBorrowStateConsistent();
        if (available) {
            throw new EquipmentStateException("Equipment %d is not borrowed".formatted(id));
        }
        this.available = true;
        this.borrowerFirstName = null;
        this.borrowerLastName = null;
        this.borrowedAt = null;
        this.lastReturnedAt = date;
    }

    private void ensureBorrowStateConsistent() {
        boolean hasBorrower = borrowerFirstName != null || borrowerLastName != null || borrowedAt != null;
        boolean fullyBorrowed = borrowerFirstName != null && borrowerLastName != null && borrowedAt != null;
        boolean consistent = available ? !hasBorrower : fullyBorrowed;
        if (!consistent) {
            throw new EquipmentStateException(
                    "Equipment %d has inconsistent borrow state".formatted(id));
        }
    }
}
