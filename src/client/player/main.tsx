import { createRoot } from 'react-dom/client';
import { Shell, type ScreenProps } from '../shared/Shell.tsx';
import { PlayerNetcheck } from './Netcheck.tsx';
import { PlayerApp } from './PlayerApp.tsx';

// One element for both kinds of view, so its state lives on from the join screen into the game.
const app = (p: ScreenProps) => <PlayerApp {...p} />;

createRoot(document.getElementById('root') as HTMLElement).render(
  <Shell entry="player" titleKey="app.title" keepAwake quiet screens={{ join: app, game: app, netcheck: (p) => <PlayerNetcheck {...p} /> }} />,
);
