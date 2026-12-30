package com.hireai.job.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hireai.ai.service.AiService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
public class BoardController {
    private static final Map<String,String> BOARDS = Map.of("notion","Notion","ema","Ema","bolna","Bolna AI");
    private final Map<String,Snapshot> snapshots = new ConcurrentHashMap<>();
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper mapper;
    public BoardController(ObjectMapper mapper) { this.mapper = mapper; }

    public record Opening(String id, String title, String location, String remoteType,
                          String employmentType, String description, List<String> requiredSkills,
                          String externalUrl, String publishedAt, String compensation) {}
    public record Snapshot(String company, Instant fetchedAt, List<Opening> jobs) {}

    @GetMapping("/api/v1/jobs/board/{board}")
    public Snapshot listings(@PathVariable String board) {
        if (!BOARDS.containsKey(board)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        Snapshot result = snapshots.compute(board,(name,old)->{
            if (old!=null && old.fetchedAt().plusSeconds(old.jobs()==null?60:900).isAfter(Instant.now())) return old;
            try {
                var url = URI.create("https://api.ashbyhq.com/posting-api/job-board/"+name+"?includeCompensation=true");
                var request = HttpRequest.newBuilder(url).timeout(Duration.ofSeconds(12)).GET().build();
                var response = client.send(request,HttpResponse.BodyHandlers.ofInputStream());
                try(var body=response.body()){
                    if(response.statusCode()==200){
                        var jobs = mapper.readTree(body.readNBytes(12_000_000)).path("jobs");
                        if(jobs.isArray())return parse(name,jobs);
                    }
                }
            }catch(InterruptedException e){ Thread.currentThread().interrupt(); }
            catch(java.io.IOException e){ /* Negative cache prevents retries on every request. */ }
            return new Snapshot(BOARDS.get(name),Instant.now(),null);
        });
        if(result.jobs()==null)throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        return result;
    }

    static Snapshot parse(String board, JsonNode jobs){
        Map<String,Opening> unique = new LinkedHashMap<>();
        for (JsonNode job:jobs){
            String url=job.path("jobUrl").asText("");
            String title=job.path("title").asText("");
            if(!job.path("isListed").asBoolean(false)||title.isBlank()
                    ||!url.toLowerCase(Locale.ROOT).startsWith("https://jobs.ashbyhq.com/"+board+"/"))continue;
            String text=job.path("descriptionPlain").asText("");
            String mode=job.path("workplaceType").asText(job.path("isRemote").asBoolean()?"Remote":"Unspecified");
            String type=job.path("employmentType").asText("Unspecified").replaceAll("([a-z])([A-Z])","$1_$2");
            unique.put(url,new Opening(url,title,job.path("location").asText(""),mode.toUpperCase(Locale.ROOT),
                type.toUpperCase(Locale.ROOT),text,AiService.skills(title+" "+text),url,job.path("publishedAt").asText(""),
                job.path("compensation").path("scrapeableCompensationSalarySummary").asText("")));
        }
        return new Snapshot(BOARDS.get(board),Instant.now(),List.copyOf(unique.values()));
    }
}
