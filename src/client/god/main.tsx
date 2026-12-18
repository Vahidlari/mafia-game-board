import { createRoot } from 'react-dom/client';
import { Shell, type ScreenProps } from '../shared/Shell.tsx';
import { GodConsole } from './Console.tsx';
import { GodNetcheck } from './Netcheck.tsx';
import { GodUnpaired, pairFromHash } from './Unpaired.tsx';
import './god.css';

const screens = {
  game: (p: ScreenProps) => <GodConsole {...p} />,
  netcheck: (p: ScreenProps) => <GodNetcheck {...p} />,
  unpaired: (p: ScreenProps) => <GodUnpaired {...p} />,
};

createRoot(document.getElementById('root') as HTMLElement).render(
  <Shell entry="god" titleKey="app.titleGod" keepAwake screens={screens} onReady={pairFromHash} />,
);
