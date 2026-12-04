import { expect, it } from 'vitest';
import { advanceKonami, emptySequence, konamiCode, shouldReadKonamiKey } from './konami';

function enter(keys: readonly string[]) {
  return keys.reduce(
    (sequence, key, index) => advanceKonami(sequence, key, index * 100),
    emptySequence,
  );
}

it('matches the full sequence, including capital letters and an overlapping start', () => {
  expect(enter(['ArrowUp', ...konamiCode.slice(0, 8), 'B', 'A']).keys).toEqual(konamiCode);
  expect(enter(konamiCode.slice(0, -1)).keys).toHaveLength(9);
  expect(enter([...konamiCode.slice(0, -2), 'a', 'b']).keys).toEqual([]);
});

it('expires a partial sequence after five seconds and accepts a fresh sequence', () => {
  const partial = advanceKonami(emptySequence, 'ArrowUp', 1);
  expect(advanceKonami(partial, 'ArrowUp', 5001).keys).toEqual(['ArrowUp']);
  expect(advanceKonami(enter(konamiCode), 'ArrowUp', 1000).keys).toEqual(['ArrowUp']);
});

it('ignores handled, repeated, composing, modified, and editable input', () => {
  const read = (overrides: object) =>
    shouldReadKonamiKey({
      key: 'ArrowUp',
      composedPath: () => [],
      ...overrides,
    } as unknown as KeyboardEvent);
  expect(read({})).toBe(true);
  expect(read({ key: 'B', shiftKey: true })).toBe(true);
  for (const overrides of [
    { defaultPrevented: true },
    { repeat: true },
    { isComposing: true },
    { keyCode: 229 },
    { ctrlKey: true },
    { altKey: true },
    { metaKey: true },
    { shiftKey: true },
    { key: 'Tab' },
    { composedPath: () => [{ closest: () => ({}) }] },
  ])
    expect(read(overrides)).toBe(false);
});
