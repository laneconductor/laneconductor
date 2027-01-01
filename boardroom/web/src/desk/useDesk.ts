import { useCallback, useEffect, useRef, useState } from 'react';
import type { DeskAnswer } from '../../../shared/api.ts';
import { changeDesk, messageOf, readDesk, type Act, type Desk } from '../api.ts';

const EVERY_MS = 1500;

/** The project's desk, read again while the team is thinking, and when something changed (`version`), in the project's files or from another page. `act` gives a message when it did not work. */
export function useDesk(key: string, project: string, version: string): { desk: DeskAnswer | null; problem: string | null; act: Act } {
  const [desk, setDesk] = useState<DeskAnswer | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // An answer to an older question must not replace a newer one.
  const asked = useRef(0);
  const taken = useRef(0);
  const take = useCallback(async (question: Promise<Desk>) => {
    const number = ++asked.current;
    const result = await question;
    if (result.state === 'ready' && number > taken.current) {
      taken.current = number;
      setDesk(result.answer);
    }
    return messageOf(result);
  }, []);

  const thinking = desk?.thinking ?? false;
  useEffect(() => {
    let current = true;
    const read = () => take(readDesk(key, project)).then((message) => { if (current) setProblem(message); });
    if (!thinking) {
      void read();
      return () => { current = false; };
    }
    const timer = setInterval(read, EVERY_MS);
    return () => { current = false; clearInterval(timer); };
  }, [key, project, version, take, thinking]);

  const act: Act = useCallback((action, given) => take(changeDesk(key, project, action, given)), [key, project, take]);
  return { desk, problem, act };
}
