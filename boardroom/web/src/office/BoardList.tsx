import { useState } from 'react';
import { agreedList, meetingDue, replacedIn, type BoardItem, type BoardList as List, type Kpis, type Later, type Meeting, type Track } from '../../../shared/api.ts';
import { useAway } from '../away.ts';
import { ClaudeForm } from '../desk/ClaudeForm.tsx';
import { AskClaude, Trust } from '../online/AskClaude.tsx';
import { boardMessage, meetingMessage } from '../online/messages.ts';
import { listChanged, setUp, today, type Listed, type Where } from '../desk/forClaude.ts';
import { agreedText, isWaiting } from '../meeting/agreed.ts';
import { Copy, day, input, runsTooLong, QuietButton, SideButton } from '../parts.tsx';
import { dayName } from './ComingUp.tsx';
import { ToClaude } from './ToClaude.tsx';

const STATE: Record<BoardItem['state'], string> = {
  done: 'Done', owner: 'Waits for you', claude: 'Claude is at work', stuck: 'Waits for somebody else', to_start: 'To give to Claude', no_track: 'Has no track yet',
};
const MOST = 5;

type Props = { where: Where; goal: string | null; list: List | null; kpis: Kpis | null; tracks: Track[]; /** null while they are not read yet. */ meetings: Meeting[] | null; /** Calls the board meeting. null while one is running. */ onMeet: (() => void) | null };

function Item({ item, where }: { item: BoardItem; where: Where }) {
  const { at, what, kpi, day: by, track, state, why, runningSince } = item;
  return (
    <li>
      <details>
        <summary className="grid cursor-pointer grid-cols-[2rem_1fr] gap-x-3 rounded py-3 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink sm:grid-cols-[2rem_1fr_13rem]">
          <span className="text-2xl font-extrabold leading-7 tabular-nums">{at}</span>
          <span className="min-w-0 break-words" dir="auto">
            <span className="block text-lg">{state === 'done' ? <s className="text-ink/80">{what}</s> : what}</span>
            <span className="block text-ink/80">{[kpi && `For ${kpi}`, by && `by ${dayName(by)}`, track !== null && `track ${track}`].filter(Boolean).join(', ')}</span>
          </span>
          <span className={`max-sm:col-start-2 sm:text-right ${state === 'owner' ? 'font-bold' : 'text-ink/80'}`}>{runningSince ? 'Running for too long' : STATE[state]}</span>
        </summary>
        <div className="flex flex-col gap-3 pb-4 pl-11">
          {runningSince && <p className="max-w-prose">{runsTooLong(runningSince)}</p>}
          {why && <p className="max-w-prose" dir="auto">Waits for: {why}</p>}
          <div className="flex flex-wrap gap-3"><ToClaude where={where} track={{ number: state === 'no_track' ? null : track, title: what, todo: why, listed: { at, what, kpi }, ...(runningSince && { runningSince }) }} /></div>
        </div>
      </details>
    </li>
  );
}

type Row = Listed & { /** Stays the same while the row moves. */ id: number };

/** The list, to be put in another order or changed. It ends in a text for Claude, which writes the file. */
function Change({ where, list, kpis, tracks, onClose }: Pick<Props, 'where' | 'kpis' | 'tracks'> & { list: List; onClose: () => void }) {
  const [rows, setRows] = useState<Row[]>(list.items.map((item) => ({ ...item, id: item.at })));
  const [later, setLater] = useState<Later[]>(list.notNow);
  const [last, setLast] = useState(list.items.length);
  const add = (row: Listed) => { setRows([...rows, { ...row, id: last + 1 }]); setLast(last + 1); };
  const change = (id: number, part: Partial<Listed>) => setRows(rows.map((r) => r.id === id ? { ...r, ...part } : r));
  const drop = (id: number) => setRows(rows.filter((r) => r.id !== id));
  const move = (i: number, by: number) => { const next = [...rows]; next.splice(i + by, 0, ...next.splice(i, 1)); setRows(next); };
  const metrics = [...new Set([...(kpis?.items.map((k) => k.metric) ?? []), ...rows.flatMap((r) => r.kpi ?? [])])];
  const free = tracks.filter((t) => !rows.some((r) => r.track === t.number));
  return (
    <ClaudeForm then="When Claude has written it, the list changes here by itself." onClose={onClose} textFrom={() => listChanged(where, list, rows.filter((r) => r.what.trim()), later)}>
      <ol className="divide-y-2 divide-ground">
        {rows.map((r, i) => (
          <li key={r.id} className="flex flex-col gap-3 py-4" aria-label={`Number ${i + 1}`}>
            <div className="grid gap-3 sm:grid-cols-[1fr_14rem_11rem]">
              <label className="font-semibold">{i + 1}. What{r.track !== null && ` (track ${r.track})`}<input className={`mt-1 font-normal ${input}`} dir="auto" value={r.what} maxLength={300} onChange={(e) => change(r.id, { what: e.target.value })} /></label>
              <label className="font-semibold">For
                <select className={`mt-1 font-normal ${input}`} value={r.kpi ?? ''} onChange={(e) => change(r.id, { kpi: e.target.value || null })}>
                  <option value="">No metric</option>
                  {metrics.map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label className="font-semibold">By<input type="date" className={`mt-1 font-normal ${input}`} value={r.day ?? ''} onChange={(e) => change(r.id, { day: e.target.value || null })} /></label>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <QuietButton disabled={i === 0} onClick={() => move(i, -1)}>Up</QuietButton>
              <QuietButton disabled={i === rows.length - 1} onClick={() => move(i, 1)}>Down</QuietButton>
              <QuietButton onClick={() => { setLater([...later, { what: r.what, track: r.track }]); drop(r.id); }}>Not now</QuietButton>
              <QuietButton onClick={() => drop(r.id)}>Remove</QuietButton>
            </div>
          </li>
        ))}
      </ol>
      {rows.length > MOST && <p className="max-w-prose font-semibold">That is {rows.length}. With more than {MOST}, nothing comes first any more.</p>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 max-w-full font-semibold">Put a track on the list
          <select className={`mt-1 font-normal ${input}`} value="" onChange={(e) => { const t = free.find((f) => f.number === Number(e.target.value)); if (t) add({ what: t.title, kpi: null, day: null, track: t.number, mark: null }); }}>
            <option value="">Choose one</option>
            {free.map((t) => <option key={`${t.number} ${t.title}`} value={t.number}>{t.number}, {t.title}</option>)}
          </select>
        </label>
        <SideButton onClick={() => add({ what: '', kpi: null, day: null, track: null, mark: null })}>Add something new</SideButton>
      </div>
      {later.length > 0 && (
        <div>
          <h3 className="font-bold">Not now</h3>
          <ul className="mt-1 space-y-1">
            {later.map((l, i) => (
              <li key={`${i} ${l.what}`} dir="auto">{l.what}{' '}
                <QuietButton aria-label={`Put on the list: ${l.what}`} onClick={() => { add({ ...l, kpi: null, day: null, mark: null }); setLater(later.filter((_, j) => j !== i)); }}>Put on the list</QuietButton>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ClaudeForm>
  );
}

/** What matters most now, in order, from conductor/boardroom.md. How far each item is comes from its track. */
export function BoardList({ where, goal, list, kpis, tracks, meetings, onMeet }: Props) {
  const [changes, setChanges] = useState(false);
  const away = useAway();
  const due = list && meetingDue(list, today());
  const agreed = meetings && agreedList(meetings, list);
  // While some are not written down at all, "Agreed, not written down yet" has the same text.
  const missing = meetings && agreed?.isMissing && !agreed.meeting.decisions.some((d) => isWaiting(d, replacedIn(meetings))) ? { day: day(agreed.meeting.startedAt), text: agreedText(where, [agreed.meeting], meetings, list)! } : null;
  return (
    <section aria-label="The board’s list" className="rounded-2xl bg-card p-6 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="text-2xl font-extrabold">The board’s list</h2>
        {list?.agreedOn && <p className="text-ink/80">Agreed on {day(list.agreedOn)}</p>}
      </div>
      {!list && away && (
        <>
          <p className="mt-2 max-w-prose">This project has none yet, so what comes next is a guess from all tracks. The list holds the three to five things that matter most now, and “Do this next” follows it.</p>
          <ol className="mt-2 max-w-prose list-decimal space-y-1 pl-6">
            <li>Give Claude the message with the button below. It proposes the list and writes it after your yes.</li>
            <li>Get the change to GitHub: push it, or merge the branch Claude made.</li>
            <li>Come back and press Refresh. The list is here, if Claude committed it: in a public repository that makes it public.</li>
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-3"><AskClaude message={boardMessage} label="Set up the whiteboard" main /></div>
          <div className="mt-3"><Trust /></div>
        </>
      )}
      {!list && !away && (
        <>
          <p className="mt-2 max-w-prose">This project has none yet, so what comes next is a guess from all tracks. The list holds the three to five things that matter most now, and “Do this next” follows it.</p>
          <p className="mt-2 max-w-prose">Copy this and paste it in Claude. Claude looks at your goal, your numbers and your tracks, proposes the list, and writes it after your yes. A board meeting makes one too.</p>
          {!missing && <div className="mt-4"><Copy text={setUp(where, goal)} label="Set up the boardroom" /></div>}
        </>
      )}
      {list && changes && <Change where={where} list={list} kpis={kpis} tracks={tracks} onClose={() => setChanges(false)} />}
      {list && !changes && (
        <>
          {list.items.length === 0 ? <p className="mt-2">Nothing is on it.</p> : <ol className="mt-2 divide-y-2 divide-ground">{list.items.map((item) => <Item key={item.at} item={item} where={where} />)}</ol>}
          {list.notNow.length > 0 && <p className="mt-2 text-ink/80" dir="auto">Not now: {list.notNow.map((l) => l.what).join('; ')}</p>}
          {!away && <div className="mt-3"><QuietButton onClick={() => setChanges(true)}>Change the list</QuietButton></div>}
          {away && <div className="mt-3"><Trust /></div>}
        </>
      )}
      {missing && (
        <div className="mt-4 flex flex-col items-start gap-3">
          <p className="max-w-prose"><strong>The list of your board meeting on {missing.day} is not in the project yet.</strong> Copy it and paste it in Claude.</p>
          <Copy text={missing.text} label="Copy the new list" />
        </div>
      )}
      {due && !missing && (
        <div className="mt-4 flex flex-col items-start gap-3">
          <p className="max-w-prose text-lg"><strong>It is time for a board meeting.</strong> {due === 'done' ? 'Everything on the list is done.' : 'The list is a week old.'}</p>
          {onMeet && <SideButton onClick={onMeet}>Meet now</SideButton>}
          {away && <div className="flex flex-wrap gap-3"><AskClaude message={meetingMessage('Strategy')} label="Meet now" /></div>}
        </div>
      )}
    </section>
  );
}
