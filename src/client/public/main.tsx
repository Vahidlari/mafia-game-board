import { createRoot } from 'react-dom/client';
import { Shell } from '../shared/Shell.tsx';
import { PublicNetcheck } from './Netcheck.tsx';
import { PublicApp } from './PublicApp.tsx';

createRoot(document.getElementById('root') as HTMLElement).render(
  <Shell entry="screen" titleKey="app.titleScreen" keepAwake={false} wide quiet screens={{ game: (p) => <PublicApp {...p} />, netcheck: (p) => <PublicNetcheck {...p} /> }} />,
);
