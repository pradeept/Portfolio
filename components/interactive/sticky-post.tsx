'use client';

import { type CSSProperties, type FormEvent, useRef, useState } from 'react';
import { DoodleArrow } from '@/components/ui/doodles';
import { noteLimits } from '@/lib/note-limits';

const templates = [
  {
    title: 'Say hello',
    subject: 'Just saying hi',
    message: 'Hi, Pradeep! I stopped by your portfolio and wanted to say hello.',
  },
  {
    title: 'Casual connect',
    subject: 'Let’s connect',
    message:
      'Hey Pradeep! I enjoyed looking through your work and thought it would be nice to connect.',
  },
  {
    title: 'Portfolio feedback',
    subject: 'Portfolio feedback',
    message: 'Hi Pradeep! I wanted to share some feedback on your portfolio.',
  },
  {
    title: 'Ask a question',
    subject: 'A quick question',
    message: 'Hi Pradeep! I have a question about one of your projects.',
  },
];

function readCount(key: string) {
  try {
    const count = Number(localStorage.getItem(key));
    return Number.isSafeInteger(count) && count >= 0 ? count : 0;
  } catch {
    return 0;
  }
}

export function StickyPost({ endpoint }: { endpoint?: string }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [pickup, setPickup] = useState<'ready' | 'dropping' | 'walking' | 'complete'>('ready');
  const [error, setError] = useState('');
  const [boxOpen, setBoxOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [flight, setFlight] = useState<CSSProperties>();
  const letterRef = useRef<HTMLSpanElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const submitting = useRef(false);
  const attempt = useRef<{ draft: string; id: string } | null>(null);
  const countKey = endpoint ? 'pradeept:postbox:sent:v1' : 'pradeept:postbox:preview:v1';

  function dropNote() {
    const nextCount = Math.min(Number.MAX_SAFE_INTEGER, Math.max(count, readCount(countKey)) + 1);
    setCount(nextCount);
    setBoxOpen(false);
    try {
      localStorage.setItem(countKey, String(nextCount));
    } catch {
      // Keep the current tab's count when storage is unavailable.
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const letter = letterRef.current;
    const send = sendRef.current;
    if (reducedMotion || !letter || !send) {
      setPickup('complete');
      return;
    }

    letter.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    const slot = letter.getBoundingClientRect();
    const origin = send.getBoundingClientRect();
    setFlight({
      '--drop-x': `${origin.left + origin.width / 2 - slot.left - slot.width / 2}px`,
      '--drop-y': `${origin.top + origin.height / 2 - slot.top - slot.height / 2}px`,
    } as CSSProperties);
    setPickup('dropping');
  }

  async function deliver(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || status === 'sent') return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const note = String(data.get('message') ?? '').trim();
    if (!note || note.length > noteLimits.message) {
      setError(`Write a note of 1 to ${noteLimits.message} characters.`);
      noteRef.current?.focus();
      return;
    }

    data.set('message', note);
    for (const field of ['name', 'subject'] as const) {
      const value = String(data.get(field) ?? '').trim();
      if (value) data.set(field, value);
      else data.delete(field);
    }
    if (!data.get('email')) data.delete('email');
    setError('');

    if (!endpoint) {
      dropNote();
      form.reset();
      setStatus('sent');
      return;
    }

    submitting.current = true;
    setStatus('sending');

    try {
      const fields = Object.fromEntries(data);
      const draft = JSON.stringify(fields);
      if (attempt.current?.draft !== draft) attempt.current = { draft, id: crypto.randomUUID() };
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, id: attempt.current.id }),
        signal: AbortSignal.timeout(12000),
      });

      if (response.status === 204) {
        attempt.current = null;
        dropNote();
        form.reset();
        setStatus('sent');
        return;
      }

      setError(
        response.status === 429
          ? 'The mailbox is full for now. Try again later.'
          : 'Your note couldn’t be sent. Try again.',
      );
    } catch {
      setError('Delivery couldn’t be confirmed. Your note is still here.');
    } finally {
      submitting.current = false;
    }

    setStatus('idle');
  }

  return (
    <section className="sticky-post" id="sticky-post" aria-labelledby="sticky-post-title">
      <header className="sticky-post-heading">
        <h3 id="sticky-post-title">
          A <em>note</em> for Pradeep.
        </h3>
        <p>The postman will deliver.</p>
      </header>

      <form
        className="sticky-paper ph-no-capture"
        action={endpoint}
        method="post"
        onSubmit={deliver}
      >
        <fieldset className="note-templates" disabled={status !== 'idle'}>
          <legend>Start with a template</legend>
          <div>
            {templates.map((template) => (
              <button
                key={template.title}
                type="button"
                onClick={() => {
                  const note = noteRef.current;
                  if (!note || !subjectRef.current) return;
                  note.value = template.message;
                  subjectRef.current.value = template.subject;
                  note.focus();
                  note.setSelectionRange(note.value.length, note.value.length);
                  setError('');
                }}
              >
                {template.title}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="note-details">
          <label>
            Name <small>(optional)</small>
            <input
              name="name"
              autoComplete="name"
              maxLength={noteLimits.name}
              readOnly={status !== 'idle'}
            />
          </label>
          <label>
            Subject <small>(optional)</small>
            <input
              name="subject"
              ref={subjectRef}
              maxLength={noteLimits.subject}
              readOnly={status !== 'idle'}
            />
          </label>
        </div>

        <label htmlFor="sticky-message">Your note</label>
        <textarea
          id="sticky-message"
          name="message"
          rows={3}
          ref={noteRef}
          required
          maxLength={noteLimits.message}
          readOnly={status !== 'idle'}
          aria-describedby="sticky-limit"
        />
        <small id="sticky-limit">{noteLimits.message} characters max</small>

        <label htmlFor="sticky-email">Email for a reply (optional)</label>
        <input
          id="sticky-email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={noteLimits.email}
          readOnly={status !== 'idle'}
        />

        <div className="sticky-post-actions">
          {status === 'sent' ? (
            <button
              type="button"
              disabled={pickup !== 'complete'}
              onClick={() => {
                setStatus('idle');
                setPickup('ready');
                noteRef.current?.focus();
              }}
            >
              {pickup === 'complete' ? 'Write another' : 'Postman on his way…'} <DoodleArrow />
            </button>
          ) : (
            <button ref={sendRef} type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : endpoint ? 'Post note' : 'Preview posting'}{' '}
              <DoodleArrow />
            </button>
          )}
          {status !== 'sent' && (
            <span className="margin-note" aria-hidden="true">
              <DoodleArrow direction="down-left" /> no stamp needed
            </span>
          )}
        </div>
        <p className="sticky-post-status" role="status">
          {error ||
            (status === 'sent'
              ? pickup === 'dropping'
                ? 'Dropping your note…'
                : endpoint
                  ? 'Note posted. Thanks for writing!'
                  : 'Preview note dropped.'
              : '')}{' '}
          {error && <a href="mailto:hey@pradeept.dev">Email Pradeep</a>}
        </p>
        {!endpoint && (
          <small>
            Preview only. To send a real note, <a href="mailto:hey@pradeept.dev">email Pradeep</a>.
          </small>
        )}
      </form>

      <div className="sticky-post-route" data-pickup={pickup} style={flight}>
        <button
          className="sticky-postbox"
          type="button"
          aria-label={boxOpen ? 'Close postbox' : 'Open postbox'}
          aria-controls="sticky-postbox-count"
          aria-expanded={boxOpen}
          onClick={() => {
            setCount(Math.max(count, readCount(countKey)));
            setBoxOpen(!boxOpen);
          }}
        >
          <span className="sticky-postbox-interior" aria-hidden="true">
            {Array.from({ length: Math.min(count, 3) }, (_, index) => (
              <span className="sticky-postbox-envelope" key={index} />
            ))}
          </span>
          <span className="sticky-postbox-door" />
          <span className="sticky-postbox-caption" aria-hidden="true">
            {boxOpen ? 'Close postbox' : 'Open postbox'}
          </span>
        </button>
        <div
          className="sticky-postbox-count"
          id="sticky-postbox-count"
          role="status"
          hidden={!boxOpen}
        >
          <strong>
            {count.toLocaleString('en')} {count === 1 ? 'letter' : 'letters'} dropped
          </strong>
          <span>{endpoint ? 'In this browser' : 'In this browser’s preview'}</span>
        </div>
        <span
          className="sticky-post-letter"
          ref={letterRef}
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.animationName === 'note-drop') setPickup('walking');
          }}
        />
        <span
          className="sticky-postman-track"
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setPickup('complete');
          }}
        >
          <span className="sticky-postman">
            <span className="sticky-postman-steps" />
            <span className="sticky-post-letter" />
          </span>
        </span>
      </div>
    </section>
  );
}
