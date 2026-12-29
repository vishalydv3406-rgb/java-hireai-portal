package com.hireai.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Pause API updates while taking a consistent snapshot. */
@Component
@ConditionalOnProperty(name="hireai.maintenance",havingValue="true")
public class MigrationWindow extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if(request.getRequestURI().startsWith("/api/") &&
           !request.getMethod().equals("GET") && !request.getRequestURI().startsWith("/api/v1/ai/")) {
            response.setStatus(503);
            response.setContentType("application/json");
            response.getWriter().write("{\"message\":\"Database migration in progress. Please retry shortly.\"}");
            return;
        }
        chain.doFilter(request,response);
    }
}
