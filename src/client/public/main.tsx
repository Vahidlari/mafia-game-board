import { createRoot } from 'react-dom/client';
import { Shell } from '../shared/Shell.tsx';
import { PublicNetcheck } from './Netcheck.tsx';

createRoot(document.getElementById('root') as HTMLElement).render(
  <Shell entry="screen" titleKey="app.titleScreen" keepAwake={false} wide screens={{ netcheck: (p) => <PublicNetcheck {...p} /> }} />,
);
