import '@fontsource-variable/schibsted-grotesk/index.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { takeKey } from './key.ts';

document.body.className = 'bg-ground font-sans text-ink';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App boardroomKey={takeKey()} wanted={new URLSearchParams(location.search).get('project')} />
  </StrictMode>,
);
