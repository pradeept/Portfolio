export const konamiKeys = {
  ArrowUp: { glyph: '↑', label: 'Up' },
  ArrowDown: { glyph: '↓', label: 'Down' },
  ArrowLeft: { glyph: '←', label: 'Left' },
  ArrowRight: { glyph: '→', label: 'Right' },
  b: { glyph: 'B', label: 'B' },
  a: { glyph: 'A', label: 'A' },
} as const;

export const konamiCode = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const satisfies readonly (keyof typeof konamiKeys)[];

export type Sequence = { keys: readonly string[]; lastAt: number };
export const emptySequence: Sequence = { keys: [], lastAt: 0 };

export function advanceKonami(sequence: Sequence, key: string, now: number): Sequence {
  const keys = [
    ...(now - sequence.lastAt < 5000 && sequence.keys.length < konamiCode.length
      ? sequence.keys
      : []),
    key.length === 1 ? key.toLowerCase() : key,
  ];
  while (keys.length && !keys.every((value, index) => value === konamiCode[index])) keys.shift();
  return { keys, lastAt: now };
}

export function shouldReadKonamiKey(event: KeyboardEvent) {
  return !(
    event.defaultPrevented ||
    event.repeat ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    ['Shift', 'Tab'].includes(event.key) ||
    (event.shiftKey && !/^[ab]$/i.test(event.key)) ||
    event
      .composedPath()
      .some(
        (target) =>
          'closest' in target &&
          Boolean(
            (target as Element).closest(
              'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]',
            ),
          ),
      )
  );
}
