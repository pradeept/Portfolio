export const discoveryKey = 'pradeept:discoveries:v1';

export const stamps = {
  'door-knocker': 'The Intruder',
  konami: 'Cheat Code',
  'night-owl': 'Night Owl',
} as const;

export type DiscoveryId = keyof typeof stamps;
export type Discoveries = Partial<Record<DiscoveryId, { discoveredAt: string }>>;
export const primaryIds = Object.keys(stamps) as DiscoveryId[];

export function readDiscoveries(storage: Pick<Storage, 'getItem'>): Discoveries {
  try {
    const saved = JSON.parse(storage.getItem(discoveryKey) ?? 'null');
    if (saved?.version !== 1) return {};
    const discoveries: Discoveries = {};
    for (const id of primaryIds) {
      const timestamp = saved.discoveries?.[id]?.discoveredAt;
      if (typeof timestamp === 'string' && Number.isFinite(Date.parse(timestamp))) {
        discoveries[id] = { discoveredAt: timestamp };
      }
    }
    return discoveries;
  } catch {
    return {};
  }
}

export function writeDiscoveries(storage: Pick<Storage, 'setItem'>, discoveries: Discoveries) {
  try {
    storage.setItem(discoveryKey, JSON.stringify({ version: 1, discoveries }));
  } catch {
    // The open page can still keep collecting.
  }
}

export function awardDiscovery(discoveries: Discoveries, id: DiscoveryId, now = new Date()) {
  return discoveries[id]
    ? discoveries
    : { ...discoveries, [id]: { discoveredAt: now.toISOString() } };
}

export function discoveryCount(discoveries: Discoveries) {
  return primaryIds.filter((id) => discoveries[id]).length;
}
