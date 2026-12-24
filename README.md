# Employee Management System

A web app to manage employees and departments. It has a Spring Boot backend, a React frontend and a PostgreSQL database.

## Prerequisites

Install these first:

| Tool | Version | Check with |
|------|---------|------------|
| Java (JDK) | 21 | `java -version` |
| Maven | 3.9 or newer | `mvn -version` |
| Node.js | current LTS (with npm) | `node -v` |
| Docker | Docker Desktop or Docker Engine, with Compose | `docker compose version` |

Docker must be running. It is used for the database and for the PostgreSQL backend tests.

## Default ports

| Part | Port | URL |
|------|------|-----|
| PostgreSQL | 5432 | `localhost:5432` |
| Backend | 8080 | http://localhost:8080 |
| Frontend | 5173 | http://localhost:5173 |

The frontend sends every `/api` request to the backend on port 8080.

## Run the app

Run all commands from the repository root.

1. Start PostgreSQL:

   ```
   docker compose up -d
   ```

   Wait until the container is healthy. Check with `docker compose ps`.

2. Start the backend with the `dev` profile. This profile also loads sample departments and employees:

   ```
   mvn -f backend/pom.xml spring-boot:run -Dspring-boot.run.profiles=dev
   ```

   The backend is ready when the log shows `Started` and the app listens on port 8080. Check http://localhost:8080/actuator/health. It should show `"status":"UP"`.

3. In a second terminal, install the frontend packages and start it:

   ```
   npm --prefix frontend install
   npm --prefix frontend run dev
   ```

4. Open http://localhost:5173. You see the dashboard with the sample data.

To stop: press `Ctrl+C` in the backend and frontend terminals, then run `docker compose down`. Your data stays in a Docker volume. To delete the data too, run `docker compose down -v`.

## Run the tests

You do not need step 1 for the tests. Most backend tests use an in-memory database. The PostgreSQL migration tests start their own temporary PostgreSQL in Docker, and they are skipped when Docker is not running.

- Backend: `mvn -f backend/pom.xml test`
- Frontend: `npm --prefix frontend test`

Frontend lint and build checks:

```
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Environment variables

The backend works without any of these. Set them only if your setup differs from the defaults.

| Variable | Default | Meaning |
|----------|---------|---------|
| `EMS_DB_URL` | `jdbc:postgresql://localhost:5432/ems` | Database connection URL |
| `EMS_DB_USER` | `ems` | Database user |
| `EMS_DB_PASSWORD` | `ems_dev_password` | Database password |

The default password `ems_dev_password` is the same one set in `docker-compose.yml`. It is for local development only. Never use it anywhere else. For any other database, set `EMS_DB_PASSWORD` in your environment and keep it out of files in the repository.

## Troubleshooting

**The backend fails at start with a connection error (`Connection to localhost:5432 refused` or a Hikari timeout).**
PostgreSQL is not running. Run `docker compose up -d`, wait until `docker compose ps` shows the container as healthy, then start the backend again. If Docker itself is not running, start Docker Desktop first.

**"Port already in use" (5432, 8080 or 5173).**
Another program uses that port.
- Find it on Windows: `netstat -ano | findstr :8080`. On macOS or Linux: `lsof -i :8080`.
- Stop that program, or stop an older copy of this app.
- For 5432, a local PostgreSQL service is often the cause. Stop it, or the app will talk to the wrong database.
- For the backend, you can pick another port by adding `-Dspring-boot.run.arguments=--server.port=8081` to the command in step 2. The frontend proxy then needs the same port in `frontend/vite.config.ts`.
- For the frontend, Vite prints the new port if 5173 is busy. Use the URL it shows.

**The dashboard is empty or shows an error.**
Check that the backend runs with the `dev` profile. Without it the sample data is not loaded. Stop the backend and start it again with the command in step 2.

**The backend test report shows `PostgresMigrationTest` as skipped.**
Docker was not running or could not be found. Start Docker and run the tests again so the migrations are also checked against real PostgreSQL.

**`java -version` shows a version other than 21.**
Install JDK 21 and make sure `JAVA_HOME` points to it.
