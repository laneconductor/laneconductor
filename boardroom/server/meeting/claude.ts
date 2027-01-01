import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { childEnv } from '../child.ts';

/** Why Claude gave no answer. The message is shown on the page. */
export class ClaudeError extends Error {}

export type AskClaude = (request: { /** The folder of LaneConductor's plugin. The text calls its meeting command. */ plugin: string; text: string; schema: object; /** Stops Claude; the answer is not wanted any more. */ signal?: AbortSignal }) => Promise<unknown>;
type Run = { command: string; model: string; args: string[]; text: string; schema: object; cwd: string; timeoutMs: number; signal?: AbortSignal };

/** Project text goes to Claude as plain text: some characters are swapped on the way in, and back on the way out. */
const asPlain = (text: string) => text.replaceAll('@', '＠').replace(/!(?=`)|(?<=```)!/g, '！');
const asWritten = (answer: unknown): unknown => JSON.parse(JSON.stringify(answer).replaceAll('＠', '@').replace(/！(?=`)|(?<=```)！/g, '!'));

/** Claude’s command line may read no file. */
const READ_NOTHING = JSON.stringify({ permissions: { deny: ['Read(//**)', 'Read(~/**)', 'Read(**)'] } });

/** Far more than any answer that keeps to the schema. */
const MOST = 1_000_000;

const SIGN_IN = 'Claude is not signed in on this computer. Run "claude auth login" in a terminal, then try again.';

const running = new Set<ChildProcess>();
let folder: string | null = null;
// Claude must not go on working after the Boardroom is closed.
process.on('exit', () => {
  for (const child of running) child.kill();
  if (folder) rmSync(folder, { recursive: true, force: true });
});

/** Where Claude runs in meetings: a folder that only this account can write into, so that no one else puts files there for it. */
const ownFolder = () => folder ??= mkdtempSync(path.join(process.env.XDG_RUNTIME_DIR || os.tmpdir(), 'lc-boardroom-meeting-'));

/**
 * Runs Claude's command line once and gives back its JSON answer. It reads no settings of the owner or the project and starts no
 * connectors; `args` says what it may do. The text goes through standard input, never through the command.
 */
function runClaude({ command, model, args, text, schema, cwd, timeoutMs, signal }: Run): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, [
      '--print', '--model', model, '--strict-mcp-config', '--setting-sources', '', '--settings', READ_NOTHING, '--no-session-persistence',
      '--output-format', 'json', '--json-schema', JSON.stringify(schema), ...args,
    ], { cwd, env: childEnv(), stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    running.add(child);
    let out = '';
    let log = '';
    const settle = () => { clearTimeout(timer); running.delete(child); signal?.removeEventListener('abort', stop); };
    /** Does not wait for the program to be gone: something it started itself could keep it open. */
    const giveUp = (message: string) => { settle(); child.kill('SIGKILL'); child.stdout.destroy(); child.stderr.destroy(); reject(new ClaudeError(message)); };
    const stop = () => giveUp('The answer was not wanted any more.');
    const timer = setTimeout(() => giveUp('Claude took too long. Try again.'), timeoutMs);
    if (signal?.aborted) return stop();
    signal?.addEventListener('abort', stop);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { out += d; if (out.length > MOST) giveUp('Claude’s answer was far too long. Try again.'); });
    child.stderr.on('data', (d) => { log = (log + d).slice(-4000); });
    child.stdin.on('error', () => { /* the close below tells */ });
    child.on('error', () => {
      settle();
      reject(new ClaudeError('Claude’s command line was not found on this computer.'));
    });
    child.on('close', (code, killedBy) => {
      settle();
      let answer: { is_error?: boolean; subtype?: unknown; result?: unknown; structured_output?: unknown } | null = null;
      try { answer = JSON.parse(out); } catch { /* answered below */ }
      if (answer?.structured_output && !answer.is_error) return resolve(asWritten(answer.structured_output));
      const said = String(answer?.result ?? log);
      // Only an error tells why; an ordinary answer may speak of logins and limits too.
      if (answer?.is_error || !answer) {
        if (/login|log in|authenticat|sign in/i.test(said)) return reject(new ClaudeError(SIGN_IN));
        if (/\blimit\b/i.test(said)) return reject(new ClaudeError(`Claude’s limit is reached. It says: ${said.trim().slice(0, 200)}`));
      }
      // How it ended too, because it can end without a word.
      console.error(`Claude gave no usable answer (${new Date().toISOString()}, ${killedBy ? `stopped by ${killedBy}` : `exit ${code}`}, ${answer ? String(answer.subtype ?? 'no kind') : `${out.length} characters that are no JSON`}):`, said.trim().slice(0, 1000) || 'it said nothing');
      reject(new ClaudeError('Claude gave no usable answer. The terminal says more. Try again.'));
    });
    child.stdin.end(asPlain(text));
  });
}

/** All that Claude is told beside the plugin's command. */
const ANSWER_ONLY = 'You answer a program. Give only the answer in the shape that is asked for.';

/** For meetings: Claude gets no tools and no project files, so all it can do is talk. */
export function claudeCommand({ model = 'opus', command = 'claude', timeoutMs = 240_000 }: { model?: string; command?: string; timeoutMs?: number } = {}): AskClaude {
  return ({ plugin, text, schema, signal }) => runClaude({
    command, model, text, schema, timeoutMs, signal, cwd: ownFolder(),
    args: ['--tools', '', '--plugin-dir', plugin, '--system-prompt', ANSWER_ONLY],
  });
}
