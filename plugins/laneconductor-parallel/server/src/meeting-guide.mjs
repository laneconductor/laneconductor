// The meeting rules that the `boardroom` MCP prompt carries (track AM-10161). One source: ops/boardroom.md of the skill plus the
// business-area template of setup/templates.md. The add-on ships them as the built file guides/boardroom.md; in this repository they
// are read from the skill.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_FROM = '**Business-area files**';
const TEMPLATE_TO = '**`conductor/quality-gate.md` template.**';

export function composeMeetingGuide(skillDir) {
  const read = (rel) => fs.readFileSync(path.join(skillDir, rel), 'utf8');
  const templates = read('setup/templates.md');
  const from = templates.indexOf(TEMPLATE_FROM);
  const to = templates.indexOf(TEMPLATE_TO, from);
  if (from < 0 || to < 0) throw new Error('meeting guide: the business-area template is not in setup/templates.md');
  return `${read('ops/boardroom.md').trim()}\n\n${templates.slice(from, to).trim()}\n`;
}

export function meetingGuide() {
  const built = path.join(HERE, '..', 'guides', 'boardroom.md');
  if (fs.existsSync(built)) return fs.readFileSync(built, 'utf8');
  return composeMeetingGuide(path.join(HERE, '..', '..', '.claude/skills/laneconductor'));
}
