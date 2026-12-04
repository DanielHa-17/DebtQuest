const KEY = "debtquest.waitlist";

// Storage can be missing (node tests) or throw (private mode, quota), so every access is guarded.
function storage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

export function joinWaitlist(): { joined: true; at: string } {
  const at = new Date().toISOString();
  try {
    storage()?.setItem(KEY, JSON.stringify({ at }));
  } catch {
    // Joining still counts for this visit if storage is full or blocked.
  }
  return { joined: true, at };
}

export function hasJoined(): boolean {
  try {
    return storage()?.getItem(KEY) != null;
  } catch {
    return false;
  }
}
