/** The shape of board-input.mjs, for the Boardroom, which is type-checked. */
export function boardFromFiles(input: {
  read: (file: string) => Promise<{ content: string; sha: string } | null>;
  folders: string[];
  generatedAt: string;
  project: string;
}): Promise<{ board: unknown; workflow: unknown; lanes: string[] }>;
