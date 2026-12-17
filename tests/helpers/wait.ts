// Polls until `pred` returns a truthy value, or fails after `ms`.
export async function waitFor<T>(pred: () => T | undefined | null | false, ms = 3000, label = 'condition'): Promise<T> {
  const until = Date.now() + ms;
  for (;;) {
    const value = pred();
    if (value) return value;
    if (Date.now() > until) throw new Error(`waitFor timed out after ${ms} ms: ${label}`);
    await sleep(10);
  }
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
