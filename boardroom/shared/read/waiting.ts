import { ReadError } from './text.ts';
import type { File } from './tree.ts';

/** The most branches that are looked at, newest first. */
const MOST = 20;
/** GitHub lists branches by name only, so they are all asked for, 100 at a time, up to this many requests. */
const PAGES = 10;

export type WaitingBranch = {
  name: string;
  /** Files under conductor/ that the branch changed and the default branch does not have. */
  files: string[];
  /** The track folders among them. */
  folders: string[];
  /** GitHub's page that shows the difference, where it can be merged. */
  url: string;
};
export type Waiting = { branches: WaitingBranch[]; /** There were more branches than were looked at. */ more: boolean };

type Entry = { path: string; mode: string; type: string; sha: string };
type Git = {
  /** "owner/name". */
  folder: string;
  ask: (path: string) => Promise<unknown>;
  graphql: (query: string) => Promise<unknown>;
  tree: (sha: string, isDeep: boolean) => Promise<Entry[]>;
  /** The default branch's files under conductor/, by path. */
  files: Map<string, File>;
};

type Head = { name: string; target: { oid: string; committedDate: string; file: { oid: string } | null } };
type Listed = { data?: { repository?: { defaultBranchRef: Head | null; refs: { totalCount: number; nodes: Head[]; pageInfo: { hasNextPage: boolean; endCursor: string } } } | null } };
type Compared = { ahead_by: number; files?: { filename: string; sha: string | null; status: string; previous_filename?: string }[] };

const FIELDS = 'name target{... on Commit{oid committedDate file(path:"conductor"){oid}}}';

const inAddress = (branch: string) => branch.split('/').map(encodeURIComponent).join('/');

/**
 * Branches with changes of the project's files that wait to be merged: changed on the branch since it left the default
 * branch, and not the same on the default branch now, so that a change merged by squash is not listed.
 */
export async function waitingChanges({ folder, ask, graphql, files }: Git): Promise<Waiting> {
  const nodes: Head[] = [];
  let after = '';
  let main: Head | null = null;
  let total = 0;
  for (let page = 0; page < PAGES; page += 1) {
    const listed = await graphql(`query($owner:String!,$name:String!){repository(owner:$owner,name:$name){defaultBranchRef{${FIELDS}} refs(refPrefix:"refs/heads/",first:100${after}){totalCount pageInfo{hasNextPage endCursor} nodes{${FIELDS}}}}}`) as Listed;
    const repository = listed.data?.repository;
    if (!repository?.defaultBranchRef) throw new Error('GitHub gave no branches');
    main = repository.defaultBranchRef;
    total = repository.refs.totalCount;
    nodes.push(...repository.refs.nodes);
    if (!repository.refs.pageInfo.hasNextPage) break;
    after = `,after:${JSON.stringify(repository.refs.pageInfo.endCursor)}`;
  }
  const head = main!;

  const others = nodes
    .filter((b) => b.name !== head.name)
    .sort((a, b) => b.target.committedDate.localeCompare(a.target.committedDate));
  // A branch whose folder is the same as the default branch's has nothing to show.
  const candidates = others.slice(0, MOST).filter((b) => b.target.file && b.target.file.oid !== head.target.file?.oid);

  const found = await Promise.all(candidates.map(async (branch): Promise<WaitingBranch | null> => {
    // GitHub cannot compare a branch that shares no history with the default one. The others are still shown.
    const compared = await ask(`compare/${head.target.oid}...${branch.target.oid}`).catch((error: unknown) => {
      if (error instanceof ReadError && error.code === 'project_missing') return null;
      throw error;
    }) as Compared | null;
    if (!compared?.ahead_by) return null;
    const changed = (compared.files ?? [])
      .filter((f) => f.filename.startsWith('conductor/'))
      .filter((f) => (f.status === 'removed' ? files.has(f.filename) : files.get(f.filename)?.sha !== f.sha))
      .map((f) => f.filename);
    if (changed.length === 0) return null;
    const folders = [...new Set(changed.flatMap((f) => /^conductor\/tracks\/([^/]+)\//.exec(f)?.[1] ?? []))];
    return { name: branch.name, files: changed, folders, url: `https://github.com/${folder}/compare/${inAddress(head.name)}...${inAddress(branch.name)}` };
  }));

  return { branches: found.filter((b) => b !== null), more: total - 1 > MOST };
}
