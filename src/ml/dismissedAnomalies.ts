/** Local dismiss list for anomaly badges (persists on web via localStorage). */

const KEY = 'pocket-ledger.dismissed-anomalies';
const memory = new Set<string>();

function readStorage(): Set<string> {
  if (typeof localStorage === 'undefined') {
    return memory;
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return memory;
    const ids = JSON.parse(raw) as string[];
    for (const id of ids) memory.add(id);
  } catch {
    // ignore corrupt storage
  }
  return memory;
}

function writeStorage(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify([...memory]));
}

export function getDismissedAnomalyIds(): Set<string> {
  return new Set(readStorage());
}

export function dismissAnomaly(transactionId: string): void {
  readStorage();
  memory.add(transactionId);
  writeStorage();
}
