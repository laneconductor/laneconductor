# Deployment Stack

## Provider
- **Infrastructure**: Google Cloud Platform (GCP)
- **Deployment Platform**: Firebase

## Environments
- **Production**: `laneconductor-site` (Firebase Project ID)
- **Staging**: Not yet configured.

## Services
- **Public Website (`landing`)**: Firebase Hosting at [laneconductor-site.web.app](https://laneconductor-site.web.app)
- **LC Boardroom (`app`)**: static files on Firebase Hosting at [app.laneconductor.com](https://app.laneconductor.com) (also laneconductor-app.web.app), and one function (codebase `boardroom`, `boardroom/function/`) at the exact path `/api/token`, which finishes signing in with GitHub. No database: the browser reads GitHub itself. At most 2 instances and none kept warm.
- **Cloud API (`functions`, codebase `default`)**: **Decommissioned** (Previously Firebase Cloud Functions (v2) at `/v1/*`. Removed to prevent crawler/bot-triggered cold starts and associated GCP compute costs. Not required in local-only operation modes).
- **Database**: Supabase Postgres (Connection managed via Secret Manager)


## Secret Management
- **Infrastructure Secrets**: `CLOUD_DB_HOST`, `CLOUD_DB_USER`, `CLOUD_DB_PASSWORD`. Managed via GCP Secret Manager and injected into Cloud Functions via `onRequest({ secrets: [...] })`.
- **Boardroom sign-in**: `BOARDROOM_GITHUB_CLIENT_SECRET` in Secret Manager, set by the owner with `firebase functions:secrets:set`. Who may sign in is the deploy parameter `BOARDROOM_ALLOWED_IDS`. Set-up steps: `boardroom/README.md`.
- **Integration Credentials**: Jira tokens, domains, and webhook secrets are stored in the `projects.integrations` JSONB column. They are retrieved at runtime per project and are **never** stored in environment variables or global secrets.

## Deploy Commands
The public website (and pending database migrations):
```bash
./scripts/deploy.sh prod
```
LC Boardroom, from the primary checkout (it needs the untracked `.firebaserc`, which maps `app` to `laneconductor-app`):
```bash
cd boardroom && npm run deploy:online
```
It builds the page and deploys that one hosting site and the `boardroom` functions codebase, never the old API. The owner approves every deploy.
