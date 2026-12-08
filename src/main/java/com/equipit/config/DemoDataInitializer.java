package com.equipit.config;

import com.equipit.model.Equipment;
import com.equipit.repository.EquipmentRepository;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Seeds demonstration equipment at startup, only when explicitly enabled
 * ({@code equipit.demo-data.enabled=true}) and only when the database is empty.
 * Existing data is never modified, so restarts do not create duplicates.
 */
@Component
@ConditionalOnProperty(name = "equipit.demo-data.enabled", havingValue = "true")
public class DemoDataInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);

    private final EquipmentRepository repository;
    private final Clock clock;

    public DemoDataInitializer(EquipmentRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repository.count() > 0) {
            log.info("Demo data skipped: the database already contains equipment");
            return;
        }
        LocalDate today = LocalDate.now(clock);

        Equipment macBook = new Equipment("MacBook Pro 14\"", "Ordinateur");
        macBook.borrow("Ada", "Lovelace", today);
        Equipment headset = new Equipment("Casque Jabra Evolve2", "Audio");
        headset.borrow("Alan", "Turing", today);

        List<Equipment> demo = List.of(
                new Equipment("Ordinateur portable Dell Latitude", "Ordinateur"),
                macBook,
                new Equipment("Écran Dell 27\"", "Écran"),
                headset,
                new Equipment("Webcam Logitech C920", "Vidéo"),
                new Equipment("Clavier sans fil Logitech", "Accessoire"));
        repository.saveAll(demo);
        log.info("Demo data loaded: {} equipment items", demo.size());
    }
}
