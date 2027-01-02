import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import app from './app.json' with { type: 'json' };
import { exchange } from './exchange.js';
import { logger } from './log.js';

// Set by the owner, never in the repository: the secret with `firebase functions:secrets:set`, the list at the first deploy.
const clientSecret = defineSecret('BOARDROOM_GITHUB_CLIENT_SECRET');
const allowed = defineString('BOARDROOM_ALLOWED_IDS', { description: 'GitHub account ids that may sign in, as numbers with commas between them' });

const log = logger();

// Few instances and none kept warm, so that a flood of requests cannot run up costs.
export const boardroomToken = onRequest({ region: 'us-central1', maxInstances: 2, minInstances: 0, timeoutSeconds: 20, invoker: 'public', secrets: [clientSecret] }, async (request, response) => {
  const { status, body } = await exchange(
    { method: request.method, path: request.path, origin: request.get('origin'), type: request.get('content-type'), size: request.rawBody?.length, body: request.body },
    { clientId: app.clientId, clientSecret: clientSecret.value(), allowedIds: allowed.value().split(',').map(Number).filter(Number.isInteger).filter((id) => id > 0), origin: app.origin, fetch, log },
  );
  response.set('Cache-Control', 'no-store').status(status).json(body);
});
