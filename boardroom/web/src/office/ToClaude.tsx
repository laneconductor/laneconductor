import { findInMail, workOn, type About, type Where } from '../desk/forClaude.ts';
import { Copy } from '../parts.tsx';

/** Takes one track into Claude: each text names the project, its folder and the track's number, so it can be pasted anywhere Claude reaches them. */
export function ToClaude({ where, track, main = false }: { where: Where; track: About; /** The work is for Claude, so that is the thing to do. */ main?: boolean }) {
  const back = `${location.origin}/?project=${encodeURIComponent(where.project)}`;
  const name = track.number === null ? `item ${track.listed?.at}` : `track ${track.number}`;
  const work = <Copy main={main} text={workOn(where, track, back)} label="Work on it with Claude" name={`Work on it with Claude, ${name}`} />;
  return (
    <>
      {main && work}
      <Copy text={findInMail(where, track, back)} label="Find it in my mail" name={`Find it in my mail, ${name}`} />
      {!main && work}
    </>
  );
}
