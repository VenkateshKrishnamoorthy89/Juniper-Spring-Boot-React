package dev.app;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;

@Entity
class Entry {
    @Id @GeneratedValue public Long id;
    @JsonIgnore public String username;
    @NotBlank @Size(max=90) public String title;
    @NotBlank @Size(max=32) public String category;
    @NotNull public LocalDate eventDate;
    @NotNull @Pattern(regexp="Income|Expense|Bill") public String kind;
    @NotNull @Positive @Digits(integer=9,fraction=2)
    @Column(precision=11,scale=2) public BigDecimal amount;
}

interface Entrys extends JpaRepository<Entry,Long> {
    List<Entry> findByUsernameOrderByEventDateAscIdAsc(String username);
    Optional<Entry> findByIdAndUsername(Long id, String username);
}

@RestController
@RequestMapping("/api/items")
public class EntryController {
    private final Entrys items;

    EntryController(Entrys items) {
        this.items = items;
    }

    @GetMapping
    List<Entry> list(Principal user) {
        return items.findByUsernameOrderByEventDateAscIdAsc(user.getName());
    }

    private Entry owned(Long id, Principal user) {
        return items.findByIdAndUsername(id, user.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    Entry create(@Valid @RequestBody Entry input, Principal user) {
        input.id = null;
        input.username = user.getName();
        return items.save(input);
    }

    @PutMapping("/{id}")
    @Transactional
    Entry update(@PathVariable Long id, @Valid @RequestBody Entry input, Principal user) {
        Entry current = owned(id, user);
        current.title = input.title;
        current.category = input.category;
        current.eventDate = input.eventDate;
        current.kind = input.kind;
        current.amount = input.amount;
        return current;
    }

    @DeleteMapping("/{id}")
    @Transactional
    void delete(@PathVariable Long id, Principal user) {
        items.delete(owned(id, user));
    }

    record Report(BigDecimal income, BigDecimal expenses, Map<String,BigDecimal> spending) {}

    @GetMapping("/report")
    Report report(@RequestParam String month, Principal user) {
        BigDecimal income = BigDecimal.ZERO, expenses = BigDecimal.ZERO;
        Map<String,BigDecimal> spending = new TreeMap<>();
        for (Entry item : list(user)) {
            if (!item.eventDate.toString().startsWith(month + "-")) continue;
            if (item.kind.equals("Income")) income = income.add(item.amount);
            if (item.kind.equals("Expense")) {
                expenses = expenses.add(item.amount);
                spending.merge(item.category, item.amount, BigDecimal::add);
            }
        }
        return new Report(income, expenses, spending);
    }
}
