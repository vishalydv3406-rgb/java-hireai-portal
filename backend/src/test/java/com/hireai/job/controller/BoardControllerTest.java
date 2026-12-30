package com.hireai.job.controller;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class BoardControllerTest {
    @Test void rejectsUnknownBoards(){
        assertThrows(ResponseStatusException.class,()->new BoardController(new ObjectMapper()).listings("other"));
    }
    @Test void publicSourcesOnly() throws Exception {
        var data=new ObjectMapper().readTree("""
          [
           {"title":"Hidden","isListed":false,"jobUrl":"https://jobs.ashbyhq.com/notion/4"},
           {"title":"Bad","isListed":true,"jobUrl":"https://jobs.ashbyhq.com.example.com/notion/5"},
           {"title":"Engineer","isListed":true,"jobUrl":"https://jobs.ashbyhq.com/notion/1",
            "employmentType":"FullTime","descriptionPlain":"We use Java and SQL."}
          ]
          """);
        var result=BoardController.parse("notion",data);
        assertEquals(1,result.jobs().size());
        assertEquals("FULL_TIME",result.jobs().getFirst().employmentType());
        assertTrue(result.jobs().getFirst().requiredSkills().contains("SQL"));
    }
}
