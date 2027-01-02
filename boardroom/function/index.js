import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import app from './app.json' with { type: 'json' };
import { exchange } from './exchange.js';
import { reach } from './github.js';
import { logger } from './log.js';
import { projects } from './projects.js';
import { firestoreStore } from './store.js';

// Set by the owner, never in the repository: the secret with `firebase functions:secrets:set`, the list at the first deploy.
const clientSecret = defineSecret('BOARDROOM_GITHUB_CLIENT_SECRET');
const allowed = defineString('BOARDROOM_ALLOWED_IDS', { description: 'GitHub account ids that may sign in, as numbers with commas between them' });
const database = defineString('BOARDROOM_DATABASE', { default: 'boardroom', description: 'The id of the Firestore database that keeps My projects' });

const log = logger();

// Few instances and none kept warm, so that a flood of requests cannot run up costs.
const OPTIONS = { region: 'us-central1', maxInstances: 2, minInstances: 0, timeoutSeconds: 20, invoker: 'public', secrets: [clientSecret] };

const settings = () => ({
  clientId: app.clientId,
  clientSecret: clientSecret.value(),
  allowedIds: allowed.value().split(',').map(Number).filter(Number.isInteger).filter((id) => id > 0),
  origin: app.origin,
  fetch: reach(process.env, fetch),
  log,
});

const seen = (request) => ({
  method: request.method, path: request.path, origin: request.get('origin'), type: request.get('content-type'), size: request.rawBody?.length, body: request.body,
});

const send = (response, { status, body }) => response.set('Cache-Control', 'no-store').status(status).json(body);

export const boardroomToken = onRequest(OPTIONS, async (request, response) => {
  send(response, await exchange(seen(request), settings()));
});

let store;

export const boardroomProjects = onRequest(OPTIONS, async (request, response) => {
  const asked = { ...seen(request), site: request.get('sec-fetch-site'), authorization: request.get('authorization') };
  send(response, await projects(asked, { ...settings(), store: (store ??= firestoreStore(database.value())) }));
});
