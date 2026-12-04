const jokes = [
  ['A cache miss', 'Hang on. I have to go all the way back to get the punchline.'],
  ['A merge conflict', 'I brought two punchlines. Can you pick which one stays?'],
  ['A background job', 'I knocked yesterday. Glad the queue finally got to me.'],
  ['A feature flag', 'Ask the next visitor. They’re in the group that gets the punchline.'],
  ['An off-by-one error', 'Wrong door. I meant the one next to yours.'],
] as const;

export const jokeCount = jokes.length;

export function knockExchange(index: number) {
  const [setup, punchline] = jokes[index % jokeCount];
  return [
    { line: 'Knock, knock.', reply: 'Who’s there?' },
    { line: `${setup}.`, reply: `${setup} who?` },
    { line: punchline, reply: 'Knock again' },
  ] as const;
}
