'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { DoodleSpark } from '@/components/ui/doodles';
import { primaryIds, stamps } from '@/lib/discoveries';
import {
  advanceKonami,
  emptySequence,
  konamiCode,
  konamiKeys,
  shouldReadKonamiKey,
} from '@/lib/konami';
import { useCollection, useDiscover } from './discovery-provider';

const padKeys = Object.entries(konamiKeys);

export function CollectorPostcard() {
  const { count, hasDiscovered, reset } = useCollection();
  const [confirming, setConfirming] = useState(false);
  const complete = count === primaryIds.length;

  const discover = useDiscover();
  const sequence = useRef(emptySequence);
  const trigger = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [retro, setRetro] = useState(false);

  const enterKey = useCallback(
    (key: string) => {
      sequence.current = advanceKonami(sequence.current, key, performance.now());
      if (sequence.current.keys.length !== konamiCode.length) return;
      sequence.current = emptySequence;
      if (
        !document.documentElement.dataset.retro &&
        document.activeElement instanceof HTMLElement
      ) {
        previousFocus.current = document.activeElement.closest('[role="dialog"]')
          ? trigger.current
          : document.activeElement;
      }
      document.documentElement.dataset.retro = 'true';
      setRetro(true);
      setOpen(false);
      setConfirming(false);
      discover('konami');
    },
    [discover],
  );

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (shouldReadKonamiKey(event)) enterKey(event.key);
    };
    window.addEventListener('keydown', listener);
    return () => {
      window.removeEventListener('keydown', listener);
      delete document.documentElement.dataset.retro;
    };
  }, [enterKey]);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setConfirming(false);
      }}
    >
      <Dialog.Trigger className="collector-trigger" ref={trigger}>
        <DoodleSpark /> My postcard
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="menu-overlay" />
        <Dialog.Content className="menu-paper discovery-paper">
          <div className="menu-heading">
            <Dialog.Title>My postcard</Dialog.Title>
            <Dialog.Close aria-label="Close postcard" ref={close}>
              ×
            </Dialog.Close>
          </div>
          <Dialog.Description className="collection-description">
            <strong>
              {count} / {primaryIds.length} stamps
            </strong>
            <span>Stamps stay in this browser and can disappear if you clear site data.</span>
          </Dialog.Description>
          <ul className="collector-stamps" aria-label="Stamps">
            {primaryIds.map((id) =>
              hasDiscovered(id) ? (
                <li key={id} className="collected-stamp" data-stamp={id}>
                  <DoodleSpark /> {stamps[id]}
                </li>
              ) : (
                <li key={id} className="empty-stamp" aria-label="Undiscovered stamp" />
              ),
            )}
          </ul>
          {complete && (
            <p className="collector-letter">
              <strong className="completion-stamp">
                <DoodleSpark /> The Curious One
              </strong>
              Thanks for poking around my little corner of the web. I hope you found something worth
              keeping a tab open for.
              <span>— Pradeep</span>
            </p>
          )}
          {count > 0 && (
            <div className="collector-clear">
              {confirming && <p>Clear the stamps on this browser?</p>}
              <button
                type="button"
                className="paper-action"
                ref={clear}
                onClick={() => {
                  if (confirming) {
                    close.current?.focus();
                    reset();
                    setConfirming(false);
                  } else {
                    setConfirming(true);
                  }
                }}
              >
                {confirming ? 'Clear stamps' : 'Clear progress'}
              </button>
              {confirming && (
                <button
                  type="button"
                  className="paper-action"
                  onClick={() => {
                    clear.current?.focus();
                    setConfirming(false);
                  }}
                >
                  Keep stamps
                </button>
              )}
            </div>
          )}
          <details className="postcard-clue">
            <summary>Margin scribble</summary>
            <p>After hours at the arcade. The old controller code still works.</p>
            <div className="sequence-pad" role="group" aria-label="Arcade keys">
              {padKeys.map(([key, { glyph, label }]) => (
                <button
                  type="button"
                  key={key}
                  className="paper-action"
                  aria-label={label}
                  onClick={() => enterKey(key)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
                  }}
                >
                  {glyph}
                </button>
              ))}
            </div>
          </details>
        </Dialog.Content>
      </Dialog.Portal>
      <div className={retro ? 'retro-notice' : 'sr-only'}>
        <span role="status">{retro ? 'Secret edition unlocked' : ''}</span>
        {retro && (
          <button
            type="button"
            className="paper-action"
            onClick={(event) => {
              if (document.activeElement === event.currentTarget) {
                previousFocus.current?.focus({ preventScroll: true });
              }
              delete document.documentElement.dataset.retro;
              sequence.current = emptySequence;
              setRetro(false);
            }}
          >
            Return to regular edition
          </button>
        )}
      </div>
    </Dialog.Root>
  );
}
