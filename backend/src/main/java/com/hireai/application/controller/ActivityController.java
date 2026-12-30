package com.hireai.application.controller;

import com.hireai.application.service.ApplicationService;
import com.hireai.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/activity")
public class ActivityController {
    private final JdbcTemplate db;
    private final ApplicationService applications;
    @GetMapping("/schedule")
    public List<Map<String,Object>> schedule(@AuthenticationPrincipal User user) {
        return db.queryForList("""
            SELECT i.application_id, i.scheduled_at
            FROM interviews i JOIN applications a ON a.id=i.application_id
            JOIN jobs j ON j.id=a.job_id
            JOIN candidate_profiles c ON c.id=a.candidate_id
            JOIN recruiter_profiles r ON r.id=j.recruiter_id
            WHERE i.status='SCHEDULED' AND a.status='INTERVIEW_SCHEDULED'
              AND (c.user_id=? OR r.user_id=?)
            ORDER BY i.scheduled_at
            """,user.getId(),user.getId());
    }


    @GetMapping
    public List<Map<String,Object>> notifications(@AuthenticationPrincipal User user) {
        return db.queryForList("""
            SELECT title,body,read,entity_id,created_at FROM notifications
            WHERE user_id=? ORDER BY created_at DESC LIMIT 40
            """,user.getId());
    }

    @PatchMapping
    public void markRead(@AuthenticationPrincipal User user) {
        db.update("UPDATE notifications SET read=true WHERE user_id=? AND NOT read",user.getId());
    }

    @GetMapping("/{id}")
    public Map<String,Object> timeline(@PathVariable UUID id,@AuthenticationPrincipal User user) {
        // Detail performs the same owner check for either side of the application.
        var detail=applications.getApplicationDetail(id,user);
        return Map.of("detail",detail,"events",db.queryForList("""
            SELECT new_status,created_at FROM application_events WHERE application_id=? ORDER BY created_at
            """,id),"interviews",db.queryForList("""
            SELECT scheduled_at,meeting_link FROM interviews WHERE application_id=? AND status='SCHEDULED'
            """,id));
    }
}
