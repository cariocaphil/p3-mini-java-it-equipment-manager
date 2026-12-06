package com.equipit.model;

import com.equipit.exception.EquipmentStateException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class EquipmentTest {
    private static final LocalDate BORROW_DATE = LocalDate.of(2026, 11, 1);
    private static final LocalDate RETURN_DATE = LocalDate.of(2026, 11, 26);

    @Test
    void borrow_whenAvailable_marksAsBorrowed() {
        Equipment equipment = new Equipment("Laptop", "Computer");

        equipment.borrow("Ada", "Lovelace", BORROW_DATE);

        assertThat(equipment.isAvailable()).isFalse();
        assertThat(equipment.getBorrowerFirstName()).isEqualTo("Ada");
        assertThat(equipment.getBorrowerLastName()).isEqualTo("Lovelace");
        assertThat(equipment.getBorrowedAt()).isEqualTo(BORROW_DATE);
    }

    @Test
    void borrow_whenAlreadyBorrowed_throwsAndLeavesStateUnchanged() {
        Equipment equipment = new Equipment("Laptop", "Computer");
        ReflectionTestUtils.setField(equipment, "id", 1L);
        equipment.borrow("Grace", "Hopper", BORROW_DATE);

        assertThatThrownBy(() -> equipment.borrow("Ada", "Lovelace", RETURN_DATE))
                .isInstanceOf(EquipmentStateException.class)
                .hasMessage("Equipment 1 is already borrowed");

        assertThat(equipment.isAvailable()).isFalse();
        assertThat(equipment.getBorrowerFirstName()).isEqualTo("Grace");
        assertThat(equipment.getBorrowerLastName()).isEqualTo("Hopper");
        assertThat(equipment.getBorrowedAt()).isEqualTo(BORROW_DATE);
    }

    @Test
    void giveBack_whenBorrowed_marksAsAvailableAndRecordsReturnDate() {
        Equipment equipment = new Equipment("Laptop", "Computer");
        equipment.borrow("Ada", "Lovelace", BORROW_DATE);

        equipment.giveBack(RETURN_DATE);

        assertThat(equipment.isAvailable()).isTrue();
        assertThat(equipment.getBorrowerFirstName()).isNull();
        assertThat(equipment.getBorrowerLastName()).isNull();
        assertThat(equipment.getBorrowedAt()).isNull();
        assertThat(equipment.getLastReturnedAt()).isEqualTo(RETURN_DATE);
    }

    @Test
    void giveBack_whenAvailable_throwsAndLeavesStateUnchanged() {
        Equipment equipment = new Equipment("Laptop", "Computer");
        ReflectionTestUtils.setField(equipment, "id", 1L);

        assertThatThrownBy(() -> equipment.giveBack(RETURN_DATE))
                .isInstanceOf(EquipmentStateException.class)
                .hasMessage("Equipment 1 is not borrowed");

        assertThat(equipment.isAvailable()).isTrue();
        assertThat(equipment.getLastReturnedAt()).isNull();
    }

    @Test
    void borrow_whenPreviouslyReturned_keepsLastReturnedAtUnchanged() {
        Equipment equipment = new Equipment("Laptop", "Computer");
        equipment.borrow("Old", "Borrower", LocalDate.of(2026, 1, 1));
        equipment.giveBack(RETURN_DATE);

        equipment.borrow("Ada", "Lovelace", LocalDate.of(2026, 12, 1));

        assertThat(equipment.getLastReturnedAt()).isEqualTo(RETURN_DATE);
        assertThat(equipment.getBorrowedAt()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(equipment.isAvailable()).isFalse();
    }

    @Test
    void borrow_whenAvailableButBorrowerFieldsPresent_throwsAndLeavesStateUnchanged() {
        Equipment equipment = new Equipment("Laptop", "Computer");
        ReflectionTestUtils.setField(equipment, "id", 1L);
        ReflectionTestUtils.setField(equipment, "borrowerFirstName", "Leftover");

        assertThatThrownBy(() -> equipment.borrow("Ada", "Lovelace", BORROW_DATE))
                .isInstanceOf(EquipmentStateException.class)
                .hasMessage("Equipment 1 has inconsistent borrow state");

        assertThat(equipment.isAvailable()).isTrue();
        assertThat(equipment.getBorrowerFirstName()).isEqualTo("Leftover");
        assertThat(equipment.getBorrowerLastName()).isNull();
        assertThat(equipment.getBorrowedAt()).isNull();
    }

    @Test
    void giveBack_whenBorrowedButBorrowerFieldsMissing_throwsAndLeavesStateUnchanged() {
        Equipment equipment = new Equipment("Laptop", "Computer");
        ReflectionTestUtils.setField(equipment, "id", 1L);
        ReflectionTestUtils.setField(equipment, "available", false);

        assertThatThrownBy(() -> equipment.giveBack(RETURN_DATE))
                .isInstanceOf(EquipmentStateException.class)
                .hasMessage("Equipment 1 has inconsistent borrow state");

        assertThat(equipment.isAvailable()).isFalse();
        assertThat(equipment.getBorrowerFirstName()).isNull();
        assertThat(equipment.getBorrowerLastName()).isNull();
        assertThat(equipment.getBorrowedAt()).isNull();
        assertThat(equipment.getLastReturnedAt()).isNull();
    }
}
