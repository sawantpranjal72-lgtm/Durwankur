FROM maven:3.9.9-eclipse-temurin-17 AS build

WORKDIR /workspace

COPY pom.xml .
RUN mvn -q -DskipTests dependency:go-offline

COPY src ./src

RUN mvn -q -DskipTests package \
    && JAR_FILE="$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*.original' | head -n 1)" \
    && cp "$JAR_FILE" /workspace/app.jar

FROM eclipse-temurin:17-jre-jammy

ARG BUILD_DATE=unknown
ARG GIT_SHA=unknown

LABEL org.opencontainers.image.title="durwankur-training-backend" \
      org.opencontainers.image.description="Durwankur Mobile Training Center Spring Boot API" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.revision="${GIT_SHA}"

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates wget \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN groupadd --system durwankur \
    && useradd --system --gid durwankur --home-dir /app --shell /usr/sbin/nologin durwankur \
    && mkdir -p /app/uploads /app/logs \
    && chown -R durwankur:durwankur /app

COPY --from=build --chown=durwankur:durwankur /workspace/app.jar /app/app.jar

USER durwankur

ENV JAVA_OPTS=""

EXPOSE 8778

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget --quiet --tries=1 --spider "http://localhost:${PORT:-8778}/actuator/health" || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dserver.port=${PORT:-8778} -jar /app/app.jar"]