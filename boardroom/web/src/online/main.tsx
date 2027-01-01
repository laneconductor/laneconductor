import '@fontsource-variable/schibsted-grotesk/index.css';
import '../index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { OnlineApp } from './OnlineApp.tsx';

document.body.className = 'bg-ground font-sans text-ink';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OnlineApp />
  </StrictMode>,
);
