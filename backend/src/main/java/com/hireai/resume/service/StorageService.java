package com.hireai.resume.service;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class StorageService {
    private final JdbcTemplate db;
    public void store(String key, byte[] data, String type) {
        db.update("INSERT INTO resume_files VALUES (?,?)", key, data);
    }
    public InputStream load(String key) {
        return new ByteArrayInputStream(db.queryForObject(
            "SELECT content FROM resume_files WHERE storage_key=?", byte[].class, key));
    }
    public void delete(String key) {
        db.update("DELETE FROM resume_files WHERE storage_key=?", key);
    }
}
