# Build stage
# backendAnalysis.md: CMake 3.25+, Ninja, C++20, vcpkg; no base image version specified
FROM ubuntu:22.04 AS builder

ARG CMAKE_VERSION=3.28.3

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ninja-build \
    git \
    wget \
    curl \
    zip \
    unzip \
    tar \
    bison \
    flex \
    autoconf \
    pkg-config \
    libssl-dev \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install official Kitware CMake via script (into /usr/local)
RUN wget -q https://github.com/Kitware/CMake/releases/download/v${CMAKE_VERSION}/cmake-${CMAKE_VERSION}-linux-x86_64.sh \
    && chmod +x cmake-${CMAKE_VERSION}-linux-x86_64.sh \
    && ./cmake-${CMAKE_VERSION}-linux-x86_64.sh --skip-license --prefix=/usr/local \
    && rm cmake-${CMAKE_VERSION}-linux-x86_64.sh
RUN cmake --version
RUN ninja --version

# vcpkg bootstrap
RUN git clone https://github.com/microsoft/vcpkg.git /opt/vcpkg
WORKDIR /opt/vcpkg
RUN ./bootstrap-vcpkg.sh -disableMetrics

ENV VCPKG_ROOT=/opt/vcpkg
ENV PATH="${VCPKG_ROOT}:${PATH}"

# Copy backend source (requires build context = repo root)
WORKDIR /app
COPY ./backend ./

# Build (vcpkg install runs during CMake configure)
RUN rm -rf build && mkdir build && cd build && \
    cmake -G Ninja \
    -DCMAKE_TOOLCHAIN_FILE="${VCPKG_ROOT}/scripts/buildsystems/vcpkg.cmake" \
    -DCMAKE_BUILD_TYPE=Release \
    -DVCPKG_TARGET_TRIPLET=x64-linux \
    .. && \
    ninja

# Production stage (default image for backend and metrics-job)
FROM debian:bookworm-slim AS runner

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    libssl3 \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Non-root user
RUN groupadd --gid 1000 app && \
    useradd --uid 1000 --gid app --shell /bin/bash --create-home app

WORKDIR /app

# Binary and config (working directory must be backend root per analysis); --chown avoids slow RUN chown -R
COPY --from=builder --chown=app:app /app/build/main .
COPY --from=builder --chown=app:app /app/config.json .
# ETL and snapshot executables (run via docker compose run metrics-job or manually)
COPY --from=builder --chown=app:app /app/build/sync_accounts .
COPY --from=builder --chown=app:app /app/build/sync_roles .
COPY --from=builder --chown=app:app /app/build/sync_projects .
COPY --from=builder --chown=app:app /app/build/sync_requisitions .
COPY --from=builder --chown=app:app /app/build/sync_contractors .
COPY --from=builder --chown=app:app /app/build/calculate_metrics .
# Runtime shared libs from vcpkg
COPY --from=builder --chown=app:app /app/build/vcpkg_installed/x64-linux/lib /app/lib

ENV LD_LIBRARY_PATH=/app/lib

USER app

EXPOSE 80

USER root
RUN mkdir -p ./uploads/tmp && chown -R 1000:1000 ./uploads

USER app
CMD ["./main"]

# Cron runner stage (for metrics-cron service; schedule via mounted /etc/cron.d)
FROM runner AS cron-runner
USER root
RUN apt-get update && apt-get install -y --no-install-recommends cron \
    && rm -rf /var/lib/apt/lists/*
COPY scripts/cron-debug-entrypoint.sh scripts/run-metrics-with-debug.sh /app/
RUN sed -i 's/\r$//' /app/cron-debug-entrypoint.sh /app/run-metrics-with-debug.sh \
    && chmod +x /app/cron-debug-entrypoint.sh /app/run-metrics-with-debug.sh
ENTRYPOINT ["/app/cron-debug-entrypoint.sh"]

# Default target: same as runner (for backend and metrics-job)
FROM runner
