import '@fontsource-variable/schibsted-grotesk/index.css';
import '../index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { OnlineApp } from './OnlineApp.tsx';
import { finishSignIn, isReturning } from './signin.ts';

document.body.className = 'bg-ground font-sans text-ink';

const root = createRoot(document.getElementById('root')!);
const show = (problem: string | null) => root.render(
  <StrictMode>
    <OnlineApp problem={problem} />
  </StrictMode>,
);

// Outside React, so that a code is traded once.
if (isReturning()) {
  root.render(<p role="status" className="px-5 py-8">Signing in…</p>);
  void finishSignIn().then(show);
} else show(null);
