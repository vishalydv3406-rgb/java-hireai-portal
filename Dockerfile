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
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER 10001
ENTRYPOINT ["java","-XX:TieredStopAtLevel=1","-Xmx260m","-Xss512k","-XX:ActiveProcessorCount=2","-jar","app.jar"]
