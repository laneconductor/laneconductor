import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { listenAtSameAddress } from './address.ts';
import { ConfigError, configFile, loadConfig } from './config.ts';
import { createServer } from './http.ts';
import { claudeCommand } from './meeting/claude.ts';
import { createRoutes } from './routes.ts';
import { beTheOnlyOne } from './single.ts';
import { Store } from './store.ts';

/**
 * The key must not be among a program’s arguments, which other accounts of the computer can read. So the browser gets a file that
 * leads to the address, and that only this account can read.
 */
async function openBrowser(address: string, file: string): Promise<void> {
  const failed = () => console.log('No browser could be opened. Open the address above yourself.');
  try {
    await fs.rm(file, { force: true });
    await fs.writeFile(file, `<!doctype html>\n<meta charset="utf-8">\n<meta http-equiv="refresh" content="0; url=${address}">\n<title>LC Boardroom</title>\n<p><a href="${address}">Open the Boardroom</a></p>\n`, { mode: 0o600, flag: 'wx' });
  } catch {
    return failed();
  }
  const [program, ...args] = process.platform === 'darwin' ? ['open']
    : process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler']
    : ['xdg-open'];
  const child = spawn(program!, [...args, file], { stdio: 'ignore', detached: true });
  child.on('error', failed);
  child.unref();
}

try {
  const config = await loadConfig();
  const file = configFile();
  await beTheOnlyOne(file);
  const pageDir = path.join(import.meta.dirname, '..', 'dist');
  const routes = createRoutes({
    config,
    configFile: file,
    store: new Store(path.join(path.dirname(file), 'state.json')),
    ask: claudeCommand({ model: config.model }),
  });
  // Leave in the ordinary way, so that a Claude at work is stopped too.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => process.exit(0));
  const { port, key, isUsual } = await listenAtSameAddress(path.join(path.dirname(file), 'address.json'), (key) => createServer({ key, pageDir, routes }));
  // The part after # is never sent to a server; the page takes the key from it.
  const address = `http://127.0.0.1:${port}/#key=${key}`;
  console.log(`LC Boardroom is running. Press Ctrl+C to stop it.\n\n${address}\n`);
  if (!isUsual) console.log('Another program uses the usual port, so this address is for this time only. Stop that program and start the Boardroom again, then make your bookmark again: the key has changed.\n');
  if (!process.argv.includes('--no-open')) await openBrowser(address, path.join(path.dirname(file), 'open.html'));
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
