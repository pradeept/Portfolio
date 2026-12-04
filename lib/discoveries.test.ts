import { describe, expect, it, vi } from 'vitest';
import {
  awardDiscovery,
  discoveryCount,
  primaryIds,
  readDiscoveries,
  writeDiscoveries,
} from './discoveries';

describe('discoveries', () => {
  it('preserves the first award and counts only primary stamps', () => {
    const first = awardDiscovery({}, 'door-knocker', new Date('2026-01-01'));
    expect(awardDiscovery(first, 'door-knocker')).toBe(first);
    const completed = primaryIds.reduce((saved, id) => awardDiscovery(saved, id), first);
    expect(discoveryCount(completed)).toBe(3);
    expect(completed).not.toHaveProperty('curious-one');
    expect(discoveryCount({})).toBe(0);
  });

  it('retains remaining discoveries from records that include the removed desk stamp', () => {
    const getItem = () =>
      JSON.stringify({
        version: 1,
        discoveries: {
          'desk-tinkerer': { discoveredAt: '2026-01-01' },
          konami: { discoveredAt: '2026-01-02' },
        },
      });
    expect(readDiscoveries({ getItem })).toEqual({ konami: { discoveredAt: '2026-01-02' } });
  });

  it('round-trips valid records and replaces them on reset', () => {
    let serialized = '';
    const storage = {
      getItem: () => serialized,
      setItem: (_key: string, value: string) => {
        serialized = value;
      },
    };
    const saved = awardDiscovery({}, 'konami');
    writeDiscoveries(storage, saved);
    expect(readDiscoveries(storage)).toEqual(saved);
    writeDiscoveries(storage, {});
    expect(readDiscoveries(storage)).toEqual({});
  });

  it('ignores invalid data, foreign versions and unknown IDs', () => {
    const getItem = vi
      .fn()
      .mockReturnValueOnce('{')
      .mockReturnValueOnce('{"version":2}')
      .mockReturnValueOnce(
        '{"version":1,"discoveries":{"night-owl":{"discoveredAt":"bad"},"curious-one":{"discoveredAt":"2026-01-01"}}}',
      );
    for (let attempt = 0; attempt < 3; attempt++) expect(readDiscoveries({ getItem })).toEqual({});
  });

  it('keeps awards usable when storage throws', () => {
    const denied = () => {
      throw new Error('Storage denied');
    };
    const saved = awardDiscovery(readDiscoveries({ getItem: denied }), 'night-owl');
    expect(() => writeDiscoveries({ setItem: denied }, saved)).not.toThrow();
    expect(discoveryCount(saved)).toBe(1);
  });
});
