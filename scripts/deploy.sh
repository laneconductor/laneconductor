#!/bin/bash
# LaneConductor — Deployment Script
# Usage: bash scripts/deploy.sh [prod|staging] [--no-confirm]
set -e

ENV=${1:-prod}
NO_CONFIRM=${2:-}
GCP_PROJECT="laneconductor-site"
FRONTEND_URL="https://laneconductor-site.web.app"

echo "🏁 Deploying LaneConductor"
echo "   Environment    : $ENV"
echo "   Website URL    : $FRONTEND_URL"
echo ""

# ── Pre-flight checks ──────────────────────────────────────────────────────
echo "✓ Pre-flight checks..."

if [ ! -d "landing" ]; then
  echo "❌ Missing landing/ directory"
  exit 1
fi

# The app site (the Boardroom) has its own command, so that it is never put online by the way:
#   cd boardroom && npm run deploy:online

# ── Deployment confirmation ───────────────────────────────────────────────
# Only prompt when actually attached to a terminal — an unattended run (CI,
# or a worker running a dispatched deploy, track 1085) has no one to answer
# `read`, and would otherwise hang indefinitely.
if [ -z "$NO_CONFIRM" ] && [ -t 0 ]; then
  echo ""
  echo "⚠️  Ready to deploy to $ENV"
  echo ""
  read -p "Continue? (y/N) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Deployment cancelled"
    exit 1
  fi
fi

# ── Deployment Logic ───────────────────────────────────────────────────────
echo ""
echo "🚀 Deploying to $ENV..."

# Deployment options based on environment
if [ "$ENV" = "prod" ] || [ "$ENV" = "production" ]; then
  echo "   [1/3] Applying Database Migrations (Atlas)..."
  if command -v atlas &> /dev/null; then
    # Fetch the secret DATABASE_URL from Secret Manager
    export DATABASE_URL=$(gcloud secrets versions access latest --secret="DATABASE_URL" --project="$GCP_PROJECT")
    
    if [ -z "$DATABASE_URL" ]; then
      echo "      ❌ Could not retrieve DATABASE_URL from Secret Manager. Skipping migrations."
    else
      # Run atlas migrate apply
      # Workaround for Neon/PgBouncer: use direct connection for migrations (removes -pooler)
      # and disable prepared statements if the driver supports it via query param.
      DIRECT_URL=$(echo "$DATABASE_URL" | sed 's/-pooler//')
      
      echo "      🔄 Using direct connection for migrations to avoid pooler issues..."
      atlas migrate apply --env remote --url "$DIRECT_URL" --allow-dirty || echo "      ⚠️  Atlas migration failed or credentials unauthenticated. Continuing with hosting deployment..."
    fi
  else
    echo "      ⚠️  'atlas' CLI not found. Skipping migrations. Please ensure Atlas is installed for automated schema updates."
  fi

  echo "   [2/3] Skipping Cloud Functions (API) deployment (decommissioned to prevent bot compute costs)..."
  # To deploy functions, run manually:
  #   firebase deploy --project "$GCP_PROJECT" --only functions --non-interactive
  #
  # Track 10074: that manual command is NOT covered by [1/3]'s automatic
  # "migrations before deploy" ordering above — it runs completely outside
  # this script, on its own, whenever an operator remembers to type it. Any
  # function deploy that ships a handler using
  # `INSERT ... ON CONFLICT (workspace_id, created_by)` against api_tokens
  # (POST /auth/token, track 10074) requires
  # migrations/20260907120000_unique_api_token_per_user.sql to already be
  # applied, or every call to that endpoint fails with Postgres error 42P10.
  # Run `bash scripts/deploy.sh prod` (which applies pending Atlas migrations
  # at [1/3]) before the manual functions deploy, not after.

  
  echo "   [3/3] Deploying Public Website..."
  firebase deploy --project "$GCP_PROJECT" --only hosting:landing --non-interactive

  echo ""
  echo "✅ Deployment complete!"
  echo "   Website: $FRONTEND_URL"

elif [ "$ENV" = "staging" ]; then
  echo "❌ Staging environment not yet configured for LaneConductor"
  exit 1
fi

echo ""
echo "📋 Post-Deployment Checklist:"
echo "   [ ] Website loads at $FRONTEND_URL"
echo "   [ ] API health: curl $FRONTEND_URL/health"
echo ""
