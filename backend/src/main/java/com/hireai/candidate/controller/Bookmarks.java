package com.hireai.candidate.controller;

import com.hireai.user.entity.User;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/candidate/saved")
public class Bookmarks {
    private final JdbcTemplate db;

    @GetMapping
    public List<UUID> list(@AuthenticationPrincipal User user) {
        return db.queryForList("SELECT job_id FROM bookmarks WHERE user_id=?", UUID.class,user.getId());
    }
    @PutMapping("/{id}")
    public void save(@AuthenticationPrincipal User user,@PathVariable UUID id) {
        db.update("INSERT INTO bookmarks SELECT ?,id FROM jobs WHERE id=? AND status='PUBLISHED' ON CONFLICT DO NOTHING",user.getId(),id);
    }
    @DeleteMapping("/{id}")
    public void remove(@AuthenticationPrincipal User user,@PathVariable UUID id) {
        db.update("DELETE FROM bookmarks WHERE user_id=? AND job_id=?",user.getId(),id);
    }
}
