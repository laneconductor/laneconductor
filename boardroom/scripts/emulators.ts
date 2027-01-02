/**
 * The online Boardroom's functions and hosting on this computer, with a Postgres database of this computer, with a stand-in for GitHub, under a made-up
 * project, so that nothing real can be reached. `npm run emulators` keeps them running; `npm run test:emulators` runs the
 * tests against them and stops them. It needs Java, the `firebase` command
 * line tool and a Postgres server on this computer (test/emulator/database.js says where).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import app from '../function/app.json' with { type: 'json' };
import { DATABASE, prepare } from '../function/test/emulator/database.js';
import { PORT, SECRET, standInGitHub } from './stand-in-github.ts';

const root = path.join(import.meta.dirname, '..');
// Made-up values, written anew each time, as the tests go by them. Git leaves both files alone.
fs.writeFileSync(path.join(root, 'function/.env.demo-boardroom'), `BOARDROOM_ALLOWED_IDS=7,9\nBOARDROOM_GITHUB_STANDIN=http://127.0.0.1:${PORT}\n`);
fs.writeFileSync(path.join(root, 'function/.secret.local'), `BOARDROOM_GITHUB_CLIENT_SECRET=${SECRET}\nBOARDROOM_DATABASE_URL=${DATABASE}\n`);

await prepare();
const github = standInGitHub(app.clientId);
await new Promise<void>((resolve, reject) => { github.once('error', reject); github.listen(PORT, '127.0.0.1', resolve); });

// This Node by its full path: the standalone `firebase` puts its own, older one first for what it runs.
const command = process.argv[2] === 'test' ? ['emulators:exec', `"${process.execPath}" --test function/test/emulator/*.test.js`] : ['emulators:start'];
// Beside this process and not waited for in place: the stand-in has to keep answering.
const emulators = spawn('firebase', [...command, '--config', 'firebase.emulators.json', '--project', 'demo-boardroom'], { cwd: root, stdio: 'inherit' });
// Ctrl+C reaches the emulators too; this process ends after they have.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => emulators.kill('SIGTERM'));
emulators.on('error', (error) => { console.error(error.message); process.exit(1); });
emulators.on('exit', (code) => { github.close(); process.exit(code ?? 1); });
