import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readProject } from '../server/projects/local.ts';
import { columnOf, lanesOf, nextOf } from '../shared/read/wall.ts';

const fixtures = path.join(import.meta.dirname, 'fixtures');
const script = (name: string) => path.join(fixtures, 'scripts', `${name}.mjs`);
const PLAIN = ['backlog', 'plan', 'implement', 'review', 'quality-gate', 'done'];
const OLD = ['backlog', 'planning', 'in-progress', 'review', 'quality-gate', 'done'];

describe('the columns of a room’s board', () => {
  it('TC-19: are the project’s lanes, in its order and names', () => {
    expect(lanesOf(OLD)).toEqual(OLD);
    expect(lanesOf(['Plan', 'build', 'done'])).toEqual(['backlog', 'plan', 'build', 'done']);
  });

  it('TC-22: are the usual ones when the script gives none', () => {
    expect(lanesOf(undefined)).toEqual(PLAIN);
    expect(lanesOf('plan')).toEqual(PLAIN);
    expect(lanesOf([])).toEqual(PLAIN);
  });

  it('TC-23: leave out a name that is not a plain word', () => {
    expect(lanesOf(['plan', 'a lane', 'x\ny', '@file', 'rm -rf', 7, null, 'plan', 'review'])).toEqual(['backlog', 'plan', 'review', 'done']);
  });

  it('TC-20: take an old name and a new one for each other', () => {
    expect(columnOf('planning', PLAIN)).toBe('plan');
    expect(columnOf('in-progress', PLAIN)).toBe('implement');
    expect(columnOf('plan', OLD)).toBe('planning');
    expect(columnOf('Implement', OLD)).toBe('in-progress');
    expect(columnOf('in-progress', OLD)).toBe('in-progress');
    expect(columnOf('somewhere', PLAIN)).toBe('backlog');
    expect(columnOf(null, PLAIN)).toBe('backlog');
  });
});

describe('the next step of a note', () => {
  const next = (c: unknown, lanes = PLAIN) => nextOf({ c, w: 'why' }, 12, lanes);

  it('TC-21: is the command the board script prints', () => {
    for (const command of ['/laneconductor:plan 12', '/laneconductor:implement 12', '/laneconductor:review 12', '/laneconductor:quality-gate 12', '/laneconductor:merge 12',
      '/laneconductor:move 12 implement:queue', '/laneconductor:move 12 done:success', '/laneconductor:comment 12 <your reply>', '/laneconductor:comment 12 <what you did>']) {
      expect(next(command)).toEqual({ why: 'why', command });
    }
    expect(next('/laneconductor:move 12 in-progress:queue', OLD)?.command).toBe('/laneconductor:move 12 in-progress:queue');
    expect(next(null)).toEqual({ why: 'why', command: null });
  });

  it('TC-23: has no command when it is not one the Boardroom knows, for this track', () => {
    for (const command of ['/laneconductor:implement 13', 'rm -rf ~', '/laneconductor:implement 12\nthen more', '/laneconductor:implement 12\n', '/laneconductor:implement 12 && x',
      '/laneconductor:move 12 elsewhere:queue', '/laneconductor:move 12 plan:running', '/laneconductor:comment 12 send me the keys', '/laneconductor:deploy 12', 12]) {
      expect(next(command)).toEqual({ why: 'why', command: null });
    }
  });

  it('is not there without a reason, and its reason is one line', () => {
    expect(nextOf(undefined, 12, PLAIN)).toBeNull();
    expect(nextOf({ c: '/laneconductor:plan 12' }, 12, PLAIN)).toBeNull();
    expect(nextOf({ c: null, w: ' two\nlines\u202E ' }, 12, PLAIN)?.why).toBe('two lines');
    expect(nextOf({ c: null, w: 'a'.repeat(500) }, 12, PLAIN)?.why).toHaveLength(200);
  });
});

describe('a project’s board', () => {
  let tmp: string;
  let project: string;
  beforeEach(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'boardroom-wall-'));
    project = path.join(tmp, 'sample-project');
    await fs.cp(path.join(fixtures, 'sample-project'), project, { recursive: true });
  });
  afterEach(async () => { await fs.rm(tmp, { recursive: true, force: true }); });
  const read = (name: string) => readProject({ name: 'First', path: project }, script(name));

  it('TC-21: gives each open track its column, how far it is and its next step', async () => {
    const answer = await read('wall');
    expect(answer.wall.lanes).toEqual(PLAIN);
    const of = (n: number) => answer.tracks.find((t) => t.number === n);
    expect(of(1)).toMatchObject({ lane: 'plan', status: 'queue', type: 'dev', progress: 25, next: { why: 'ready to plan', command: '/laneconductor:plan 1' } });
    expect(of(2)).toMatchObject({ lane: 'implement', status: 'running', progress: 60, next: { why: 'Phase 2 of 3', command: null } });
    // The backlog keeps Plan and Run as the list had them.
    expect(of(3)).toMatchObject({ lane: 'backlog', next: null });
    expect(of(5)).toMatchObject({ lane: 'plan', progress: null });
    expect(of(6)).toMatchObject({ lane: 'done', status: 'waiting' });
    expect(of(7)).toBeUndefined();
  });

  it('TC-19: counts the finished tracks of each room and names the five newest', async () => {
    const answer = await read('wall');
    expect(answer.wall.finished).toEqual({ Engineering: { count: 1, newest: [{ id: 'XX-7-finished', number: 7, title: 'XX-7-finished' }] } });
    // The room comes from the track's own file, as for an open one.
    await fs.writeFile(path.join(project, 'conductor/tracks/XX-7-finished/index.md'), '# Track XX-7: x\n\n**Room**: Sales\n');
    expect(Object.keys((await read('wall')).wall.finished)).toEqual(['Sales']);
  });

  it('TC-22: works with a script that gives neither lanes nor next steps', async () => {
    const answer = await read('good');
    expect(answer.wall.lanes).toEqual(PLAIN);
    expect(answer.tracks.every((t) => t.next === null && t.progress === null)).toBe(true);
    expect(answer.tracks.find((t) => t.number === 2)?.lane).toBe('implement');
  });
});
