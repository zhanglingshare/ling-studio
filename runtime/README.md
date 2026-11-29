# Ling Studio Runtime (self-host / Volcano Engine)

## Components
- `server.py`: signed GitHub webhook intake, SQLite durable event inbox, read-only health/events/findings endpoints.
- `worker.py`: polls inbox and sends one bounded event-analysis request to an OpenAI-compatible Ark endpoint. It does not run repository code.
- Docker Compose: API and worker share a persistent SQLite volume.

## Local smoke test
Requires Python 3.12+ and Docker Compose (for container mode).

1. Copy `.env.example` to `.env` outside version control and set secrets.
2. `docker compose --env-file .env -f runtime/docker-compose.yml up --build -d`
3. `curl http://localhost:8080/health`
4. Configure a GitHub repository webhook:
   - Payload URL: `https://YOUR-HOST/webhooks/github`
   - Content type: `application/json`
   - Secret: same value as `GITHUB_WEBHOOK_SECRET`
   - Events: Push, Pull requests, Workflow runs
5. Check `GET /events` and `GET /findings`.

## Important current limitations
- The first worker version analyses webhook metadata and commit messages only. It does not fetch repository diffs; therefore it must not claim verified feature changes or QA pass.
- QA skill is currently an analysis checklist, not an isolated test runner.
- SQLite is suitable for a small single-instance pilot; use a managed durable queue/database for production concurrency and scale.
- Put the service behind HTTPS reverse proxy/API Gateway. Do not expose it directly without TLS and rate limiting.
- Configure GitHub webhook secret and Ark credentials only in deployment secret storage.
- No live Volcano Engine resources are created by this repository commit. Deployment and account-specific service selection remain to be performed and verified.
