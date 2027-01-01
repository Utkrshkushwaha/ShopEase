# Stage 1 - Build ShopEase backend
FROM eclipse-temurin:25-jdk-noble AS build

WORKDIR /app

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

RUN sed -i 's/\r$//' mvnw && chmod +x mvnw

COPY src/ src/

RUN ./mvnw -B -ntp clean package -DskipTests

# Ensure private local configuration is excluded
RUN test ! -f target/classes/application.properties

# Stage 2 - Run ShopEase backend
FROM eclipse-temurin:25-jre-noble

WORKDIR /app

RUN groupadd --system shopease && \
    useradd --system --gid shopease \
    --home-dir /app shopease

COPY --from=build /app/target/*.jar /app/app.jar

ENV SPRING_PROFILES_ACTIVE=prod
ENV PORT=8080

EXPOSE 8080

USER shopease

ENTRYPOINT ["java", "-jar", "/app/app.jar"]