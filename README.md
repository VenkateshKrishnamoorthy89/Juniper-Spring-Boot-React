# Juniper · Personal expense tracker

[![Build and test](https://github.com/VenkateshKrishnamoorthy89/Juniper-Spring-Boot-React/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/VenkateshKrishnamoorthy89/Juniper-Spring-Boot-React/actions/workflows/build.yml)

Explore monthly cash flow in Canadian dollars and track bills before they enter your spending totals.

**Java 21 · Spring Boot 3.5 · Spring Security · Spring Data JPA · H2 · React 19 · Vite**

![Juniper desktop dashboard](Juniper/preview.png)

## Features

- Income and expense tracking with monthly reporting and category totals
- Bill reminders, payment conversion, search and CSV export
- Spring Security authentication, CSRF protection and per-account record ownership

## Quick start

With Docker and Docker Compose installed, run from the repository root:

```sh
cd Juniper
docker compose up --build -d
docker compose logs -f app
```

After startup, open [http://localhost:8081](http://localhost:8081) and select **Explore a demo workspace**, or create a local account. Use `docker compose down` from the application directory to stop the demo while keeping the data volume.

## Architecture and testing

Spring Boot serves the built frontend and JSON API on one origin. The existing in-memory integration tests cover record operations and cross-account access. The Docker build compiles the frontend and runs Maven verification.

- [Detailed setup, API reference, native build and architecture walkthrough](Juniper/README.md)
- [Application source](Juniper/src/)
- [Frontend source](Juniper/web/)
- [Dockerfile](Juniper/Dockerfile)

This is a local portfolio demonstration, not a production deployment. Use fictional data. See the detailed guide for hosting scope and limitations.
