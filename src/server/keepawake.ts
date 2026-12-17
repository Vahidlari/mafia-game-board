// Keeps the laptop and its display awake while the server runs (A11): `caffeinate -dims -w <pid>` on
// macOS. It also exits by itself when the server process ends.
import { spawn, type ChildProcess } from 'node:child_process';

export type KeepAwake = { stop(): void };

export function startKeepAwake(onResult: (ok: boolean) => void): KeepAwake {
  if (process.platform !== 'darwin') return { stop: () => undefined };
  let child: ChildProcess | null = null;
  try {
    child = spawn('caffeinate', ['-dims', '-w', String(process.pid)], { stdio: 'ignore' });
  } catch {
    onResult(false);
    return { stop: () => undefined };
  }
  let reported = false;
  const report = (ok: boolean) => {
    if (reported) return;
    reported = true;
    onResult(ok);
  };
  child.once('spawn', () => report(true));
  child.once('error', () => report(false));
  return {
    stop() {
      if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
      child = null;
    },
  };
}
