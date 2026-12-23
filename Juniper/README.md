# Juniper · Personal expense tracker

Explore monthly cash flow in Canadian dollars and track bills before they enter your spending totals.

**Java 21 · Spring Boot 3.5 · Spring Security · Spring Data JPA · H2 · React 19 · Vite**

![Juniper desktop dashboard](preview.png)

## Try the app

Start Docker Desktop in Linux container mode. Open PowerShell or a terminal in the extracted folder containing `compose.yaml`. Internet access is needed for the initial build.

```sh
docker compose up --build -d
docker compose logs -f app
```

Once the log says "Started Application", press Ctrl+C to leave the log stream. Visit [localhost:8081](http://localhost:8081) and choose **Explore a demo workspace**. Each demo creates a separate account with random credentials. Signing out ends your access to it. To return later, use **Create account** with a username of 3–40 letters, digits, underscores or hyphens and a password of 8–64 characters (maximum 72 UTF-8 bytes). A regular account starts empty.

1. Select a reporting month. Add an income or expense with a category and inspect the updated net cash flow and doughnut chart.
2. Add a bill due today. Unpaid bills appear across all months. The app highlights anything overdue or due within three days.
3. Choose **Mark paid**. The same record becomes an expense dated today. The dashboard switches to the payment month. Click a transaction or bill to edit or delete it.
4. Search by category or description. **Export CSV** downloads the filtered transactions while the chart retains the whole month. The CSV writer quotes fields and guards against common spreadsheet formula prefixes.

Stop with `docker compose down`. The named volume retains records. Avoid `down -v` unless you intend to erase them. If the port is occupied change only the first 8081 in the port mapping and use that port in the browser.

## Build without Docker

Install JDK 21, Maven 3.9 and Node.js 22 with npm. Run these commands from the project root. The static directory is reserved for generated files.

### Windows PowerShell

```powershell
Set-Location web
npm.cmd ci
npm.cmd run build
Set-Location ..
New-Item -Force -ItemType Directory src/main/resources/static
Copy-Item -Recurse -Force web/dist/* src/main/resources/static/
mvn clean verify
java -jar target/Juniper-1.0.0.jar
```

### macOS or Linux

```sh
(cd web && npm ci && npm run build)
mkdir -p src/main/resources/static
cp -R web/dist/. src/main/resources/static/
mvn clean verify
java -jar target/Juniper-1.0.0.jar
```

Visit the same URL. Ctrl+C stops the process. Native runs store data in `./data`, separately from Docker. Repeat the build after frontend changes. An empty home page or 404 usually means the frontend files were missing when Maven packaged the JAR.

## Architecture and interview walkthrough

Spring Boot serves the built frontend and JSON API on one origin. The browser uses an HTTP-only session cookie. The session endpoint supplies a CSRF token for writes. Registration stores BCrypt password hashes. The server derives ownership from the authenticated principal and queries by both record ID and username. A missing or foreign record returns 404. Distinct cookie names allow both portfolio projects to run on localhost.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/session | Current username and CSRF token |
| POST | /api/register | Register from JSON |
| POST | /login, /logout | Form login and session logout |
| GET, POST | /api/items | List or create records |
| PUT, DELETE | /api/items/{id} | Replace editable fields or delete |
| GET | /api/items/report?month=2026-06 | Monthly income, expenses and category totals |

React hooks manage the editor and reporting month. The effect ignores superseded responses when switching months. Spring calculates totals with BigDecimal and excludes unpaid bills. Net cash flow equals monthly income less monthly expenses. It does not represent an account balance.

Run `mvn test` for the in-memory integration test covering create, update, delete and cross-account access plus payment and month boundaries. GitHub Actions builds the Docker image on pushes and pull requests, including frontend compilation and Maven verification. For a GitHub portfolio, publish this directory as its own repository, keeping the screenshot and hidden workflow folder. Exclude generated files and personal data using the included .gitignore.

## Hosting scope

This is a single-instance portfolio demo. Reminders appear inside the app based on the browser date. Refresh after midnight. There is no background delivery or email. Use fictional data. For a private server, install Docker with Compose, copy the source folder, run the same Compose commands and proxy HTTPS to 127.0.0.1:8081. Keep the data volume writable by UID 10001. Before public deployment, review dependency updates, enforce secure cookies, rate-limit registration and login, expire abandoned demo accounts, and implement backups. For larger datasets, move from H2 schema auto-update to migrations, indexed queries and pagination.
