package com.hireai.config;

import java.sql.*;
import java.util.*;
import java.util.stream.Collectors;
import javax.sql.DataSource;
import lombok.extern.slf4j.Slf4j;
import org.postgresql.PGConnection;
import org.postgresql.copy.PGCopyInputStream;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** One-time import from the original, private Render database into a fresh Neon project.
 *  Ordinary restarts only check the completion marker. Never write to the source. */
@Configuration
@Slf4j
@ConditionalOnProperty(name="hireai.import.enabled", havingValue="true")
public class PortalImport {
    private static final String[] TABLES = ("users skills candidate_profiles candidate_skills education experience projects "
        +"companies recruiter_profiles jobs job_skills resumes resume_skills applications application_events saved_jobs "
        +"interviews notifications ai_analysis document_embeddings refresh_tokens password_reset_tokens email_verification_tokens "
        +"audit_events outbox_events resume_files bookmarks").split(" ");

    @Bean
    FlywayMigrationStrategy importOnFirstStart(DataSource target) {
        return flyway -> {
            flyway.migrate();
            try (Connection dst=target.getConnection(); Statement out=dst.createStatement()) {
                dst.setAutoCommit(false);
                out.execute("SELECT pg_advisory_xact_lock(453461284)");
                out.execute("CREATE TABLE IF NOT EXISTS portal_import (source_name text PRIMARY KEY, completed_at timestamptz DEFAULT now(), row_counts jsonb NOT NULL)");
                if (out.executeQuery("SELECT 1 FROM portal_import WHERE source_name='render-v7'").next()) {
                    dst.commit();
                    return;
                }
                if (!dst.getMetaData().getURL().contains(".neon.tech:5432/") ||
                    out.executeQuery("SELECT 1 FROM users WHERE id::text NOT LIKE '00000000-0000-0000-0000-%'").next())
                    throw new SQLException("Import requires a fresh Neon target");
                try(Connection src=DriverManager.getConnection("jdbc:postgresql://"+System.getenv("DB_HOST")+
                    ":5432/hireai_giwq",System.getenv("DATABASE_USERNAME"), System.getenv("DATABASE_PASSWORD"))) {
                    src.setReadOnly(true);
                    src.setTransactionIsolation(Connection.TRANSACTION_REPEATABLE_READ);
                    src.setAutoCommit(false);
                    try (Statement in=src.createStatement()) {
                        if (!in.executeQuery("SELECT 1 FROM flyway_schema_history WHERE success AND version='7'").next())
                            throw new SQLException("Missing source schema v7");
                        out.execute("ALTER TABLE applications DISABLE TRIGGER portal_activity");
                        var counts=new StringJoiner(",","{","}");
                        for(String table:TABLES) {
                            long count=copyTable(src,dst,out,table);
                            counts.add("\""+table+"\":"+count);
                        }
                        out.execute("ALTER TABLE applications ENABLE TRIGGER portal_activity");
                        try (var done=dst.prepareStatement("INSERT INTO portal_import(source_name,row_counts) VALUES ('render-v7',?::jsonb)")) {
                            done.setString(1,counts.toString());
                            done.executeUpdate();
                        }
                        dst.commit();
                        log.info("Verified import of {} tables", TABLES.length);
                    }
                }
            } catch(Exception e) {
                // No table data, connection parameters or row values in deployment logs.
                throw new IllegalStateException("Database import rolled back: "+e.getClass().getSimpleName()+
                    (e instanceof SQLException sql ? " state "+sql.getSQLState() : ""));
            }
        };
    }

    private long copyTable(Connection src,Connection dst,Statement out,String table) throws Exception {
        out.execute("CREATE TEMP TABLE incoming (LIKE "+table+") ON COMMIT DROP");
        long copied;
        try (var stream=new PGCopyInputStream(src.unwrap(PGConnection.class),"COPY "+table+" TO STDOUT")) {
            copied=dst.unwrap(PGConnection.class).getCopyAPI().copyIn("COPY incoming FROM STDIN",stream);
        }
        var cols=new ArrayList<String>();
        try(var rs=out.executeQuery("SELECT * FROM incoming LIMIT 0")){
            var md=rs.getMetaData();
            for(int i=1;i<=md.getColumnCount();i++)cols.add("\""+md.getColumnName(i)+"\"");
        }
        String updates=cols.stream().map(c->c+"=EXCLUDED."+c).collect(Collectors.joining(","));
        // V4 generates independent UUIDs for the same skill associations on each database.
        String pk=switch(table){
            case "candidate_skills" -> "candidate_id,skill_id";
            case "job_skills" -> "job_id,skill_id";
            case "bookmarks" -> "user_id,job_id";
            case "resume_files" -> "storage_key";
            default -> "id";
        };
        out.execute("INSERT INTO "+table+" SELECT * FROM incoming WHERE true ON CONFLICT ("+pk+") DO UPDATE SET "+updates);
        try(var rs=out.executeQuery("SELECT count(*) FROM "+table)) {
            rs.next();
            if (rs.getLong(1)!=copied) throw new SQLException("Unexpected row count for "+table);
        }
        if(out.executeQuery("SELECT 1 FROM incoming i LEFT JOIN "+table+" d USING ("+pk+") WHERE to_jsonb(i) IS DISTINCT FROM to_jsonb(d) LIMIT 1").next())
            throw new SQLException("Row mismatch for "+table);
        out.execute("DROP TABLE pg_temp.incoming");
        return copied;
    }
}
