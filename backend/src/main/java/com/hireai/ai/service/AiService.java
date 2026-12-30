package com.hireai.ai.service;

import com.hireai.ai.dto.AiDtos;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {


    private static final List<String> COMMON_TECH_SKILLS = List.of(
            "Java", "Spring Boot", "Spring Security", "Hibernate", "JPA", "PostgreSQL",
            "MySQL", "Redis", "Kafka", "Docker", "Kubernetes", "AWS", "Azure", "GCP",
            "React", "TypeScript", "JavaScript", "HTML", "CSS", "Tailwind CSS", "Next.js",
            "Node.js", "Express", "Python", "FastAPI", "Go", "C++", "C#", ".NET",
            "SQL", "Figma", "Scala", "Swift", "Kotlin", "Pandas", "TensorFlow", "PyTorch", "Spark", "Tableau", "MongoDB", "Rust", "GraphQL", "REST API", "Microservices", "CI/CD", "Git", "GitHub", "Linux",
            "Elasticsearch", "pgvector", "OpenAI", "Prompt Engineering", "Machine Learning"
    );

    private static final Map<String, Pattern> SKILL_PATTERNS = COMMON_TECH_SKILLS.stream()
            .collect(java.util.stream.Collectors.toUnmodifiableMap(skill -> skill, skill ->
                Pattern.compile("(?i)(?<![a-z0-9])"+Pattern.quote(skill)+"(?![a-z0-9])")));

    public static List<String> skills(String text) {
        String input = Objects.toString(text,"");
        return COMMON_TECH_SKILLS.stream()
                .filter(skill -> SKILL_PATTERNS.get(skill).matcher(input).find()).toList();
    }

    public AiDtos.MatchResultResponse matchResumeToJob(String resumeText, String jobTitle, String jobDescription) {
        var required = skills(jobTitle+" "+jobDescription);
        var present = skills(resumeText);
        var matched = required.stream().filter(present::contains).toList();
        var gaps = required.stream().filter(s -> !present.contains(s)).toList();
        BigDecimal score = required.isEmpty() ? null :
            BigDecimal.valueOf(100.0*matched.size()/required.size()).setScale(1,RoundingMode.HALF_UP);
        var advice = new ArrayList<String>();
        if (!gaps.isEmpty()) advice.add("If you have used "+String.join(", ",gaps)+", describe a project and its outcome.");
        if (!matched.isEmpty()) advice.add("Give a measurable result from your work with "+matched.getFirst()+".");
        String summary = required.isEmpty() ? "No supported skill names detected in this role." :
            matched.size()+" of "+required.size()+" listed technical skills appear in your text.";
        return new AiDtos.MatchResultResponse(score,score,null,matched,gaps,matched,advice,summary);
    }

    public AiDtos.InterviewPrepResponse generateInterviewPrep(String resumeText, String jobTitle, String jobDescription) {
        String title = Objects.toString(jobTitle,"this role");
        var fit = matchResumeToJob(resumeText,title,jobDescription);
        var questions = new ArrayList<AiDtos.InterviewQuestion>();
        for (String skill: fit.matchedSkills().stream().limit(3).toList())
            questions.add(new AiDtos.InterviewQuestion("Technical · "+skill,
                "Why did you choose "+skill+" in a recent project? What would make you replace it?",
                "In your résumé and the listing", "Compare one alternative, a constraint and a measured result."));
        for (String skill: fit.missingSkills().stream().limit(2).toList())
            questions.add(new AiDtos.InterviewQuestion("Skill gap · "+skill,
                "How would you test whether "+skill+" is suitable for this team?",
                "Mentioned only in the role", "Explain related experience, a small prototype and your acceptance criteria."));
        questions.add(new AiDtos.InterviewQuestion("Technical design",
            "As a "+title+", how would you investigate a sudden drop in product performance?",
            "Problem solving", "Start with the user impact, isolate one variable and verify the fix."));
        questions.add(new AiDtos.InterviewQuestion("Collaboration",
            "When did feedback change a decision you made?", "Teamwork",
            "Describe the initial goal, disagreement, decision and outcome."));
        return new AiDtos.InterviewPrepResponse(title, questions,
            List.of("Prepare a project walkthrough for "+title,"Choose two measurable outcomes","Prepare one question about the team"));
    }

    public AiDtos.ParseResumeResponse parseResume(String resumeText) {
        if (resumeText == null || resumeText.isBlank()) {
            return new AiDtos.ParseResumeResponse(
                    "Candidate", "", "", "Software Engineer",
                    List.of(),
                    null,
                    List.of("Resume text was empty or could not be parsed.")
            );
        }

        // Email extraction
        String email = "";
        Matcher emailMatcher = Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,6}").matcher(resumeText);
        if (emailMatcher.find()) {
            email = emailMatcher.group();
        }

        // Phone extraction
        String phone = "";
        Matcher phoneMatcher = Pattern.compile("(\\+?\\d{1,3}[- .]?)?\\(?\\d{3}\\)?[- .]?\\d{3}[- .]?\\d{4}").matcher(resumeText);
        if (phoneMatcher.find()) {
            phone = phoneMatcher.group();
        }

        var detected = skills(resumeText);
        return new AiDtos.ParseResumeResponse(null, email, phone, null, detected, null,
            List.of("Recognized "+detected.size()+" technical skills."));
    }
}
