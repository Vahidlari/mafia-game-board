// The laptop's address on the Wi-Fi: en0 first (the Mac's Wi-Fi), else the first non-internal IPv4.
import os from 'node:os';

type Interfaces = ReturnType<typeof os.networkInterfaces>;

export function lanAddress(interfaces: Interfaces = os.networkInterfaces()): string | null {
  const ipv4 = (name: string) =>
    (interfaces[name] ?? []).find((i) => i.family === 'IPv4' && !i.internal)?.address ?? null;
  const first = ipv4('en0');
  if (first) return first;
  for (const name of Object.keys(interfaces)) {
    const address = ipv4(name);
    if (address) return address;
  }
  return null;
}
