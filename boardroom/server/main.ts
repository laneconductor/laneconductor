import { spawn } from 'node:child_process';
import path from 'node:path';
import { listenAtSameAddress } from './address.ts';
import { ConfigError, configFile, loadConfig } from './config.ts';
import { createServer } from './http.ts';
import { claudeCommand } from './meeting/claude.ts';
import { createRoutes } from './routes.ts';
import { beTheOnlyOne } from './single.ts';
import { Store } from './store.ts';

function openBrowser(address: string): void {
  const [program, ...args] = process.platform === 'darwin' ? ['open']
    : process.platform === 'win32' ? ['rundll32', 'url.dll,FileProtocolHandler']
    : ['xdg-open'];
  const child = spawn(program!, [...args, address], { stdio: 'ignore', detached: true });
  child.on('error', () => console.log('No browser could be opened. Open the address above yourself.'));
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
  if (!isUsual) console.log('Another program uses the usual port, so this address is for this time only. Stop that program and start the Boardroom again to use your bookmark.\n');
  if (!process.argv.includes('--no-open')) openBrowser(address);
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
