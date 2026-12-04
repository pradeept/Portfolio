'use client';

import { useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { jokeCount, knockExchange } from '@/lib/knock-knock';
import { useCollection, useDiscover } from './discovery-provider';

const nextJokeKey = 'pradeept:knock-next:v1';

export function KnockKnockDoor() {
  const [joke, setJoke] = useState(0);
  const [turn, setTurn] = useState(0);
  const nextJoke = useRef<number | null>(null);
  const replyButton = useRef<HTMLButtonElement>(null);
  const discover = useDiscover();
  const { hasDiscovered } = useCollection();
  const [newStamp, setNewStamp] = useState(false);
  const exchange = knockExchange(joke);
  const { line, reply } = exchange[turn];

  function startKnock() {
    let index = nextJoke.current ?? 0;
    if (nextJoke.current === null) {
      try {
        const saved = Number(sessionStorage.getItem(nextJokeKey));
        if (Number.isInteger(saved) && saved >= 0 && saved < jokeCount) index = saved;
      } catch {
        // The open page can still rotate the jokes.
      }
    }
    nextJoke.current = (index + 1) % jokeCount;
    try {
      sessionStorage.setItem(nextJokeKey, String(nextJoke.current));
    } catch {
      // Keep the next joke in memory for this page.
    }
    setJoke(index);
    setTurn(0);
    setNewStamp(false);
  }

  function advance() {
    if (turn === exchange.length - 1) {
      startKnock();
      return;
    }
    setTurn(turn + 1);
    if (turn === exchange.length - 2 && !hasDiscovered('door-knocker')) {
      setNewStamp(true);
      discover('door-knocker');
    }
  }

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) startKnock();
      }}
    >
      <Dialog.Trigger
        className="knock-door"
        aria-label="Knock on the little door"
        title="Knock on the little door"
      >
        <svg
          className="pointer-events-none absolute inset-0 size-full"
          viewBox="0 0 58 62"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M9 25q-4 4-2 9M5 22q-5 5-3 12M49 24q4 3 2 8m3-11q4 5 2 11" />
        </svg>
        <span
          aria-hidden="true"
          className="motion-safe:animate-[door-wiggle_6s_ease-in-out_infinite]"
        />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="menu-overlay" />
        <Dialog.Content
          className="menu-paper discovery-paper knock-paper"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            replyButton.current?.focus();
          }}
        >
          <div className="menu-heading">
            <Dialog.Title>The little door</Dialog.Title>
            <Dialog.Close aria-label="Leave the door">×</Dialog.Close>
          </div>
          <Dialog.Description role="status" className="knock-line">
            {line}
          </Dialog.Description>
          <span className="sr-only" role="status">
            {newStamp ? 'A stamp for your postcard. The Intruder.' : ''}
          </span>
          <button type="button" className="paper-action" ref={replyButton} onClick={advance}>
            {reply}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
