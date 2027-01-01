// The files of a project, made into the board. Used by the board script, which reads a folder, and by the Boardroom's
// web page, which reads a GitHub repository, so both give the same board. No Node imports: it also runs in a browser.
import { buildBoard, DEFAULT_LANES } from './board.mjs';
import { parseKpis } from './kpis.mjs';
import { parseMarkers } from './markers.mjs';
import { outcomeCandidate } from './owner-steps.mjs';

/**
 * @param read `(path) => Promise<{ content, sha } | null>`, with the path from the project's root; `sha` is git's blob id.
 * @param folders the names of the folders under conductor/tracks.
 */
export async function boardFromFiles({ read, folders, generatedAt, project }) {
  const json = async (file) => { try { return JSON.parse((await read(file))?.content); } catch { return null; } };
  const workflow = await json('conductor/workflow.json');
  const lanes = Object.keys(workflow?.lanes ?? {});
  const entries = await Promise.all(folders.map(async (folder) => {
    const index = await read(`conductor/tracks/${folder}/index.md`);
    // Track AM-10147: `outcome_missing` needs to know whether spec.md has a `## KPI` block, but only a marketing or sales track at done:success with no outcome can be flagged, so only those spec.md files are read.
    const spec = index !== null && outcomeCandidate(parseMarkers(index.content).values) ? await read(`conductor/tracks/${folder}/spec.md`) : null;
    return { folder, index, ...(spec === null ? {} : { spec }) };
  }));
  const kpis = parseKpis((await read('conductor/kpis.md'))?.content ?? null);
  const board = buildBoard(entries, { lanes: lanes.length ? lanes : DEFAULT_LANES, generatedAt, project, workflow, kpis });
  return { board, workflow, lanes };
}
