'use client';

import { useEffect, useRef } from 'react';
import { Diya } from '@/components/ui/diya';
import { editionKey, readEdition, systemMidnight } from '@/lib/edition';
import { useDiscover } from './discovery-provider';

export function EditionSwitch() {
  const discover = useDiscover();
  const explicit = useRef(false);
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia(systemMidnight);
    explicit.current = readEdition() !== null;
    const syncSystem = () => {
      if (explicit.current) return;
      root.dataset.edition = media.matches ? 'midnight' : 'day';
    };
    syncSystem();
    media.addEventListener('change', syncSystem);
    return () => media.removeEventListener('change', syncSystem);
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.edition === 'midnight' ? 'day' : 'midnight';
    explicit.current = true;
    root.dataset.edition = next;
    try {
      localStorage.setItem(editionKey, next);
    } catch {
      // The selected edition still applies to this visit.
    }
    if (next === 'midnight') discover('night-owl');
  }

  return (
    <button type="button" className="edition-switch" onClick={toggle}>
      <Diya />
      <svg className="edition-arrow" viewBox="0 0 88 66" fill="none" aria-hidden="true">
        <path
          d="M82 56C63 59 37 51 33 38c-4-13 14-15 16-5 2 12-25 10-41-23m-1 16 1-16 15 7"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="edition-hint">A little light?</span>
      <span className="sr-only edition-action-day"> Switch to the midnight edition.</span>
      <span className="sr-only edition-action-midnight"> Switch to the day edition.</span>
    </button>
  );
}
