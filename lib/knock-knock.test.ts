import { expect, it } from 'vitest';
import { jokeCount, knockExchange } from './knock-knock';

it('pairs each door line with the visitor’s next reply', () => {
  expect(knockExchange(0)).toEqual([
    { line: 'Knock, knock.', reply: 'Who’s there?' },
    { line: 'A cache miss.', reply: 'A cache miss who?' },
    { line: 'Hang on. I have to go all the way back to get the punchline.', reply: 'Knock again' },
  ]);
});

it('cycles through five distinct setups with matching follow-ups', () => {
  const setups = Array.from({ length: jokeCount }, (_, index) => knockExchange(index)[1]);
  expect(new Set(setups.map(({ line }) => line)).size).toBe(5);
  for (const { line, reply } of setups) {
    expect(reply).toBe(`${line.slice(0, -1)} who?`);
  }
  expect(knockExchange(jokeCount)).toEqual(knockExchange(0));
});
