// The day (F4, F5): one screen per stage of the day record. Midday sleep is a dark screen God opens from defense.
import { useEffect, useState, type ReactNode } from 'react';
import type { GameGod } from '../useGod.ts';
import { Defense } from './Defense.tsx';
import { Lottery } from './Lottery.tsx';
import { Midday } from './Midday.tsx';
import { Over } from './Over.tsx';
import { Speaking } from './Speaking.tsx';
import { Vote } from './Vote.tsx';

export function Day({ god, toast, offsetMs, midday, setMidday }: { god: GameGod; toast: ReactNode; offsetMs: number; midday: boolean; setMidday(on: boolean): void }) {
  const day = god.game.day;
  // After the Mayor's call the elimination vote opens in the same step: the eyes-closed vote follows the sleep.
  const [opening, setOpening] = useState(false);
  const called = !!day?.mayor;
  const stage = day?.stage;
  useEffect(() => {
    if (!opening || !called) return;
    setOpening(false);
    setMidday(false);
    if (stage === 'defense') god.send('openVote', { kind: 'elimination' });
  }, [opening, called, stage]);
  if (!day) return null;
  if (midday && day.stage === 'defense') {
    return <Midday god={god} onCalled={() => setOpening(true)} onBack={() => {
      setOpening(false);
      setMidday(false);
    }} />;
  }
  switch (day.stage) {
    case 'speaking':
      return <Speaking god={god} toast={toast} offsetMs={offsetMs} />;
    case 'accusation':
    case 'elimination':
      return <Vote god={god} toast={toast} />;
    case 'defense':
      return <Defense god={god} toast={toast} offsetMs={offsetMs} onMidday={() => setMidday(true)} />;
    case 'lottery':
      return <Lottery god={god} toast={toast} />;
    case 'over':
      return <Over god={god} toast={toast} />;
  }
}
