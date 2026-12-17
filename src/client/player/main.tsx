import { createRoot } from 'react-dom/client';
import { Shell } from '../shared/Shell.tsx';
import { PlayerNetcheck } from './Netcheck.tsx';

createRoot(document.getElementById('root') as HTMLElement).render(
  <Shell entry="player" titleKey="app.title" keepAwake screens={{ netcheck: (p) => <PlayerNetcheck {...p} /> }} />,
);
