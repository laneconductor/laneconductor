import fs from 'node:fs/promises';
import type { Meeting, Owner } from '../shared/api.ts';
import { createQueue, replaceFile } from './files.ts';

export type Desk = { meetings: Meeting[] };
/** `projects` goes by folder: a name can be given to another project later. */
type State = { owner: Owner | null; projects: Record<string, Desk> };

/** What the Boardroom itself remembers, in one file beside the settings. Nothing of it goes into a project. */
export class Store {
  readonly #file: string;
  readonly #queue = createQueue();
  #state: State | null = null;
  /** How many changes were saved since the start; a page sees by it that another one changed something. */
  changes = 0;

  constructor(file: string) {
    this.#file = file;
  }

  async #load(): Promise<State> {
    if (this.#state) return this.#state;
    let state: State = { owner: null, projects: {} };
    try {
      state = JSON.parse(await fs.readFile(this.#file, 'utf8'));
      // Notes from before 2026-12-31 do not have these.
      for (const meeting of Object.values(state.projects).flatMap((p) => p.meetings)) {
        for (const d of meeting.decisions) {
          d.against ??= [];
          d.room ??= meeting.room;
        }
        // Before 2027-01-01 a "Not now" stood in the list. Now it stands in the talk, where the team still has the last word in an open meeting.
        const said = new Set(meeting.turns.map((t) => t.by === 'owner' ? t.about : undefined));
        const old = meeting.decisions.filter((d) => d.state === 'not_now' && !d.removed && !said.has(d.title)).map((d) => ({ by: 'owner' as const, text: '', about: d.title }));
        meeting.turns.splice(!meeting.endedAt && meeting.turns.at(-1)?.by === 'team' ? -1 : meeting.turns.length, 0, ...old);
      }
    } catch (error) {
      // A damaged file stops here: starting empty would overwrite the owner's meetings.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    return this.#state ??= state;
  }

  /** Changes a copy, which counts only once it is on the disk. */
  #change<T>(change: (state: State) => T): Promise<T> {
    return this.#queue(async () => {
      const next = structuredClone(await this.#load());
      const result = change(next);
      await replaceFile(this.#file, next);
      this.#state = next;
      this.changes++;
      return result;
    });
  }

  async owner(): Promise<Owner | null> {
    return (await this.#load()).owner;
  }

  setOwner(owner: Owner): Promise<void> {
    return this.#change((state) => { state.owner = owner; });
  }

  /** To look at only; use `changeDesk` to change it. */
  async desk(folder: string): Promise<Desk> {
    const { projects } = await this.#load();
    return Object.hasOwn(projects, folder) ? projects[folder]! : { meetings: [] };
  }

  /** When `change` throws, nothing changes. */
  changeDesk<T>(folder: string, change: (desk: Desk) => T): Promise<T> {
    return this.#change(({ projects }) => {
      if (!Object.hasOwn(projects, folder)) projects[folder] = { meetings: [] };
      return change(projects[folder]!);
    });
  }
}
