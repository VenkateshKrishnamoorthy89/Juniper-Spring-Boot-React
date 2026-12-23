package dev.app;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:test")
class WorkflowTest {
    @Autowired EntryController controller;

    @Test
    void privateLifecycle() {
        Entry item = new Entry();
        item.title = "Example";
        item.category = "Home";
        item.eventDate = LocalDate.of(2026, 6, 1);
        item.kind = "Bill";
        item.amount = new BigDecimal("10.55");
        Long id = controller.create(item, () -> "alice").id;
        assertTrue(controller.list(() -> "bob").isEmpty());
        assertThrows(ResponseStatusException.class, () -> controller.delete(id, () -> "bob"));
        assertThrows(ResponseStatusException.class, () -> controller.update(id, item, () -> "bob"));
        item.title = "Updated";
        assertEquals(BigDecimal.ZERO, controller.report("2026-06", () -> "alice").expenses());
        item.kind = "Expense";
        controller.update(id, item, () -> "alice");
        assertEquals("Updated", controller.list(() -> "alice").getFirst().title);
        assertEquals(item.amount, controller.report("2026-06", () -> "alice").expenses());
        assertEquals(BigDecimal.ZERO, controller.report("2026-07", () -> "alice").expenses());
        controller.delete(id, () -> "alice");
        assertTrue(controller.list(() -> "alice").isEmpty());
    }
}
