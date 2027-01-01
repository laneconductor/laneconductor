# Deployment Stack

## Provider
- **Infrastructure**: Google Cloud Platform (GCP)
- **Deployment Platform**: Firebase

## Environments
- **Production**: `laneconductor-site` (Firebase Project ID)
- **Staging**: Not yet configured.

## Services
- **Public Website (`landing`)**: Firebase Hosting at [laneconductor-site.web.app](https://laneconductor-site.web.app)
- **LC Boardroom (`app`)**: static files on Firebase Hosting at [app.laneconductor.com](https://app.laneconductor.com) (also laneconductor-app.web.app). No function and no database: the browser reads public GitHub repositories itself.
- **Cloud API (`functions`)**: **Decommissioned** (Previously Firebase Cloud Functions (v2) at `/v1/*`. Removed to prevent crawler/bot-triggered cold starts and associated GCP compute costs. Not required in local-only operation modes).
- **Database**: Supabase Postgres (Connection managed via Secret Manager)


## Secret Management
- **Infrastructure Secrets**: `CLOUD_DB_HOST`, `CLOUD_DB_USER`, `CLOUD_DB_PASSWORD`. Managed via GCP Secret Manager and injected into Cloud Functions via `onRequest({ secrets: [...] })`.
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
It builds the page and deploys that one hosting site.
