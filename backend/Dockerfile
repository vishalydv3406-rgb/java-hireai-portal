FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src src
RUN mvn -B -ntp package
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER 10001
ENTRYPOINT ["java","-XX:TieredStopAtLevel=1","-Xmx260m","-Xss512k","-XX:ActiveProcessorCount=2","-jar","app.jar"]
