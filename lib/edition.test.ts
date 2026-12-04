import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import { initializeEdition } from './edition';

it.each([
  ['day', true, 'day'],
  ['midnight', false, 'midnight'],
  [null, false, 'day'],
  ['invalid', true, 'midnight'],
  ['denied', true, 'midnight'],
])(
  'resolves the first paint with preference %s and system dark %s',
  (preference, matches, edition) => {
    const dataset = {};
    runInNewContext(initializeEdition, {
      document: { documentElement: { dataset } },
      matchMedia: () => ({ matches }),
      localStorage: {
        getItem: () => {
          if (preference === 'denied') throw new Error();
          return preference;
        },
      },
    });
    expect(dataset).toEqual({ edition });
  },
);
