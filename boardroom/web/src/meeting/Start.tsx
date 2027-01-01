import { useState, type FormEvent } from 'react';
import { ROLE, ROOMS, type Meeting, type Owner, type Room } from '../../../shared/api.ts';
import type { Act } from '../api.ts';
import { Write } from '../Write.tsx';
import { input, MainButton, Problem, SideButton, ViewTitle } from '../parts.tsx';

function Checks({ legend, name, chosen, rooms = ROOMS }: { legend: string; name: string; chosen: readonly Room[]; rooms?: readonly Room[] }) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <label key={room} className="flex items-center gap-3 py-1">
            <input type="checkbox" name={name} value={room} defaultChecked={chosen.includes(room)} className="h-5 w-5 shrink-0 accent-ink" />
            {ROLE[room]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function AboutYou({ owner, act, onDone }: { owner: Owner | null; act: Act; onDone: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const message = await act('owner', { holds: data.getAll('holds'), strong: data.get('strong'), weak: data.get('weak') });
    if (message) setProblem(message); else onDone();
  };
  return (
    <form onSubmit={save} className="flex flex-col gap-5 rounded-2xl bg-card p-6 sm:px-8">
      <div>
        <ViewTitle>First, about you</ViewTitle>
        <p className="mt-1">You are the CEO. The team is brief where you are strong and pushes more where you are not.</p>
      </div>
      <Checks legend="Which of these roles do you hold yourself?" name="holds" chosen={owner?.holds ?? []} rooms={ROOMS.filter((r) => r !== 'Strategy')} />
      <label className="font-semibold">What are you strong in?
        <input name="strong" maxLength={500} defaultValue={owner?.strong} className={`mt-1 font-normal ${input}`} />
      </label>
      <label className="font-semibold">Where do you feel weak?
        <input name="weak" maxLength={500} defaultValue={owner?.weak} className={`mt-1 font-normal ${input}`} />
      </label>
      <Problem>{problem}</Problem>
      <div><MainButton type="submit">Save and go on</MainButton></div>
    </form>
  );
}

/** Before a meeting: who is there, and what the owner brings. */
export function Start({ room, owner, running, act, onLeave }: { room: Room; owner: Owner | null; /** The meeting that is still open; a new one ends it. */ running: Meeting | null; act: Act; onLeave: () => void }) {
  const [aboutYou, setAboutYou] = useState(owner === null);
  const [problem, setProblem] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  if (aboutYou) return <AboutYou owner={owner} act={act} onDone={() => setAboutYou(false)} />;

  const isBoard = room === 'Strategy';
  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStarting(true);
    setProblem(await act('meeting/start', { room, roles: data.getAll('roles'), question: data.get('question'), ends: running?.id ?? null }));
    setStarting(false);
  };
  return (
    <form onSubmit={start} className="flex flex-col gap-5 rounded-2xl bg-card p-6 sm:px-8">
      <div>
        <ViewTitle>{isBoard ? 'Board meeting' : `Meeting in ${room}`}</ViewTitle>
        <p className="mt-1">
          {isBoard ? 'Everyone with something urgent says one thing. Then your adviser says which room to go into first.'
            : `Your ${ROLE[room].replace(/^Head/, 'head')} starts with what matters most there.`}
        </p>
      </div>
      <Write label="Do you bring a question? You can leave this empty." name="question" maxLength={4000} />
      <Checks legend="Who is there?" name="roles" chosen={isBoard ? ROOMS : [room, 'Strategy']} />
      <p className="text-ink/80">Claude plays these people. It gets this project’s goal, open tracks, earlier decisions and LaneConductor files. It cannot change anything.</p>
      {running && <p><strong>This ends your open {running.room === 'Strategy' ? 'board meeting' : `meeting in ${running.room}`}.</strong> You can still read it, and approve what it proposed.</p>}
      <Problem>{problem}</Problem>
      <div className="flex flex-wrap gap-3">
        <MainButton type="submit" disabled={starting}>Start the meeting</MainButton>
        <SideButton onClick={() => setAboutYou(true)}>About you</SideButton>
        <SideButton onClick={onLeave}>Back to the office</SideButton>
      </div>
    </form>
  );
}
