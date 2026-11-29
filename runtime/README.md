# Ling Studio Runtime (self-host / Volcano Engine)

## Components
- `server.py`: signed GitHub webhook intake, SQLite durable event inbox, read-only health/events/findings endpoints.
- `worker.py`: fetches GitHub compare evidence, then runs the four Skills sequentially through the Ark-compatible endpoint. It never executes repository code.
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
- The worker fetches GitHub compare evidence when before/after SHAs exist. It still does not execute project test suites; QA output is evidence review, not a test-pass claim.
- QA skill is currently an analysis checklist, not an isolated test runner.
- SQLite is suitable for a small single-instance pilot; use a managed durable queue/database for production concurrency and scale.
- Put the service behind HTTPS reverse proxy/API Gateway. Do not expose it directly without TLS and rate limiting.
- Configure GitHub webhook secret and Ark credentials only in deployment secret storage.
- No live Volcano Engine resources are created by this repository commit. Deployment and account-specific service selection remain to be performed and verified.


## Register webhooks across owned repositories

After the service is deployed behind HTTPS, run the installer from a trusted machine:

```bash
export GH_TOKEN="a fine-grained token with repository Administration: Read and write"
export WEBHOOK_URL="https://YOUR-HOST/webhooks/github"
export WEBHOOK_SECRET="same secret configured in the runtime"
python runtime/register_webhooks.py
```

The installer enumerates repositories owned by the authenticated user, skips hooks already pointing to the same URL, and reports repositories where permissions prevent installation. It does not modify code, branches, or repository settings other than creating the requested webhook.
