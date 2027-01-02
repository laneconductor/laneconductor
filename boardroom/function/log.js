// One JSON line for each event, in the shape Cloud Logging reads. A line says what happened and why, and is only ever
// given fixed words: never a code, a token, an account, a repository or a file. The redaction is for a slip.
import pino from 'pino';

/** Cloud Logging's names of the three levels used here differ from Pino's in one only. */
const severity = (level) => (level === 'warn' ? 'WARNING' : level.toUpperCase());
const SECRET = ['code', 'verifier', 'token', 'access_token', 'refresh_token', 'client_secret', 'clientSecret', 'authorization', 'id', 'login', 'name', 'names', 'repo', 'repository', 'content', 'body'];

/** @param destination where the lines go; the standard output when left out. */
export const logger = (destination) => pino({
  level: 'info',
  base: undefined,
  messageKey: 'message',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ severity: severity(label) }) },
  redact: { paths: [...SECRET, ...SECRET.map((key) => `*.${key}`)], censor: '[redacted]' },
}, destination);

/**
 * Writes the line for one answer. Refused is what the person or the page did; failed is what did not work on our side or GitHub's.
 * @param answer `{ status, body }` as sent, and `detail`, the database's or the network's code for an error.
 */
export function record(log, event, { status, body, detail }) {
  const outcome = status < 400 ? 'ok' : status < 500 ? 'refused' : 'failed';
  const level = { ok: 'info', refused: 'warn', failed: 'error' }[outcome];
  log?.[level]({ event, outcome, reason: body.error ?? 'ok', status, ...(detail !== undefined && { detail }) }, `${event} ${outcome}`);
}
