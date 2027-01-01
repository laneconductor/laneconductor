import { createContext, useContext } from 'react';

/**
 * Set on the page that reads a project from GitHub: no computer of the owner stands behind it, so Claude is opened on the web and the
 * page itself writes and keeps nothing. `repo` is "owner/name", or null in the demo, whose buttons open nothing.
 */
export type Away = { repo: string | null };

export const AwayContext = createContext<Away | null>(null);
export const useAway = () => useContext(AwayContext);
