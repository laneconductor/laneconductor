// Records the film of track 10179 from the running app and a kept Claude run, then cuts it with ffmpeg.
// Use: node record.mjs <app address> <folder for the frames> ; PLAYWRIGHT names the @playwright/test entry file.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT ?? '@playwright/test');
const [app, out] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const meeting = await fs.readFile(path.join(here, 'meeting.txt'), 'utf8');
await fs.rm(out, { recursive: true, force: true });
await fs.mkdir(out, { recursive: true });

// Every line of the panel stands word for word in the kept run.
const said = [
  ['Head of marketing', 'The post is our only step toward 40 that\'s ready to go, and it\'s stuck on you.'],
  ['Head of marketing', 'I\'d post on Monday anyway, as written, rather than lose a week waiting for a page that might slip.'],
  ['CEO adviser', 'I agree we post on Monday. If people write in, someone has to answer them that evening'],
  ['CEO adviser', 'The files don\'t say who that is.'],
];
for (const [, line] of said) if (!meeting.includes(line)) throw new Error(`not in the run: ${line}`);

const browser = await chromium.launch({ args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--force-device-scale-factor=1.5'] });
const context = await browser.newContext({ viewport: null, permissions: ['clipboard-read', 'clipboard-write'], colorScheme: 'light' });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const { windowId } = await cdp.send('Browser.getWindowForTarget');
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1.5, mobile: false });
void windowId;

const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const caption = (text) => page.evaluate((text) => {
  document.getElementById('film-caption')?.remove();
  const bar = document.createElement('div');
  bar.id = 'film-caption';
  bar.textContent = text;
  bar.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;background:#2a1508;color:#fff8ec;font:800 34px/1.25 system-ui,sans-serif;padding:16px 34px;border-radius:18px;white-space:nowrap;box-shadow:0 12px 34px rgb(0 0 0/.35)';
  // A dialog sits above everything, so the caption goes inside it while one is open.
  (document.querySelector('dialog[open]') ?? document.body).append(bar);
}, text);

const tap = async (target) => {
  const box = await target.boundingBox();
  await page.evaluate(({ x, y }) => {
    const dot = document.createElement('div');
    dot.style.cssText = `position:fixed;left:${x - 26}px;top:${y - 26}px;width:52px;height:52px;border-radius:50%;border:5px solid #2a1508;background:rgb(255 255 255/.45);z-index:2147483647;pointer-events:none;transition:transform .5s,opacity .5s .3s`;
    document.body.append(dot);
    requestAnimationFrame(() => requestAnimationFrame(() => { dot.style.transform = 'scale(.55)'; dot.style.opacity = '0'; }));
    setTimeout(() => dot.remove(), 900);
  }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await page.waitForTimeout(550);
  await target.click();
};

const glide = (top) => page.evaluate((top) => window.scrollTo({ top, behavior: 'smooth' }), top);
const topOf = (locator) => locator.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);

const panel = (title, body) => `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:#fcf4e6;color:#3b1f0c;font-family:system-ui,sans-serif">
<div style="margin:36px auto 0;width:1080px;background:#221208;color:#fbeedb;border-radius:22px;padding:26px 40px 32px;box-shadow:0 18px 40px rgb(59 31 12/.3)">
<div style="font:600 19px system-ui;color:#d9b98e;margin-bottom:10px">${title}</div>${body}</div></body>`;

const frames = [];
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const name = `f${String(frames.length).padStart(5, '0')}.jpg`;
  frames.push({ name, at: metadata.timestamp });
  await fs.writeFile(path.join(out, name), data, 'base64');
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});

await page.goto(`${app}/?demo=bakery`, { waitUntil: 'networkidle' });
const office = page.getByRole('button', { name: /Call the board meeting/ });
await office.waitFor();
await page.evaluate(() => document.fonts.ready);
// The shot starts on the office itself.
await page.evaluate((y) => window.scrollTo(0, y), (await topOf(office)) - 555);
await page.waitForTimeout(700);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080 });
const started = Date.now();
const until = (s) => page.waitForTimeout(Math.max(0, started + s * 1000 - Date.now()));

await caption('Run your business like a game.');
await until(5);
await glide(0);
await caption('It shows what needs you now.');
await until(11);
const go = page.getByRole('button', { name: /^Go to Marketing/ });
await tap(go);
await page.waitForTimeout(300);
await page.evaluate(() => window.scrollTo(0, 0));
await caption('Every room holds its own work.');
const meet = page.getByRole('button', { name: /Meet in Marketing/ });
await until(14);
await glide((await topOf(meet)) - 300);
await until(19);
await caption('One button writes the request for Claude.');
await until(20.5);
await tap(meet);
const message = await page.evaluate(() => navigator.clipboard.readText());
await until(23);

await page.setContent(panel('What the button copied, pasted into Claude Code', `<div style="font:500 30px/1.5 system-ui">${message}</div>`));
await caption('One button writes the request for Claude.');
await until(28);

const lines = said.reduce((all, [who, line]) => { (all[who] ??= []).push(line); return all; }, {});
await page.setContent(panel('Claude’s answer, a real run, shortened',
  Object.entries(lines).map(([who, list], i) => `<div class="say" style="opacity:0;transition:opacity .6s;margin-top:20px"><div style="font:800 24px system-ui;color:${i ? '#8fd3c1' : '#ff9f9f'}">${who}</div><div style="font:500 27px/1.45 system-ui;margin-top:6px">${list.join(' … ')}</div></div>`).join('')));
const show = (n) => page.evaluate((n) => { document.querySelectorAll('.say')[n].style.opacity = '1'; }, n);
await caption('Each role sees something else.');
await until(28.6);
await show(0);
await until(33);
await show(1);
await caption('You decide. Claude does the work.');
await until(39);

const logo = (await fs.readFile(path.join(here, '../../../../boardroom/web/public/icon-512.png')).catch(() => null))?.toString('base64');
await page.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0;width:1280px;height:720px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;background:#fcf4e6;color:#3b1f0c;font-family:system-ui,sans-serif;text-align:center">
${logo ? `<img src="data:image/png;base64,${logo}" style="width:120px;border-radius:24px">` : ''}
<div style="font:900 58px system-ui">Run your business like a game.</div>
<div style="font:500 30px system-ui">For one person or a small team.</div>
<div style="font:800 38px system-ui;background:#f5a30a;padding:16px 36px;border-radius:18px">Try the demo: app.laneconductor.com</div></body>`);
await until(45);
await cdp.send('Page.stopScreencast');
await page.waitForTimeout(500);
await browser.close();

if (errors.length) throw new Error(errors.join('\n'));
await fs.writeFile(path.join(out, 'message.txt'), message);
const list = frames.map((f, i) => `file '${f.name}'\nduration ${Math.max(0.001, (frames[i + 1]?.at ?? frames[0].at + 45) - f.at).toFixed(4)}`).join('\n');
await fs.writeFile(path.join(out, 'frames.txt'), `${list}\nfile '${frames.at(-1).name}'\n`);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'frames.txt'), '-vf', 'scale=1920:1080:flags=lanczos,fps=30', '-t', '45',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(here, 'film.mp4')]);
console.log(`${frames.length} frames`);
