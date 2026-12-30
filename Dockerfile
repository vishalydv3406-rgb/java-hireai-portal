FROM node:22-alpine AS ui
WORKDIR /ui
COPY frontend/package.json .
RUN npm install --no-audit --no-fund --ignore-scripts
COPY frontend .
ENV NODE_OPTIONS=--max-old-space-size=3072
RUN node --test retrieval.test.mjs && npm run build
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY backend/pom.xml .
COPY backend/src src
COPY --from=ui /ui/dist src/main/resources/static
RUN mvn -B -ntp package
FROM node:22-bookworm-slim AS test-tools
WORKDIR /checks
RUN npm install --no-audit --no-fund --ignore-scripts jsdom@26.1.0 pdf-lib@1.17.1
FROM ui AS test-ui
COPY scripts/resume-check/entry.tsx .
RUN ./node_modules/.bin/esbuild entry.tsx --bundle --jsx=automatic --loader:.css=empty --external:@huggingface/transformers --define:process.env.NODE_ENV='"production"' --outfile=component.js
FROM pgvector/pgvector:pg16-bookworm AS resume-test
COPY --from=test-tools /usr/local/bin/node /usr/local/bin/node
COPY --from=test-tools /checks /checks
COPY --from=build /opt/java/openjdk /opt/java/openjdk
COPY --from=build /app/target/*.jar /app.jar
WORKDIR /checks
COPY --from=test-ui /ui/component.js .
COPY scripts/resume-check/check.* ./
USER postgres
RUN sh check.sh && touch /tmp/checked
FROM mcr.microsoft.com/playwright:v1.56.1-noble AS layout-test
WORKDIR /layout
RUN npm install --ignore-scripts --no-audit --no-fund playwright@1.56.1
COPY --from=ui /ui/dist dist
COPY scripts/layout-check.mjs .
RUN node layout-check.mjs && touch /tmp/layout-ok
FROM eclipse-temurin:21-jre
COPY --from=resume-test /tmp/checked /tmp/checked
COPY --from=layout-test /tmp/layout-ok /tmp/layout-ok
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER 10001
ENTRYPOINT ["java","-XX:TieredStopAtLevel=1","-Xmx260m","-Xss512k","-XX:ActiveProcessorCount=2","-jar","app.jar"]
